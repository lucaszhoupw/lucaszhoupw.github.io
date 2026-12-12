// Run with node --test tests/attic-sync.test.cjs. All files, keys and
// GitHub responses below are fixtures. The VM has no network access.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { webcrypto, pbkdf2Sync, randomBytes, createCipheriv } = require("node:crypto");
const code = fs.readFileSync(require.resolve("../attic-sync.js"), "utf8");
const password = "test-only";
const token = "fixture";
const entry = (id, description, visibility = "private") => ({
  id, visibility, dateEn: "May", dateZh: "五月", descEn: description,
  descZh: description, start: "2026-05-01", end: "", ts: 1
});

// Independent encoder for the existing on-disk format.
function fixture(items) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = pbkdf2Sync(password, salt, 120000, 32, "sha256");
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = cipher.update(JSON.stringify({ schedule: items }));
  return Buffer.concat([salt, iv, body, cipher.final(), cipher.getAuthTag()]);
}

function repository(items = [{ id: "old", descEn: "From public file" }]) {
  const files = ["private/attic.enc", "schedule.json"];
  const initial = { [files[0]]: fixture([entry("one", "original")]),
    [files[1]]: JSON.stringify({ items }) };
  const trees = { initial };
  const blobs = {};
  const commits = { first: { tree: "initial" } };
  let head = "first", serial = 0;
  const remote = {
    beforeUpdate: null, updated: 0, loseReply: false, failTree: false, publicWrites: 0,
    feed: () => JSON.parse(trees[commits[head].tree][files[1]]).items,
    device: () => vm.runInNewContext(code + "\nAtticSync", {
      crypto: webcrypto, fetch: fakeFetch, AbortController, setTimeout,
      clearTimeout, TextEncoder, TextDecoder, btoa
    })
  };

  async function fakeFetch(url, options) {
    const { hostname, pathname } = new URL(url);
    const path = pathname.split("lucaszhoupw.github.io/")[1];
    if (hostname === "raw.githubusercontent.com") {
      assert.equal(options.headers, undefined);
      const [ref, ...rest] = path.split("/");
      const file = trees[commits[ref].tree][rest.join("/")];
      assert.ok(file);
      return new Response(file);
    }
    assert.equal(hostname, "api.github.com");
    if (path === "commits/main") {
      return Response.json({ sha: head, commit: { tree: { sha: commits[head].tree } } });
    }
    assert.equal(options.headers.Authorization, "Bearer " + token);
    const body = JSON.parse(options.body);
    const sha = "id" + ++serial;
    if (path === "git/refs/heads/main") {
      assert.equal(options.method, "PATCH");
      assert.equal(body.force, false);
      const race = remote.beforeUpdate;
      remote.beforeUpdate = null;
      if (race) await race();
      if (commits[body.sha].parents[0] !== head) return new Response(null, { status: 422 });
      head = body.sha;
      remote.updated++;
      if (remote.loseReply) throw new TypeError("Disconnected after write");
    } else {
      assert.equal(options.method, "POST");
      if (path === "git/blobs") blobs[sha] = Buffer.from(body.content, body.encoding);
      else if (path === "git/trees") {
        if (remote.failTree) return new Response(null, { status: 503 });
        trees[sha] = { ...trees[body.base_tree] };
        for (const f of body.tree) {
          assert.ok(files.includes(f.path));
          if (f.path === files[1]) remote.publicWrites++;
          trees[sha][f.path] = f.content ?? blobs[f.sha];
        }
      } else if (path === "git/commits") commits[sha] = body;
      else assert.fail("Unexpected API endpoint");
    }
    return Response.json({ sha });
  }
  return remote;
}

test("failed creation and lost response both retry without duplicates", async () => {
  const repo = repository(), client = repo.device();
  const base = await client.unlock(password);
  const item = entry("new", "new appointment", "public");
  const save = () => client.save(base, item.id, item, token);
  repo.failTree = true;
  await assert.rejects(save, /503/);
  assert.equal(repo.updated, 0);
  assert.equal(base.items.has(item.id), false);
  assert.equal(repo.feed().length, 1);
  repo.failTree = false;
  repo.loseReply = true;
  await assert.rejects(save, /Disconnected/);
  const result = await save();
  assert.equal(repo.updated, 1);
  assert.equal(result.items.size, 3);
  assert.equal(repo.feed().filter(i => i.id === item.id).length, 1);
  assert.ok(!JSON.stringify(repo.feed()).includes("original"));
});

test("private edits never republish or reorder an existing public feed", async () => {
  const repo = repository([{ id: "later", start: "2026-06-02" }, { id: "earlier", start: "2026-06-01" }]);
  const client = repo.device();
  const base = await client.unlock(password);
  const feed = repo.feed();
  await client.save(base, "one", entry("one", "private revision"), token);
  const latest = await repo.device().unlock(password);
  assert.equal(latest.items.get("one").descEn, "private revision");
  assert.equal(repo.publicWrites, 0);
  assert.deepEqual(repo.feed(), feed);
});

test("replay an edit over a concurrent change to another ID", async () => {
  const repo = repository(), a = repo.device(), b = repo.device();
  const [left, right] = await Promise.all([a.unlock(password), b.unlock(password)]);
  repo.beforeUpdate = () => b.save(right, "one", entry("one", "other device"), token);
  await a.save(left, "old", entry("old", "revised", "public"), token);
  const loaded = await repo.device().unlock(password);
  assert.equal(loaded.items.get("one").descEn, "other device");
  assert.equal(repo.feed()[0].descEn, "revised");
  assert.equal(repo.updated, 2);
  await a.save(loaded, "old", entry("old", "now private"), token);
  assert.equal(repo.feed().length, 0);
});

test("same-ID edits and deletes cannot overwrite another device", async () => {
  const repo = repository(), a = repo.device(), b = repo.device();
  const [left, right] = await Promise.all([a.unlock(password), b.unlock(password)]);
  const saved = await b.save(right, "one", entry("one", "newer"), token);
  for (const draft of [entry("one", "stale"), undefined]) {
    await assert.rejects(a.save(left, "one", draft, token),
      e => e.latest?.items.get("one").descEn === "newer");
  }
  const deleted = await b.save(saved, "one", undefined, token);
  assert.equal(deleted.items.has("one"), false);
  await assert.rejects(a.save(left, "one", entry("one", "stale"), token),
    e => e.latest && !e.latest.items.has("one"));
  assert.equal(repo.updated, 2);
});

test("wrong password and locked sessions cannot save", async () => {
  const repo = repository(), client = repo.device();
  await assert.rejects(client.unlock("wrong"));
  const base = await client.unlock(password);
  client.lock();
  await assert.rejects(client.save(base, "one", undefined, token));
  assert.equal(repo.updated, 0);
});
