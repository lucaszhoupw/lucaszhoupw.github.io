// Edits are single-item changes against a snapshot. Only the final ref update
// publishes data, so a failed write cannot publish half of a schedule.
const AtticSync = (function () {
  "use strict";

  const repo = "lucaszhoupw/lucaszhoupw.github.io";
  const branch = "main";
  const storePath = "private/attic.enc";
  const publicPath = "schedule.json";
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let key = null;
  let salt = null;
  let session = new AbortController();

  function lock() {
    session.abort();
    key = null;
    salt = null;
  }

  async function request(url, options = {}) {
    const timeout = new AbortController();
    const cancel = () => timeout.abort();
    const signal = session.signal;
    signal.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(cancel, 20000);
    try {
      if (signal.aborted) throw new Error("已锁定。");
      const res = await fetch(url, { ...options, cache: "no-store", signal: timeout.signal });
      if (!res.ok) {
        const err = new Error("GitHub 请求失败（" + res.status + "）。");
        err.status = res.status;
        throw err;
      }
      return new Uint8Array(await res.arrayBuffer());
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
    }
  }

  async function api(path, token, method = "GET", body) {
    const headers = { Accept: "application/vnd.github+json" };
    if (token) headers.Authorization = "Bearer " + token;
    if (body) headers["Content-Type"] = "application/json";
    const bytes = await request("https://api.github.com/repos/" + repo + path, {
      method, headers, body: JSON.stringify(body)
    });
    return JSON.parse(decoder.decode(bytes));
  }

  // Read both files from the same commit, even during a Pages deployment.
  async function snapshot(token) {
    const head = await api("/commits/" + branch, token);
    const root = "https://raw.githubusercontent.com/" + repo + "/" + head.sha + "/";
    const [encrypted, published] = await Promise.all([
      request(root + storePath), request(root + publicPath)
    ]);
    return { head: head.sha, tree: head.commit.tree.sha, encrypted, published };
  }

  async function encrypt(data) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = encoder.encode(JSON.stringify(data));
    const body = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
    const bytes = new Uint8Array(28 + body.byteLength);
    bytes.set(salt);
    bytes.set(iv, 16);
    bytes.set(new Uint8Array(body), 28);
    let text = "";
    for (let i = 0; i < bytes.length; i += 32768) {
      text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    }
    return btoa(text);
  }

  // Keep the existing salt(16) | IV(12) | ciphertext format. Only the
  // non-exportable key survives unlocking, never the password.
  async function unlock(password) {
    lock();
    session = new AbortController();
    const source = await snapshot();
    salt = source.encrypted.slice(0, 16);
    const material = await crypto.subtle.importKey("raw", encoder.encode(password),
      "PBKDF2", false, ["deriveKey"]);
    key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" },
      material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    return decode(source);
  }

  function publicFields(item) {
    const { id, dateEn, dateZh, descEn, descZh, start, end } = item;
    return { id, dateEn, dateZh, descEn, descZh, start: start || "", end: end || "" };
  }

  function byId(items) {
    const map = new Map();
    for (const item of items) {
      if (!item.id || map.has(item.id)) throw new Error("日程编号缺失或重复，请检查数据。");
      map.set(item.id, item);
    }
    return map;
  }

  async function decode(source) {
    const { encrypted, published } = source;
    if (!key || !salt.every((b, i) => encrypted[i] === b)) {
      throw new Error("远端密钥已更改，请重新解锁。");
    }
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: encrypted.slice(16, 28) }, key, encrypted.slice(28));
    const data = JSON.parse(decoder.decode(plain));
    const feed = JSON.parse(decoder.decode(published));
    const storedItems = byId(data.schedule);
    const items = new Map(storedItems);
    const visible = byId(feed.items);
    // Public-only records from older versions remain editable. Never infer
    // public visibility for an existing private record.
    for (const [id, entry] of visible) {
      const stored = items.get(id);
      if (stored && stored.visibility !== "public") {
        throw new Error("公开与私密日程编号冲突，请先检查数据。");
      }
      items.set(id, { ...stored, ...publicFields(entry), visibility: "public" });
    }
    return { head: source.head, tree: source.tree, data, feed, storedItems, items, visible };
  }

  function same(a, b) {
    if (!a || !b) return a === b;
    return a.visibility === b.visibility &&
      JSON.stringify(publicFields(a)) === JSON.stringify(publicFields(b));
  }

  // A single editor can change just one ID. Replay it on the newest snapshot
  // so concurrent edits and deletions of other IDs are retained.
  function merge(base, latest, id, draft) {
    const current = latest.items.get(id);
    const visible = latest.visible.get(id);
    const publish = draft?.visibility === "public" ? publicFields(draft) : undefined;
    latest.publicChanged = !same(visible, publish);
    if (same(current, draft) && !latest.publicChanged) return false;
    if (!same(base.storedItems.get(id), latest.storedItems.get(id)) ||
        !same(base.visible.get(id), visible)) {
      const conflict = new Error("另一台设备已修改或删除这条日程。");
      conflict.latest = latest;
      throw conflict;
    }
    if (draft) {
      const entry = { ...current, ...draft };
      latest.items.set(id, entry);
      latest.storedItems.set(id, entry);
    } else {
      latest.items.delete(id);
      latest.storedItems.delete(id);
    }
    if (publish) latest.visible.set(id, publish);
    else latest.visible.delete(id);
    latest.data.schedule = Array.from(latest.storedItems.values());
    return true;
  }

  async function publishSnapshot(next, token) {
    const blob = await api("/git/blobs", token, "POST", {
      encoding: "base64", content: await encrypt(next.data)
    });
    const tree = [{ path: storePath, mode: "100644", type: "blob", sha: blob.sha }];
    if (next.publicChanged) {
      next.feed.items = Array.from(next.visible.values()).sort((a, b) =>
        (a.start || "9999").localeCompare(b.start || "9999"));
      tree.push({ path: publicPath, mode: "100644", type: "blob",
        content: JSON.stringify(next.feed, null, 2) + "\n" });
    }
    const root = await api("/git/trees", token, "POST", { base_tree: next.tree, tree });
    const commit = await api("/git/commits", token, "POST", {
      message: "Update schedule", tree: root.sha, parents: [next.head]
    });
    try {
      await api("/git/refs/heads/" + branch, token, "PATCH", { sha: commit.sha, force: false });
    } catch (err) {
      if (err.status === 409 || err.status === 422) return false;
      throw err;
    }
    return true;
  }

  async function save(base, id, draft, token) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const latest = await decode(await snapshot(token));
      if (!merge(base, latest, id, draft)) return latest;
      if (await publishSnapshot(latest, token)) return latest;
    }
    throw new Error("未能更新远端版本，请稍后重试。");
  }

  return { unlock, save, lock };
})();
