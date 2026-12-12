// Shared static markup. These templates contain no remote or user-provided HTML.
(function () {
  "use strict";
  const header = document.querySelector("header[data-page]");
  const page = header.dataset.page;
  header.innerHTML = `
  <div class="nav__inner">
    <div class="nav__brand">
      <a href="#top"><span class="nm-given" data-en="Peiwen" data-zh="培文">Peiwen</span><span class="nm-sur" data-en="Zhou" data-zh="周">Zhou</span></a>
    </div>
    <nav class="nav__links" aria-label="Primary">
      <a class="nav__link nav__link--caps" href="#about" data-spy data-en="About" data-zh="关于">About</a>
      <div class="nav__dropdown">
        <button type="button" class="nav__link nav__link--caps nav__dropbtn" aria-haspopup="true" aria-expanded="false"><span class="lbl-full" data-en="Curriculum Vitae" data-zh="简历">Curriculum Vitae</span><span class="lbl-short" data-en="CV" data-zh="简历">CV</span></button>
        <div class="nav__menu" role="menu">
          <button type="button" class="nav__menu-item" data-cv-download data-en="Download" data-zh="下载">Download</button>
        </div>
      </div>
      <a class="nav__link nav__link--caps" href="#publications" data-spy><span class="lbl-full" data-en="Publications" data-zh="学术发表">Publications</span><span class="lbl-short" data-en="Pub" data-zh="发表">Pub</span></a>
      <div class="nav__dropdown">
        <button type="button" class="nav__link nav__link--caps nav__dropbtn" aria-haspopup="true" aria-expanded="false" data-en="Personal" data-zh="个人">Personal</button>
        <div class="nav__menu" role="menu">
          <button type="button" class="nav__menu-item" role="menuitem" data-modal="modal-schedule" data-en="Schedule" data-zh="日程">Schedule</button>
          <button type="button" class="nav__menu-item" role="menuitem" data-modal="modal-travels" data-en="Travels" data-zh="足迹">Travels</button>
          <a class="nav__menu-item" role="menuitem" href="cities.html" data-en="Cities" data-zh="城市">Cities</a>
          <a class="nav__menu-item" role="menuitem" href="gallery.html" data-en="Gallery" data-zh="相册">Gallery</a>
        </div>
      </div>
    </nav>
    <button type="button" class="lang-toggle" aria-label="Switch language" title="Switch language">
      <span class="lang-seg is-active" data-lang="en">EN</span>
      <span class="lang-seg" data-lang="zh">中</span>
    </button>
  </div>
  `;

  if (page !== "index") {
    header.querySelector(".nav__brand a").href = "index.html";
    for (const link of header.querySelectorAll("[data-spy]")) {
      link.href = "index.html" + link.hash;
      link.removeAttribute("data-spy");
      link.classList.remove("nav__link--caps");
    }
    for (const link of header.querySelectorAll(".nav__menu a")) {
      if (link.getAttribute("href") !== page + ".html") continue;
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
      link.closest(".nav__dropdown").querySelector("button").classList.add("is-active");
    }
  }

  document.body.insertAdjacentHTML("beforeend", `
<div class="modal" id="modal-travels">
  <div class="modal__backdrop" data-close></div>
  <div class="modal__dialog modal__dialog--map" role="dialog" aria-modal="true" aria-labelledby="travels-title">
    <button class="modal__close" type="button" data-close aria-label="Close">&times;</button>
    <h3 class="modal__title" id="travels-title" data-en="Travels" data-zh="足迹">Travels</h3>
    <div class="map-tabs" role="tablist">
      <button type="button" class="map-tab is-active" data-map="world" data-en="World" data-zh="世界">World</button>
      <button type="button" class="map-tab" data-map="china" data-en="China" data-zh="中国">China</button>
      <button type="button" class="map-tab" data-map="usa" data-en="USA" data-zh="美国">USA</button>
    </div>
    <div class="map-panel" data-panel="world">
      <div class="map-stage" data-svg="assets/maps/world.svg?v=17"></div>
      <ul class="map-legend">
        <li><div class="lg-head"><span class="lg-sw lg-sw--lived"></span><b data-en="Lived" data-zh="居住">Lived</b></div><div class="lg-names" data-en="China · United States" data-zh="美国 · 中国">China · United States</div></li>
        <li><div class="lg-head"><span class="lg-sw lg-sw--travel"></span><b data-en="Traveled" data-zh="旅游">Traveled</b></div><div class="lg-names" data-en="Japan · Singapore · South Korea · Vietnam" data-zh="韩国 · 日本 · 新加坡 · 越南">Japan · Singapore · South Korea · Vietnam</div></li>
        <li><div class="lg-head"><span class="lg-sw lg-sw--pass"></span><b data-en="Passed through" data-zh="路过">Passed through</b></div><div class="lg-names" data-en="Germany · Malaysia · Türkiye" data-zh="德国 · 马来西亚 · 土耳其">Germany · Malaysia · Türkiye</div></li>
      </ul>
    </div>
    <div class="map-panel" data-panel="china" hidden>
      <div class="map-stage-wrap">
        <div class="map-stage" data-svg="assets/maps/china.svg?v=16"></div>
        <p class="map-note" data-en="The South China Sea and its islands are China&#39;s territory." data-zh="中国南海及群岛是中国领土">The South China Sea and its islands are China&#39;s territory.</p>
      </div>
      <ul class="map-legend">
        <li><div class="lg-head"><span class="lg-sw lg-sw--lived"></span><b data-en="Lived" data-zh="居住">Lived</b></div><div class="lg-names" data-en="Beijing · Jiangsu" data-zh="北京 · 江苏">Beijing · Jiangsu</div></li>
        <li><div class="lg-head"><span class="lg-sw lg-sw--travel"></span><b data-en="Traveled" data-zh="旅游">Traveled</b></div><div class="lg-names" data-en="Anhui · Chongqing · Fujian · Guangdong · Guizhou · Hebei · Hong Kong · Hunan · Inner Mongolia · Jiangxi · Jilin · Macau · Shaanxi · Shandong · Shanghai · Shanxi · Sichuan · Tianjin · Zhejiang" data-zh="安徽 · 澳门 · 重庆 · 福建 · 广东 · 贵州 · 河北 · 湖南 · 江西 · 吉林 · 内蒙古 · 山东 · 上海 · 山西 · 陕西 · 四川 · 天津 · 香港 · 浙江">Anhui · Chongqing · Fujian · Guangdong · Guizhou · Hebei · Hong Kong · Hunan · Inner Mongolia · Jiangxi · Jilin · Macau · Shaanxi · Shandong · Shanghai · Shanxi · Sichuan · Tianjin · Zhejiang</div></li>
        <li><div class="lg-head"><span class="lg-sw lg-sw--pass"></span><b data-en="Passed through" data-zh="路过">Passed through</b></div><div class="lg-names" data-en="Hubei" data-zh="湖北">Hubei</div></li>
      </ul>
    </div>
    <div class="map-panel" data-panel="usa" hidden>
      <div class="map-stage-wrap">
        <div class="map-stage" data-svg="assets/maps/usa.svg?v=16"></div>
        <p class="map-note" data-en="Some U.S. overseas territories are not shown." data-zh="部分美国海外领地未在图中展示。">Some U.S. overseas territories are not shown.</p>
      </div>
      <ul class="map-legend">
        <li><div class="lg-head"><span class="lg-sw lg-sw--lived"></span><b data-en="Lived" data-zh="居住">Lived</b></div><div class="lg-names" data-en="New Jersey · Wisconsin" data-zh="威斯康星 · 新泽西">New Jersey · Wisconsin</div></li>
        <li><div class="lg-head"><span class="lg-sw lg-sw--travel"></span><b data-en="Traveled" data-zh="旅游">Traveled</b></div><div class="lg-names" data-en="Arizona · Illinois · Maryland · Massachusetts · Nevada · New York · Pennsylvania · Rhode Island · Utah · Virginia · Washington D.C." data-zh="宾夕法尼亚 · 弗吉尼亚 · 华盛顿特区 · 罗德岛 · 马里兰 · 马萨诸塞 · 内华达 · 纽约 · 亚利桑那 · 伊利诺伊 · 犹他">Arizona · Illinois · Maryland · Massachusetts · Nevada · New York · Pennsylvania · Rhode Island · Utah · Virginia · Washington D.C.</div></li>
        <li><div class="lg-head"><span class="lg-sw lg-sw--pass"></span><b data-en="Passed through" data-zh="路过">Passed through</b></div><div class="lg-names" data-en="California · Connecticut · Delaware · Michigan" data-zh="加利福尼亚 · 康涅狄格 · 密歇根 · 特拉华">California · Connecticut · Delaware · Michigan</div></li>
      </ul>
    </div>
  </div>
</div>

<div class="modal" id="modal-schedule">
  <div class="modal__backdrop" data-close></div>
  <div class="modal__dialog modal__dialog--wide" role="dialog" aria-modal="true" aria-labelledby="schedule-title">
    <button class="modal__close" type="button" data-close aria-label="Close">&times;</button>
    <h3 class="modal__title" id="schedule-title" data-en="Peiwen's Recent Schedule" data-zh="周培文的近期日程">Peiwen's Recent Schedule</h3>
    <ul class="sched" id="sched-list" aria-live="polite"></ul>
  </div>
</div>

<div class="modal" id="modal-cv">
  <div class="modal__backdrop" data-close></div>
  <div class="modal__dialog" role="dialog" aria-modal="true" aria-labelledby="cv-title">
    <button class="modal__close" type="button" data-close aria-label="Close">&times;</button>
    <h3 class="modal__title" id="cv-title" data-en="CV coming soon" data-zh="简历即将上线">CV coming soon</h3>
    <p class="cv-note" data-en="The CV PDF has not been uploaded yet — please check back later." data-zh="简历 PDF 暂未上传，请稍后再来。">The CV PDF has not been uploaded yet — please check back later.</p>
  </div>
</div>
  `);
})();
