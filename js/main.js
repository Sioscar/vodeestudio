(function () {
  var I18N = window.VODEE_I18N;
  var HTML_LANG = { zh: "zh-Hans", ja: "ja", en: "en" };
  var OG_LOCALE = { zh: "zh_CN", ja: "ja_JP", en: "en_US" };

  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var toggleLabel = document.querySelector(".nav-toggle-label");
  var panel = document.querySelector(".nav-panel");
  var mq = window.matchMedia("(max-width: 760px)");
  var lang = "zh";
  var currentFilter = "all";

  var cards = Array.prototype.slice.call(document.querySelectorAll(".card"));
  var countEl = document.querySelector("#works-count");
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var navLinks = Array.prototype.slice.call(panel.querySelectorAll("a[href^='#']"));

  function setMeta(attr, key, value) {
    var el = document.querySelector('meta[' + attr + '="' + key + '"]');
    if (el) el.setAttribute("content", value);
  }

  function readLang() {
    try {
      var saved = localStorage.getItem("vodee-lang");
      if (saved && Object.prototype.hasOwnProperty.call(I18N, saved)) return saved;
    } catch (err) {
      /* private mode or blocked storage */
    }
    return "zh";
  }

  function updateCount() {
    if (!countEl) return;
    var n = cards.filter(function (card) { return !card.hidden; }).length;
    var template = I18N[lang]["works.count"] || "{n}";
    countEl.textContent = template.replace("{n}", String(n));
  }

  function applyFilter(id) {
    currentFilter = id;
    filterButtons.forEach(function (btn) {
      var on = btn.getAttribute("data-filter") === id;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    cards.forEach(function (card) {
      var show = id === "all" || card.getAttribute("data-discipline") === id;
      card.hidden = !show;
    });
    updateCount();
  }

  function applyLang(next) {
    if (!Object.prototype.hasOwnProperty.call(I18N, next)) next = "zh";
    lang = next;
    var dict = I18N[lang];
    document.documentElement.lang = HTML_LANG[lang] || lang;
    document.documentElement.setAttribute("data-lang", lang);
    document.title = dict["meta.title"];
    setMeta("name", "description", dict["meta.description"]);
    setMeta("property", "og:title", dict["meta.title"]);
    setMeta("property", "og:description", dict["meta.description"]);
    setMeta("property", "og:locale", OG_LOCALE[lang] || "zh_CN");

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (Object.prototype.hasOwnProperty.call(dict, key)) el.textContent = dict[key];
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      if (dict[key]) el.setAttribute("aria-label", dict[key]);
    });

    document.querySelectorAll(".lang [data-lang]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-lang") === lang ? "true" : "false");
    });

    try {
      localStorage.setItem("vodee-lang", lang);
    } catch (err) {
      /* ignore */
    }

    updateCount();
    syncNav();
  }

  function placePanel() {
    var h = header.getBoundingClientRect().height;
    panel.style.top = h + "px";
    panel.style.height = "calc(100dvh - " + h + "px)";
  }

  function syncNav() {
    var mobile = mq.matches;
    var open = mobile && panel.classList.contains("is-open");
    if (!mobile) {
      panel.classList.remove("is-open");
      document.body.classList.remove("nav-open");
      panel.style.top = "";
      panel.style.height = "";
      panel.inert = false;
      toggle.setAttribute("aria-expanded", "false");
    } else {
      panel.inert = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) placePanel();
    }
    var label = open ? I18N[lang]["nav.close"] : I18N[lang]["nav.open"];
    if (toggleLabel) toggleLabel.textContent = label;
  }

  function closeNav(restoreFocus) {
    panel.classList.remove("is-open");
    document.body.classList.remove("nav-open");
    syncNav();
    if (restoreFocus) toggle.focus();
  }

  function openNav() {
    panel.classList.add("is-open");
    document.body.classList.add("nav-open");
    syncNav();
    var first = panel.querySelector("a");
    if (first) first.focus();
  }

  toggle.addEventListener("click", function () {
    if (panel.classList.contains("is-open")) closeNav(false);
    else openNav();
  });

  panel.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      if (mq.matches) closeNav(false);
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && panel.classList.contains("is-open")) closeNav(true);
  });

  if (typeof mq.addEventListener === "function") mq.addEventListener("change", syncNav);
  else mq.addListener(syncNav);

  window.addEventListener("resize", function () {
    if (panel.classList.contains("is-open") && mq.matches) placePanel();
  });

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyFilter(btn.getAttribute("data-filter"));
    });
  });

  document.querySelectorAll("[data-jump-filter]").forEach(function (link) {
    link.addEventListener("click", function () {
      applyFilter(link.getAttribute("data-jump-filter"));
    });
  });

  document.querySelectorAll(".lang [data-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyLang(btn.getAttribute("data-lang"));
    });
  });

  if ("IntersectionObserver" in window) {
    var sections = navLinks
      .map(function (link) { return document.querySelector(link.getAttribute("href")); })
      .filter(Boolean);
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          var on = link.getAttribute("href") === "#" + entry.target.id;
          if (on) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
    sections.forEach(function (section) { observer.observe(section); });
  }

  applyLang(readLang());
  applyFilter("all");
})();
