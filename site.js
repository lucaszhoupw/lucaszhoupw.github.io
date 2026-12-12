/* =============================================================
   site.js — language toggle, scroll-spy, smooth nav
   Bilingual model: any element carrying data-en / data-zh has its
   text swapped on toggle. Default language is English.
   ============================================================= */
(function () {
  // Language is NOT persisted: every page load starts in English (the HTML
  // default), so there is no flash and every visitor enters in English.
  function applyLang(lang) {
    document.documentElement.setAttribute("lang", lang === "zh" ? "zh" : "en");

    // Swap every translatable node
    var nodes = document.querySelectorAll("[data-en],[data-zh]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var val = el.getAttribute(lang === "zh" ? "data-zh" : "data-en");
      if (val === null) continue;
      if (el.hasAttribute("data-html")) {
        el.innerHTML = val;
      } else {
        el.textContent = val;
      }
    }

    // Localize labels and tooltips without replacing button contents.
    const labels = {
      "Primary": "主导航", "Switch language": "切换语言", "Close": "关闭",
      "Previous": "上一张", "Next": "下一张", "Jump to year": "按年份浏览",
      "Province": "选择省份", "Toggle privacy": "切换隐私模式",
      "Green theme": "绿色主题", "Blue theme": "蓝色主题", "Red theme": "红色主题",
      "Green": "绿色", "Red": "红色", "Blue": "蓝色"
    };
    document.querySelectorAll("[aria-label], [title]").forEach(function (el) {
      for (const attr of ["aria-label", "title"]) {
        const orig = "data-" + attr + "-en";
        const en = el.getAttribute(orig) || el.getAttribute(attr);
        if (!Object.hasOwn(labels, en)) continue;
        el.setAttribute(orig, en);
        el.setAttribute(attr, lang === "zh" ? labels[en] : en);
      }
    });

    // Document title
    var titleEn = document.body.getAttribute("data-title-en");
    var titleZh = document.body.getAttribute("data-title-zh");
    if (titleEn && titleZh) {
      document.title = lang === "zh" ? titleZh : titleEn;
    }

    // Toggle segment states
    var segs = document.querySelectorAll(".lang-toggle .lang-seg");
    for (var j = 0; j < segs.length; j++) {
      segs[j].classList.toggle("is-active", segs[j].getAttribute("data-lang") === lang);
    }
  }

  function initToggle() {
    var toggle = document.querySelector(".lang-toggle");
    if (!toggle) return;
    // Clicking anywhere on the toggle flips between EN and 中
    toggle.addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("lang") === "zh" ? "zh" : "en";
      applyLang(cur === "zh" ? "en" : "zh");
    });
  }

  // Scroll-spy for in-page nav links
  function initScrollSpy() {
    var links = Array.prototype.slice.call(
      document.querySelectorAll('.nav__link[data-spy]')
    );
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (l) {
      var id = l.getAttribute("href");
      if (id && id.charAt(0) === "#") map[id.slice(1)] = l;
    });
    var sections = Object.keys(map).map(function (id) {
      return document.getElementById(id);
    }).filter(Boolean);

    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (l) { l.classList.remove("is-active"); });
          var active = map[en.target.id];
          if (active) active.classList.add("is-active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

    sections.forEach(function (s) { obs.observe(s); });
  }

  // Color-theme swatches: click a palette to switch the site theme
  function initPalette() {
    var THEME_KEY = "plz-theme";
    var swatches = document.querySelectorAll("[data-theme-pick]");
    if (!swatches.length) return;

    function markActive() {
      var cur = document.documentElement.getAttribute("data-theme") || "green";
      for (var i = 0; i < swatches.length; i++) {
        swatches[i].classList.toggle(
          "is-active",
          swatches[i].getAttribute("data-theme-pick") === cur
        );
      }
    }

    for (var i = 0; i < swatches.length; i++) {
      swatches[i].addEventListener("click", function () {
        var t = this.getAttribute("data-theme-pick");
        document.documentElement.setAttribute("data-theme", t);
        try { sessionStorage.setItem(THEME_KEY, t); } catch (e) {}
        markActive();
      });
    }

    markActive();
  }

  // Easter egg: in English, click the name to toggle the given-name spelling.
  function initNameEgg() {
    var name = document.querySelector(".side__name");
    if (!name) return;
    var given = name.querySelector(".nm-given");
    if (!given) return;
    var alt = given.getAttribute("data-en-alt");
    if (!alt) return;
    name.addEventListener("click", function () {
      if (document.documentElement.getAttribute("lang") === "zh") return;
      var primary = given.getAttribute("data-en");
      given.textContent = given.textContent.trim() === alt ? primary : alt;
    });
  }

  // Easter egg: footer "Hide" button blurs identifying details on the page.
  function initPrivacy() {
    var btn = document.querySelector(".hide-btn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      document.body.classList.toggle("privacy");
    });
  }

  // Gallery: highlight the year chip matching the posts currently in view.
  function initYearNav() {
    var chips = Array.prototype.slice.call(document.querySelectorAll(".year-chip"));
    if (!chips.length || !("IntersectionObserver" in window)) return;
    var map = {};
    chips.forEach(function (c) { map[c.getAttribute("data-year")] = c; });
    var posts = document.querySelectorAll(".post[data-year]");
    if (!posts.length) return;
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var y = en.target.getAttribute("data-year");
          chips.forEach(function (c) { c.classList.remove("is-active"); });
          if (map[y]) map[y].classList.add("is-active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    posts.forEach(function (p) { obs.observe(p); });
  }

  // Score modals: a [data-modal] trigger opens the matching .modal.
  function initModals() {
    var triggers = document.querySelectorAll("[data-modal]");
    if (!triggers.length) return;
    var openEl = null;

    function close() {
      if (!openEl) return;
      openEl.classList.remove("is-open");
      document.body.classList.remove("modal-open");
      openEl = null;
    }
    function open(m) {
      m.classList.add("is-open");
      document.body.classList.add("modal-open");
      openEl = m;
    }

    Array.prototype.forEach.call(triggers, function (t) {
      t.addEventListener("click", function () {
        var m = document.getElementById(t.getAttribute("data-modal"));
        if (m) open(m);
      });
    });
    Array.prototype.forEach.call(
      document.querySelectorAll(".modal [data-close]"),
      function (b) { b.addEventListener("click", close); }
    );
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" || e.key === "Esc") close();
    });
  }

  // Easter egg: click any heading to make math symbols rain down.
  function initFormulaRain() {
    var heads = document.querySelectorAll(".section__title, .cv-group__head, .gallery-head h1");
    if (!heads.length) return;
    var syms = ["∫","∂","∇","π","Σ","λ","∞","√","≈","∮","Δ","θ","∑","∏","ℝ","∅","≤","≥","×","α","β","γ","φ","ψ","ω","∈","∀","∃","dx","dt"];
    function rain() {
      var layer = document.createElement("div");
      layer.className = "formula-rain";
      for (var i = 0; i < 20; i++) {
        var s = document.createElement("span");
        s.textContent = syms[Math.floor(Math.random() * syms.length)];
        s.style.left = (Math.random() * 100).toFixed(1) + "vw";
        s.style.fontSize = (1 + Math.random() * 1.7).toFixed(2) + "rem";
        s.style.animationDuration = (4.5 + Math.random() * 4).toFixed(2) + "s";
        s.style.animationDelay = (Math.random() * 1.4).toFixed(2) + "s";
        s.style.setProperty("--rot", Math.round(Math.random() * 720 - 360) + "deg");
        layer.appendChild(s);
      }
      document.body.appendChild(layer);
      setTimeout(function () { layer.remove(); }, 11000);
    }
    Array.prototype.forEach.call(heads, function (h) {
      h.addEventListener("click", rain);
    });
  }

  // Gallery: click a photo to view it large; navigate with arrows.
  function initLightbox() {
    var lb = document.getElementById("lightbox");
    if (!lb) return;
    var imgs = Array.prototype.slice.call(document.querySelectorAll(".post__media img"));
    if (!imgs.length) return;
    var lbImg = lb.querySelector(".lightbox__img");
    var lbMeta = lb.querySelector(".lightbox__meta");
    var lbCount = lb.querySelector(".lightbox__count");
    var idx = 0;

    function show(i) {
      idx = (i + imgs.length) % imgs.length;
      var img = imgs[idx];
      var post = img.closest(".post");
      lbImg.setAttribute("src", img.getAttribute("src"));
      lbImg.setAttribute("alt", img.getAttribute("alt") || "");
      var parts = [];
      var date = post.querySelector(".post__date");
      var loc = post.querySelector(".loc span");
      if (date) parts.push(date.textContent.trim());
      if (loc) parts.push(loc.textContent.trim());
      lbMeta.textContent = parts.join("  ·  ");
      lbCount.textContent = (idx + 1) + " / " + imgs.length;
    }
    function open(i) { show(i); lb.classList.add("is-open"); document.body.classList.add("modal-open"); }
    function close() { lb.classList.remove("is-open"); document.body.classList.remove("modal-open"); }

    imgs.forEach(function (img, i) {
      img.style.cursor = "zoom-in";
      img.addEventListener("click", function () { open(i); });
    });
    Array.prototype.forEach.call(lb.querySelectorAll("[data-lb-close]"), function (b) {
      b.addEventListener("click", close);
    });
    lb.querySelector("[data-lb-prev]").addEventListener("click", function () { show(idx - 1); });
    lb.querySelector("[data-lb-next]").addEventListener("click", function () { show(idx + 1); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape" || e.key === "Esc") close();
      else if (e.key === "ArrowLeft") show(idx - 1);
      else if (e.key === "ArrowRight") show(idx + 1);
    });
  }

  // Gallery: gentle 3D tilt of photo cards toward the cursor.
  function initTilt() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var cards = document.querySelectorAll(".post__card");
    if (!cards.length) return;
    Array.prototype.forEach.call(cards, function (card) {
      card.addEventListener("mousemove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = "perspective(800px) rotateX(" + (-py * 5).toFixed(2) +
          "deg) rotateY(" + (px * 5).toFixed(2) + "deg)";
      });
      card.addEventListener("mouseleave", function () { card.style.transform = ""; });
    });
  }

  // Gallery: reveal the end-of-feed note when it scrolls into view.
  function initFeedEnd() {
    var el = document.querySelector(".feed-end");
    if (!el) return;
    if (!("IntersectionObserver" in window)) { el.classList.add("is-visible"); return; }
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { el.classList.add("is-visible"); obs.disconnect(); }
      });
    }, { threshold: 0.4 });
    obs.observe(el);
  }

  // Nav "Personal" dropdown — click to toggle, close on outside click.
  function initDropdown() {
    var dds = document.querySelectorAll(".nav__dropdown");
    if (!dds.length) return;
    Array.prototype.forEach.call(dds, function (dd) {
      var btn = dd.querySelector(".nav__dropbtn");
      if (!btn) return;
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = dd.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });
    document.addEventListener("click", function () {
      Array.prototype.forEach.call(document.querySelectorAll(".nav__dropdown.is-open"), function (dd) {
        dd.classList.remove("is-open");
        var b = dd.querySelector(".nav__dropbtn");
        if (b) b.setAttribute("aria-expanded", "false");
      });
    });
  }

  function localized(tag, en, zh) {
    const el = document.createElement(tag);
    el.dataset.en = en;
    el.dataset.zh = zh;
    el.textContent = document.documentElement.lang === "zh" ? zh : en;
    return el;
  }

  function status(container, en, zh, retry) {
    const isList = container.tagName === "UL";
    const row = document.createElement(isList ? "li" : "div");
    row.className = isList ? "sched__item sched__empty" : "map-status";
    row.setAttribute("role", "status");
    row.append(localized("span", en, zh));
    if (retry) {
      const btn = localized("button", "Retry", "重试");
      btn.type = "button";
      btn.className = "load-retry";
      btn.addEventListener("click", retry);
      row.append(btn);
    }
    container.replaceChildren(row);
  }

  async function loadText(url, cache) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, { cache, signal: controller.signal });
      if (!response.ok) throw new Error("HTTP " + response.status);
      return await response.text();
    } finally {
      clearTimeout(timer);
    }
  }

  // All local maps use a single SVG with path geometry. Only import those
  // attributes, never a server error page or arbitrary active markup.
  function parseMap(text) {
    const ns = "http://www.w3.org/2000/svg";
    const root = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
    if (root.localName !== "svg" || root.namespaceURI !== ns ||
        !root.hasAttribute("viewBox") || !root.children.length) {
      throw new Error("Invalid map");
    }
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "travel-map");
    svg.setAttribute("viewBox", root.getAttribute("viewBox"));
    for (const shape of root.children) {
      if (shape.localName !== "path" || !shape.getAttribute("d")) throw new Error("Invalid shape");
      const path = document.createElementNS(ns, "path");
      path.setAttribute("class", shape.getAttribute("class") || "rg");
      path.setAttribute("d", shape.getAttribute("d"));
      svg.append(path);
    }
    return svg;
  }

  async function loadMap(stage) {
    if (stage.dataset.loaded || stage.getAttribute("aria-busy") === "true") return;
    stage.setAttribute("aria-busy", "true");
    status(stage, "Loading map…", "正在加载地图…");
    try {
      const text = await loadText(stage.dataset.svg, "default");
      stage.replaceChildren(parseMap(text));
      stage.dataset.loaded = "1";
    } catch {
      status(stage, "Map unavailable.", "地图加载失败。", () => loadMap(stage));
    } finally {
      stage.setAttribute("aria-busy", "false");
    }
  }

  function initMaps(buttonSelector, panelSelector, key, trigger) {
    const buttons = document.querySelectorAll(buttonSelector);
    if (!buttons.length) return;
    const panels = document.querySelectorAll(panelSelector);
    const initial = document.querySelector(buttonSelector + ".is-active") || buttons[0];
    function select(button) {
      buttons.forEach(b => b.classList.toggle("is-active", b === button));
      panels.forEach(panel => {
        panel.hidden = panel.dataset.panel !== button.dataset[key];
        if (!panel.hidden) loadMap(panel.querySelector(".map-stage"));
      });
    }
    buttons.forEach(b => b.addEventListener("click", () => select(b)));
    if (trigger) trigger.addEventListener("click", () => select(initial));
    else select(initial);
  }

  // Nav "CV" dropdown: download the CV PDF, or show a modal if it isn't up yet.
  function initCvDownload() {
    var trigs = document.querySelectorAll("[data-cv-download]");
    if (!trigs.length) return;
    var PDF = "assets/cv.pdf";          // upload this file to enable the download
    var modal = document.getElementById("modal-cv");
    function openM() { if (modal) { modal.classList.add("is-open"); document.body.classList.add("modal-open"); } }
    function closeM() { if (modal) { modal.classList.remove("is-open"); document.body.classList.remove("modal-open"); } }
    if (modal) {
      Array.prototype.forEach.call(modal.querySelectorAll("[data-close]"), function (b) {
        b.addEventListener("click", closeM);
      });
      document.addEventListener("keydown", function (e) {
        if ((e.key === "Escape" || e.key === "Esc") && modal.classList.contains("is-open")) closeM();
      });
    }
    Array.prototype.forEach.call(trigs, function (b) {
      b.addEventListener("click", function () {
        fetch(PDF, { method: "HEAD" }).then(function (r) {
          if (r.ok) {
            var a = document.createElement("a");
            a.href = PDF;
            a.setAttribute("download", "Peiwen_Zhou_CV.pdf");
            document.body.appendChild(a); a.click(); a.remove();
          } else { openM(); }
        }).catch(openM);
      });
    });
  }

  // Compare local calendar dates without including daylight-saving offsets.
  function initSchedule() {
    const list = document.getElementById("sched-list");
    if (!list) return;
    let loadedAt = 0;

    function render(items) {
      const now = new Date();
      const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      const rows = document.createDocumentFragment();
      for (const item of items) {
        const end = item.end || item.start;
        const age = end ? (today - Date.parse(end + "T00:00:00Z")) / 86400000 : 0;
        if (age >= 7) continue;
        const row = document.createElement("li");
        row.className = "sched__item" + (age >= 2 ? " sched__item--expired" : "");
        const date = localized("div", item.dateEn || "", item.dateZh || item.dateEn || "");
        date.className = "sched__date";
        const desc = localized("div", item.descEn || "", item.descZh || item.descEn || "");
        desc.className = "sched__desc";
        row.append(date, desc);
        rows.append(row);
      }
      if (rows.childElementCount) list.replaceChildren(rows);
      else status(list, "No recent schedule.", "暂无近期日程。");
    }

    async function refresh() {
      if (list.getAttribute("aria-busy") === "true") return;
      list.setAttribute("aria-busy", "true");
      status(list, "Loading schedule…", "正在加载日程…");
      try {
        const data = JSON.parse(await loadText("schedule.json", "no-store"));
        if (!Array.isArray(data.items)) throw new Error("Invalid schedule");
        render(data.items);
        loadedAt = Date.now();
      } catch {
        loadedAt = 0;
        status(list, "Schedule unavailable.", "日程加载失败。", refresh);
      } finally {
        list.setAttribute("aria-busy", "false");
      }
    }
    document.querySelector('[data-modal="modal-schedule"]').addEventListener("click", () => {
      if (Date.now() - loadedAt > 60000) refresh();
    });
    refresh();
  }

  // Type the shortcut outside form fields to open the schedule manager.
  function initSecretEntrance() {
    var shortcut = "attic";
    var buf = "";
    document.addEventListener("keydown", function (e) {
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (!e.key || e.key.length !== 1 || !/[a-z]/i.test(e.key)) return;
      buf = (buf + e.key.toLowerCase()).slice(-shortcut.length);
      if (buf === shortcut) window.location.href = "attic.html";
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyLang("en");
    initToggle();
    initScrollSpy();
    initPalette();
    initNameEgg();
    initYearNav();
    initModals();
    initPrivacy();
    initFormulaRain();
    initLightbox();
    initTilt();
    initDropdown();
    initFeedEnd();
    initMaps(".map-tab", ".map-panel", "map", document.querySelector('[data-modal="modal-travels"]'));
    initMaps(".prov-btn", ".prov-panel", "prov");
    initCvDownload();
    initSchedule();
    initSecretEntrance();
  });
})();
