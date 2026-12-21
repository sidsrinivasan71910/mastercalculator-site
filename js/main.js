/* ============================================================
   MASTER CALCULATOR — BEHAVIOUR
   Builds the tabs, libraries and readers from js/guides.js and js/data.js.
   ============================================================ */

(function () {
  "use strict";

  var DATA = typeof SITE_DATA !== "undefined" ? SITE_DATA : { site: {}, tabs: [] };
  var site = DATA.site || {};
  var tabsData = DATA.tabs || [];
  var guideSubjectOrder = DATA.guideSubjects || [];

  var root = document.documentElement;
  var header = document.querySelector(".site-header");
  var tabsBar = document.getElementById("tabs");
  var panelsHost = document.getElementById("panels");
  var footerSections = document.getElementById("footer-sections");

  var tabButtons = [];
  var panels = [];
  var itemIndex = {};
  var videoSelectors = {};
  var guideSelectors = {};
  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var intro = document.getElementById("intro");
  var introCopy = DATA.intro || {};

  /* ---------- helpers ---------- */

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Stable soft tint (1-5) for a topic/tag, so the same label always
  // gets the same badge colour across the site.
  function toneFor(value, fallback) {
    var text = String(value || "");
    if (!text) return "tag-tone-" + (fallback || 1);
    var sum = 0;
    for (var i = 0; i < text.length; i += 1) {
      sum = (sum * 31 + text.charCodeAt(i)) % 9973;
    }
    return "tag-tone-" + ((sum % 5) + 1);
  }

  // Panel kickers read "01 — Lessons". Give the index the accent colour
  // and swap the dash for a hairline rule, so section numbers feel designed
  // instead of just typed into the label.
  function kickerMarkup(text) {
    var value = esc(text || "");
    var match = /^(\d{1,2})\s*[\u2014\u2013-]\s*(.+)$/.exec(value);
    if (!match) return value;
    return '<span class="kicker-num">' + match[1] + "</span>" +
      '<span class="kicker-rule" aria-hidden="true"></span>' +
      match[2];
  }

  function plural(n, word) {
    return n + " " + word + (n === 1 ? "" : "s");
  }

  var COUNT_WORD = { video: "lesson", guide: "guide" };

  function countWord(tab) {
    return tab.countWord || COUNT_WORD[tab.type] || "item";
  }

  function youtubeId(link) {
    if (!link) return "";
    var match = String(link).match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
    if (match) return match[1];
    return /^[A-Za-z0-9_-]{11}$/.test(link) ? link : "";
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function shortRead(read) {
    return String(read || "").replace(/\s*read\s*$/i, "").trim();
  }

  function secondsOf(duration) {
    var parts = String(duration || "").trim().split(":").map(Number);
    if (!parts.length || parts.some(function (part) { return !isFinite(part); })) return 0;
    return parts.reduce(function (total, part) { return total * 60 + part; }, 0);
  }

  function watchLabel(duration) {
    var total = secondsOf(duration);
    if (!total) return "Watch";
    if (total < 60) return Math.round(total) + " SEC WATCH";
    return Math.max(1, Math.round(total / 60)) + " MIN WATCH";
  }

  var ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.4v13.2L19.5 12Z" fill="currentColor"/></svg>';
  var ICON_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
  var ICON_EXPAND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>';
  var ICON_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.4"/><path d="m16 16 4.2 4.2"/></svg>';
  var ICON_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  var ICON_FILTER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16l-6.4 7.1V19l-3.2 1.7v-8.6Z"/></svg>';
  var ICON_CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  var ICON_DOC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2.8h8l4 4v14.4H6z"/><path d="M14 2.8v4h4"/><path d="M9 11h6M9 14.5h6M9 18h4"/></svg>';

  var MEDIA_LABELS = { guide: "Study Guide", short: "Short", video: "Video" };

  // Matches a guide's `subject` against GUIDE_SUBJECTS by id OR label,
  // ignoring case and extra spaces — so "Math", "math" and "MATH" all work.
  function subjectKey(value) {
    return String(value == null ? "" : value).trim().toLowerCase();
  }

  function guideSubjectFor(value) {
    var key = subjectKey(value);
    if (!key) return null;
    return guideSubjectOrder.filter(function (subject) {
      return subjectKey(subject.id) === key || subjectKey(subject.label) === key;
    })[0] || null;
  }

  function guideSubjectLabel(id) {
    var found = guideSubjectFor(id);
    return found ? found.label : String(id == null ? "" : id).trim();
  }

  /* ---------- documents ---------- */

  function docInfo(url) {
    var value = String(url || "").trim();
    if (!value) return null;

    // Published Google files use /d/e/ instead of /d/. They need a
    // different embed URL than a normal “share” link.
    var published = /\/d\/e\//.test(value);

    var types = [
      {
        re: /docs\.google\.com\/document\/(?:u\/\d+\/)?d\/(?:e\/)?([A-Za-z0-9_-]+)/,
        kind: "Google Doc",
        embed: function (id) {
          return published
            ? "https://docs.google.com/document/d/e/" + id + "/pub?embedded=true"
            : "https://docs.google.com/document/d/" + id + "/preview";
        }
      },
      {
        re: /docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/(?:e\/)?([A-Za-z0-9_-]+)/,
        kind: "Google Sheet",
        embed: function (id) {
          return published
            ? "https://docs.google.com/spreadsheets/d/e/" + id + "/pubhtml?widget=true&headers=false"
            : "https://docs.google.com/spreadsheets/d/" + id + "/preview";
        }
      },
      {
        re: /docs\.google\.com\/presentation\/(?:u\/\d+\/)?d\/(?:e\/)?([A-Za-z0-9_-]+)/,
        kind: "Google Slides",
        embed: function (id) {
          return published
            ? "https://docs.google.com/presentation/d/e/" + id + "/embed"
            : "https://docs.google.com/presentation/d/" + id + "/preview";
        }
      },
      {
        re: /drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/,
        kind: "Google Drive file",
        embed: function (id) { return "https://drive.google.com/file/d/" + id + "/preview"; }
      },
      {
        re: /drive\.google\.com\/open\?id=([A-Za-z0-9_-]+)/,
        kind: "Google Drive file",
        embed: function (id) { return "https://drive.google.com/file/d/" + id + "/preview"; }
      },
      {
        re: /drive\.google\.com\/folders\/([A-Za-z0-9_-]+)/,
        kind: "Google Drive folder",
        embed: function (id) { return "https://drive.google.com/embeddedfolderview?id=" + id + "#grid"; }
      }
    ];

    for (var i = 0; i < types.length; i += 1) {
      var match = value.match(types[i].re);
      if (match) {
        return {
          kind: types[i].kind,
          embed: types[i].embed(match[1]),
          open: value,
          published: published
        };
      }
    }

    // Any other link (Notion, PDF, website) still gets an open button.
    return { kind: "Document", embed: "", open: value, published: false };
  }

  function docPreviewMarkup(item) {
    var url = item.docUrl || item.guideUrl || "";
    var custom = String(item.docEmbed || "").trim();
    var info = docInfo(url) || (custom ? { kind: "Google Doc", embed: "", open: url, published: false } : null);
    if (!info && !custom) return "";

    // Optional escape hatch: paste any embeddable URL into `docEmbed`
    // and it is used as the preview exactly as written.
    var embed = custom || info.embed;
    var isEmbed = !!embed;
    var openUrl = (info && info.open) || url || custom;
    var kind = (info && info.kind) || "Google Doc";
    var source = isEmbed
      ? (info.published ? "Published to the web · opens in a new tab" : "Google share link · opens in a new tab")
      : "External link · opens in a new tab";

    var openButton =
      '<a class="btn btn-primary btn-compact doc-preview-open" href="' + esc(openUrl) + '" target="_blank" rel="noopener noreferrer">Open in new tab ' + ICON_ARROW + "</a>";

    // The skeleton holds the frame's shape while the document paints, so the
    // panel never flashes an empty dark box or a blank white rectangle.
    var skeleton =
      '<span class="doc-skeleton" aria-hidden="true">' +
        '<span class="doc-skeleton-bar is-title"></span>' +
        '<span class="doc-skeleton-bar"></span>' +
        '<span class="doc-skeleton-bar is-short"></span>' +
        '<span class="doc-skeleton-bar"></span>' +
        '<span class="doc-skeleton-bar is-short"></span>' +
      "</span>";

    var body = isEmbed
      ? '<div class="doc-frame" data-doc-frame>' +
          skeleton +
          '<iframe src="' + esc(embed) + '" title="' + esc("Preview of " + item.title) + '" loading="lazy" allowfullscreen></iframe>' +
        "</div>" +
        '<p class="doc-preview-note">' +
          '<span class="doc-preview-note-icon" aria-hidden="true">' + ICON_DOC + "</span>" +
          '<span>Preview not loading? <a href="' + esc(openUrl) + '" target="_blank" rel="noopener noreferrer">Open the document in a new tab</a>.</span>' +
        "</p>"
      : '<div class="doc-link-panel">' +
          '<span class="doc-link-icon" aria-hidden="true">' + ICON_DOC + "</span>" +
          '<div class="doc-link-copy">' +
            "<strong>" + esc(kind) + " preview opens in a new tab</strong>" +
            "<p>This link can't be framed inside the page, so the full document opens in its own tab.</p>" +
          "</div>" +
          openButton +
        "</div>";

    return (
      '<section class="doc-preview' + (isEmbed ? "" : " is-link") + '" data-doc-preview>' +
        '<div class="doc-preview-head">' +
          '<span class="doc-preview-badge">' + esc(kind) + "</span>" +
          '<div class="doc-preview-copy">' +
            "<strong>" + (isEmbed ? "Document preview" : "Document link") + "</strong>" +
            "<span>" + source + "</span>" +
          "</div>" +
          (isEmbed ? openButton : "") +
        "</div>" +
        body +
      "</section>"
    );
  }

  // Iframe previews paint white for a moment. Keep the skeleton over the
  // frame until the document reports it has loaded (or a timeout passes),
  // then fade it out so the panel settles without a flash.
  function wireDocPreview(root) {
    var frame = root.querySelector("[data-doc-frame]");
    var iframe = frame && frame.querySelector("iframe");
    if (!frame || !iframe) return;

    var settled = false;
    frame.classList.add("is-loading");

    function settle() {
      if (settled) return;
      settled = true;
      frame.classList.remove("is-loading");
      frame.classList.add("is-ready");
    }

    iframe.addEventListener("load", settle);
    window.setTimeout(settle, 7000);
  }

  /* ---------- site links, year and theme ---------- */

  function linkSiteTargets() {
    document.querySelectorAll("[data-site-link]").forEach(function (a) {
      var key = a.getAttribute("data-site-link");
      var url = site[key];
      if (!url) return;
      a.setAttribute("href", key === "email" ? "mailto:" + url : url);
    });
  }

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  var themeToggle = document.querySelector(".theme-toggle");
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var SEASON_LABELS = {
    winter: "Winter edition",
    spring: "Spring edition",
    summer: "Summer edition",
    autumn: "Autumn edition"
  };

  function syncThemeLabel() {
    if (!themeToggle) return;
    var dark = root.dataset.theme === "dark";
    themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  }

  function syncSeasonLabel() {
    var season = root.dataset.season || "winter";
    document.querySelectorAll("[data-season-label]").forEach(function (el) {
      el.textContent = SEASON_LABELS[season] || "Seasonal edition";
    });
    if (themeMeta) themeMeta.setAttribute("content", root.dataset.theme === "light" ? "#f3f8ff" : "#0b1120");
  }

  syncThemeLabel();
  syncSeasonLabel();

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem("mc-theme", next); } catch (e) {}
      syncThemeLabel();
      syncSeasonLabel();
    });
  }

  function measureHeader() {
    if (header) root.style.setProperty("--header-h", header.offsetHeight + "px");
  }

  measureHeader();
  window.addEventListener("resize", measureHeader);
  if (window.ResizeObserver && header) new ResizeObserver(measureHeader).observe(header);

  /* ---------- home ---------- */

  // Small interactive plot: three functions from the notebook, sampled
  // in maths space and mapped into one SVG viewBox.
  var PLOT = { left: 30, right: 308, top: 14, bottom: 176 };

  var CURVES = [
    {
      key: "quadratic",
      short: "Quadratic",
      expr: "x^2 - 2x - 3",
      label: "x² − 2x − 3",
      fn: function (x) { return x * x - 2 * x - 3; },
      domain: [-3.4, 5.4],
      range: [-6.5, 10],
      xStep: 2,
      yStep: 5,
      roots: [-1, 3],
      rootLabels: ["−1", "3"],
      caption: "roots",
      answer: "x = −1 and 3",
      note: "vertex at (1, −4)"
    },
    {
      key: "sine",
      short: "Sine",
      expr: "sin(x)",
      label: "sin x",
      fn: Math.sin,
      domain: [-2 * Math.PI, 2 * Math.PI],
      range: [-1.9, 1.9],
      xStep: Math.PI,
      yStep: 1,
      roots: [-2 * Math.PI, -Math.PI, 0, Math.PI, 2 * Math.PI],
      rootLabels: ["−2π", "−π", "0", "π", "2π"],
      caption: "period",
      answer: "2π ≈ 6.28",
      note: "amplitude 1"
    },
    {
      key: "linear",
      short: "Linear",
      expr: "2x - 3",
      label: "2x − 3",
      fn: function (x) { return 2 * x - 3; },
      domain: [-4.2, 5.2],
      range: [-12, 8],
      xStep: 2,
      yStep: 4,
      roots: [1.5],
      rootLabels: ["1.5"],
      caption: "slope",
      answer: "m = 2",
      note: "x-intercept 1.5"
    }
  ];

  function plotMapX(x, curve) {
    return PLOT.left + ((x - curve.domain[0]) / (curve.domain[1] - curve.domain[0])) * (PLOT.right - PLOT.left);
  }

  function plotMapY(y, curve) {
    return PLOT.bottom - ((y - curve.range[0]) / (curve.range[1] - curve.range[0])) * (PLOT.bottom - PLOT.top);
  }

  function plotPath(curve) {
    var d = "";
    var steps = 180;
    for (var i = 0; i <= steps; i += 1) {
      var x = curve.domain[0] + ((curve.domain[1] - curve.domain[0]) * i) / steps;
      var y = curve.fn(x);
      if (!isFinite(y)) continue;
      d += (d ? " L" : "M") + plotMapX(x, curve).toFixed(1) + " " + plotMapY(y, curve).toFixed(1);
    }
    return d;
  }

  function plotGrid(curve) {
    var grid = "";
    var axis = "";
    var x = Math.ceil(curve.domain[0] / curve.xStep) * curve.xStep;
    for (; x <= curve.domain[1] + 1e-9; x += curve.xStep) {
      if (Math.abs(x) < 1e-9) continue;
      var px = plotMapX(x, curve).toFixed(1);
      grid += '<line x1="' + px + '" y1="' + PLOT.top + '" x2="' + px + '" y2="' + PLOT.bottom + '"/>';
    }
    var y = Math.ceil(curve.range[0] / curve.yStep) * curve.yStep;
    for (; y <= curve.range[1] + 1e-9; y += curve.yStep) {
      if (Math.abs(y) < 1e-9) continue;
      var py = plotMapY(y, curve).toFixed(1);
      grid += '<line x1="' + PLOT.left + '" y1="' + py + '" x2="' + PLOT.right + '" y2="' + py + '"/>';
    }
    if (curve.domain[0] < 0 && curve.domain[1] > 0) {
      var ax = plotMapX(0, curve).toFixed(1);
      axis += '<line x1="' + ax + '" y1="' + PLOT.top + '" x2="' + ax + '" y2="' + PLOT.bottom + '"/>';
    }
    if (curve.range[0] < 0 && curve.range[1] > 0) {
      var ay = plotMapY(0, curve).toFixed(1);
      axis += '<line x1="' + PLOT.left + '" y1="' + ay + '" x2="' + PLOT.right + '" y2="' + ay + '"/>';
    }
    return { grid: grid, axis: axis };
  }

  function plotRoots(curve) {
    var zeroY = plotMapY(0, curve);
    var labelY = Math.min(PLOT.bottom - 4, Math.max(PLOT.top + 12, zeroY + 15));
    return curve.roots.map(function (root, index) {
      var px = plotMapX(root, curve).toFixed(1);
      return '<circle class="plot-root" cx="' + px + '" cy="' + zeroY.toFixed(1) + '" r="4"/>' +
        '<text class="plot-label" x="' + px + '" y="' + labelY.toFixed(1) + '" text-anchor="middle">' + curve.rootLabels[index] + "</text>";
    }).join("");
  }

  function graphLabMarkup() {
    var curve = CURVES[0];
    var grid = plotGrid(curve);

    return (
      '<figure class="hero-figure graph-lab" data-graph-lab>' +
        '<div class="plot-card">' +
          '<div class="lab-top">' +
            '<span class="lab-kicker mono"><span class="lab-dot" aria-hidden="true"></span>interactive plot</span>' +
            '<span class="lab-hint mono">trace the curve</span>' +
          "</div>" +
          '<div class="lab-bar">' +
            '<span class="plot-eq mono" data-plot-eq>y = ' + curve.label + "</span>" +
            '<div class="lab-switch" role="group" aria-label="Choose a function">' +
              CURVES.map(function (entry, index) {
                return '<button class="lab-curve" type="button" data-curve="' + entry.key + '" aria-pressed="' + (index === 0 ? "true" : "false") + '">' + entry.short + "</button>";
              }).join("") +
            "</div>" +
          "</div>" +
          '<div class="plot-stage">' +
            '<svg class="plot" viewBox="0 0 320 192" role="img" aria-label="Interactive graph of y = ' + curve.label + '">' +
              '<g class="plot-grid" data-plot-grid>' + grid.grid + "</g>" +
              '<g class="plot-axis" data-plot-axis>' + grid.axis + "</g>" +
              '<path class="plot-curve" data-plot-curve pathLength="1" d="' + plotPath(curve) + '"/>' +
              '<g class="plot-roots" data-plot-roots>' + plotRoots(curve) + "</g>" +
              '<g class="plot-cursor" data-plot-cursor aria-hidden="true">' +
                '<line class="plot-cursor-line" x1="0" y1="' + PLOT.top + '" x2="0" y2="' + PLOT.bottom + '"/>' +
                '<circle class="plot-cursor-dot" cx="0" cy="0" r="4.6"/>' +
              "</g>" +
            "</svg>" +
            '<div class="plot-readout mono">' +
              '<span class="plot-readout-value" data-readout-x>x —</span>' +
              '<span class="plot-readout-value" data-readout-y>y —</span>' +
            "</div>" +
          "</div>" +
          '<div class="plot-foot">' +
            '<span class="mono"><span class="plot-foot-dot" aria-hidden="true"></span><span data-curve-caption>' + curve.caption + "</span></span>" +
            '<span class="mono plot-answer" data-curve-answer>' + curve.answer + "</span>" +
          "</div>" +
          '<div class="lab-foot">' +
            '<span class="mono" data-curve-note>' + curve.note + "</span>" +
            '<div class="lab-actions">' +
              '<button class="lab-open" type="button" data-open-calculator data-calc-seed="' + curve.expr + '" aria-haspopup="dialog">Expand calculator ' + ICON_EXPAND + "</button>" +
              '<button class="lab-link" type="button" data-goto="lessons">browse lessons ' + ICON_ARROW + "</button>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</figure>"
    );
  }

  function wireGraphLab(scope) {
    var lab = scope.querySelector("[data-graph-lab]");
    if (!lab) return;

    var svg = lab.querySelector(".plot");
    var path = lab.querySelector("[data-plot-curve]");
    var gridEl = lab.querySelector("[data-plot-grid]");
    var axisEl = lab.querySelector("[data-plot-axis]");
    var rootsEl = lab.querySelector("[data-plot-roots]");
    var cursor = lab.querySelector("[data-plot-cursor]");
    var cursorLine = lab.querySelector(".plot-cursor-line");
    var cursorDot = lab.querySelector(".plot-cursor-dot");
    var eqEl = lab.querySelector("[data-plot-eq]");
    var captionEl = lab.querySelector("[data-curve-caption]");
    var answerEl = lab.querySelector("[data-curve-answer]");
    var noteEl = lab.querySelector("[data-curve-note]");
    var readX = lab.querySelector("[data-readout-x]");
    var readY = lab.querySelector("[data-readout-y]");
    var calcEngine = window.MCCalcEngine;
    var buttons = Array.prototype.slice.call(lab.querySelectorAll("[data-curve]"));
    var current = CURVES[0];
    var rect = null;
    var frame = 0;
    var lastEvent = null;
    var hideTimer = 0;

    function fmt(n) {
      var v = Math.abs(n) < 0.005 ? 0 : n;
      return calcEngine.fmt(v, 2);
    }

    function hideCursor() {
      cursor.classList.remove("is-on");
      lab.classList.remove("is-live");
      readX.textContent = "x —";
      readY.textContent = "y —";
    }

    function setCurve(curve) {
      current = curve;
      buttons.forEach(function (button) {
        button.setAttribute("aria-pressed", button.getAttribute("data-curve") === curve.key ? "true" : "false");
      });

      var grid = plotGrid(curve);
      gridEl.innerHTML = grid.grid;
      axisEl.innerHTML = grid.axis;
      rootsEl.innerHTML = plotRoots(curve);
      path.setAttribute("d", plotPath(curve));
      eqEl.textContent = "y = " + curve.label;
      captionEl.textContent = curve.caption;
      answerEl.textContent = curve.answer;
      noteEl.textContent = curve.note;
      var opener = lab.querySelector("[data-open-calculator]");
      if (opener) opener.setAttribute("data-calc-seed", curve.expr);
      svg.setAttribute("aria-label", "Interactive graph of y = " + curve.label);
      hideCursor();

      if (path.animate && !prefersReduced) {
        path.animate(
          [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
          { duration: 520, easing: "cubic-bezier(0.65, 0, 0.35, 1)" }
        );
      }
    }

    function readAt(event) {
      if (!rect) rect = svg.getBoundingClientRect();
      if (!rect.width) return;
      var px = ((event.clientX - rect.left) / rect.width) * 320;
      var t = (px - PLOT.left) / (PLOT.right - PLOT.left);
      if (t < -0.01 || t > 1.01) { hideCursor(); return; }
      t = Math.max(0, Math.min(1, t));

      var x = current.domain[0] + t * (current.domain[1] - current.domain[0]);
      var y = current.fn(x);
      var py = plotMapY(y, current);
      var clamped = Math.max(PLOT.top, Math.min(PLOT.bottom, py));

      cursorLine.setAttribute("x1", px.toFixed(1));
      cursorLine.setAttribute("x2", px.toFixed(1));
      cursorDot.setAttribute("cx", px.toFixed(1));
      cursorDot.setAttribute("cy", clamped.toFixed(1));
      cursorDot.style.opacity = py < PLOT.top - 3 || py > PLOT.bottom + 3 ? "0" : "1";
      cursor.classList.add("is-on");
      lab.classList.add("is-live");

      readX.textContent = "x = " + fmt(x);
      readY.textContent = "y = " + (py < PLOT.top - 3 || py > PLOT.bottom + 3 ? "off chart" : fmt(y));
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        var next = CURVES.filter(function (entry) { return entry.key === button.getAttribute("data-curve"); })[0];
        if (next && next !== current) setCurve(next);
      });
    });

    svg.addEventListener("pointerenter", function () {
      rect = svg.getBoundingClientRect();
    });

    svg.addEventListener("pointermove", function (event) {
      lastEvent = event;
      if (frame) return;
      frame = window.requestAnimationFrame(function () {
        frame = 0;
        if (lastEvent) readAt(lastEvent);
      });
    });

    svg.addEventListener("pointerdown", function (event) {
      rect = svg.getBoundingClientRect();
      readAt(event);
    });

    function scheduleHide() {
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(hideCursor, 1600);
    }

    svg.addEventListener("pointerup", function (event) {
      if (event.pointerType === "touch") scheduleHide();
    });

    svg.addEventListener("pointerleave", function () {
      hideCursor();
    });

    window.addEventListener("resize", function () { rect = null; });
  }

  /* ---------- spotlight ---------- */

  function tabById(id) {
    return tabsData.filter(function (tab) { return tab.id === id; })[0] || null;
  }

  function pickItem(tab, preferDoc) {
    var items = ((tab && tab.items) || []).slice();
    if (preferDoc) {
      var documented = items.filter(function (item) { return !!item.docUrl; });
      if (documented.length) items = documented;
    }
    if (!items.length) return null;
    // Hand-written entries have no videoId; auto-imported titles are often
    // long and hashtag-heavy, so they make a poor spotlight pick.
    var curated = items.filter(function (item) { return !item.videoId; });
    var pool = curated.length ? curated : items;
    var popular = pool.filter(function (item) { return item.popular; });
    return popular.length ? popular[0] : pool[pool.length - 1];
  }

  function spotTopic(item) {
    return item.topic || item.subject || "General";
  }

  function videoSpot(item, kind) {
    var shorts = kind === "short";
    var tab = shorts ? "shorts" : "lessons";
    var topic = spotTopic(item);
    var generic = shorts ? "shorts" : "lessons";
    var label = (shorts ? "Short" : "Lesson") +
      (topic && topic.toLowerCase() !== generic ? " · " + esc(topic) : "");
    var action = shorts ? "Watch short" : "Watch lesson";
    var fallback = (item.tags || []).slice(0, 3).join(" · ") || "A quick, clear explanation.";

    return (
      '<article class="spot-card spot-video">' +
        '<div class="spot-media tone-' + (item.tone || 1) + '">' +
          '<span class="spot-glyph" aria-hidden="true">' + esc(item.glyph || "∑") + "</span>" +
          thumbImage(item) +
          '<span class="spot-media-play" aria-hidden="true">' + ICON_PLAY + "</span>" +
          '<span class="spot-duration mono">' + esc(item.duration || "") + "</span>" +
        "</div>" +
        '<div class="spot-copy">' +
          '<p class="spot-label mono">' + label + "</p>" +
          '<h3 class="spot-title">' + esc(item.title) + "</h3>" +
          '<p class="spot-text">' + esc(item.description || fallback) + "</p>" +
          '<div class="spot-actions">' +
            '<button class="spot-link" type="button" data-item-id="' + esc(item.id) + '">' + action + " " + ICON_ARROW + "</button>" +
            '<button class="spot-sub" type="button" data-goto="' + tab + '">All ' + (shorts ? "shorts" : "lessons") + " " + ICON_ARROW + "</button>" +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function guideSpot(guide) {
    var label = "Study Guide · " + esc(guide.topic || guide.subject || "Notes");
    var meta = [guide.read, "Free document"].filter(Boolean).join(" · ");

    return (
      '<article class="spot-card spot-guide">' +
        '<div class="spot-media is-doc">' +
          '<span class="spot-doc-icon" aria-hidden="true">' + ICON_DOC + "</span>" +
          '<span class="spot-doc-note mono">' + esc(guide.section || "Document") + "</span>" +
        "</div>" +
        '<div class="spot-copy">' +
          '<p class="spot-label mono">' + label + "</p>" +
          '<h3 class="spot-title">' + esc(guide.title) + "</h3>" +
          '<p class="spot-text">' + esc(guide.description || "Open the guide to read the notes.") + "</p>" +
          '<div class="spot-actions">' +
            '<button class="spot-link" type="button" data-guide-jump="' + esc(guide.id) + '">Open the guide ' + ICON_ARROW + "</button>" +
            '<button class="spot-sub" type="button" data-goto="study-guides">All guides ' + ICON_ARROW + "</button>" +
          "</div>" +
          '<p class="spot-meta mono">' + esc(meta) + "</p>" +
        "</div>" +
      "</article>"
    );
  }

  function spotlightMarkup() {
    var views = [];
    var shortPick = pickItem(tabById("shorts"));
    var lessonPick = pickItem(tabById("lessons"));
    var guidePick = pickItem(tabById("study-guides"), true);

    if (shortPick) views.push({ id: "short", label: "Short", html: videoSpot(shortPick, "short") });
    if (lessonPick) views.push({ id: "lesson", label: "Lesson", html: videoSpot(lessonPick, "lesson") });
    if (guidePick) views.push({ id: "guide", label: "Guide", html: guideSpot(guidePick) });
    if (!views.length) return "";

    return (
      '<section class="home-spotlight" data-spotlight data-reveal aria-label="Featured content">' +
        '<div class="spotlight-head">' +
          "<div>" +
            '<p class="kicker">Featured</p>' +
            "<h2>A short, a lesson, or a guide</h2>" +
            '<p class="home-section-sub">A few picks from the channel and the study guides — switch between them right here.</p>' +
          "</div>" +
          '<div class="spot-switch" role="tablist" aria-label="Spotlight format">' +
            views.map(function (view, index) {
              return '<button class="spot-tab" type="button" role="tab" id="spot-tab-' + view.id + '" aria-controls="spot-view-' + view.id + '" data-spot="' + view.id + '" aria-selected="' + (index === 0 ? "true" : "false") + '" tabindex="' + (index === 0 ? "0" : "-1") + '">' + view.label + "</button>";
            }).join("") +
          "</div>" +
        "</div>" +
        '<div class="spot-body">' +
          views.map(function (view, index) {
            return '<div class="spot-view' + (index === 0 ? " is-in" : "") + '" id="spot-view-' + view.id + '" data-spot-view="' + view.id + '" role="tabpanel" aria-labelledby="spot-tab-' + view.id + '"' + (index === 0 ? "" : " hidden") + ">" + view.html + "</div>";
          }).join("") +
        "</div>" +
      "</section>"
    );
  }

  function wireSpotlight(scope) {
    var rootEl = scope.querySelector("[data-spotlight]");
    if (!rootEl) return;

    var tabs = Array.prototype.slice.call(rootEl.querySelectorAll("[data-spot]"));
    var views = Array.prototype.slice.call(rootEl.querySelectorAll("[data-spot-view]"));
    if (!tabs.length) return;

    function select(id, focus) {
      tabs.forEach(function (tab) {
        var on = tab.getAttribute("data-spot") === id;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
        if (on && focus) tab.focus();
      });
      views.forEach(function (view) {
        var on = view.getAttribute("data-spot-view") === id;
        view.hidden = !on;
        if (on) {
          view.classList.remove("is-in");
          void view.offsetWidth;
          view.classList.add("is-in");
        }
      });
    }

    rootEl.addEventListener("click", function (event) {
      var tab = event.target.closest("[data-spot]");
      if (tab) select(tab.getAttribute("data-spot"));
    });

    rootEl.addEventListener("keydown", function (event) {
      var current = event.target.closest("[data-spot]");
      if (!current) return;
      var index = tabs.indexOf(current);
      var next = -1;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      if (next > -1) {
        event.preventDefault();
        select(tabs[next].getAttribute("data-spot"), true);
      }
    });
  }

  function wireHome(scope) {
    wireGraphLab(scope);
    wireSpotlight(scope);
  }

  /* ---------- home cards ---------- */

  function thumbImage(item, compact) {
    var id = youtubeId(item.link);
    if (!id) return "";
    var portrait = compact && item.kind === "short";
    var base = "https://i.ytimg.com/vi/" + esc(id) + "/";
    var src = base + (portrait ? "oar2" : "maxresdefault") + ".jpg";
    var fallback = base + "hqdefault.jpg";
    return (
      '<img class="thumb-img" src="' + src + '" alt="" loading="lazy" decoding="async"' +
        ' data-fallback="' + fallback + '"' +
        ' onload="this.parentNode.classList.add(\'has-thumb\')"' +
        ' onerror="if(this.dataset.fallback){this.src=this.dataset.fallback;this.removeAttribute(\'data-fallback\');}else{this.remove();}" />' +
      '<span class="thumb-shade" aria-hidden="true"></span>'
    );
  }

  function thumb(item) {
    // Lessons are the default format, so only shorts get a badge. That keeps
    // a grid of lesson cards from looking like a row of repeated labels.
    var badge = item.kind === "short"
      ? '<span class="badge badge-short">Short</span>'
      : "";

    return (
      '<div class="card-thumb tone-' + (item.tone || 1) + '">' +
        '<span class="glyph" aria-hidden="true">' + esc(item.glyph || "∑") + "</span>" +
        thumbImage(item, true) +
        badge +
        '<span class="duration mono">' + esc(item.duration || "") + "</span>" +
        '<span class="play" aria-hidden="true">' + ICON_PLAY + "</span>" +
      "</div>"
    );
  }

  function videoCard(item, index) {
    var ranked = typeof index === "number";
    var lead = index === 0;
    var tag = '<span class="tag ' + toneFor(item.topic || item.title) + '">' + esc(item.topic || "General") + "</span>";
    var hit = '<button class="card-hit" type="button" data-item-id="' + esc(item.id) + '" aria-label="Watch: ' + esc(item.title) + '"></button>';
    var rank = ranked ? '<span class="card-rank mono" aria-hidden="true">' + pad2(index + 1) + "</span>" : "";

    if (lead) {
      return (
        '<article class="card video-card card-lead">' +
          '<div class="card-thumb tone-' + (item.tone || 1) + '">' +
            '<span class="glyph" aria-hidden="true">' + esc(item.glyph || "∑") + "</span>" +
            '<span class="lead-watermark" aria-hidden="true">' + esc(item.subject || item.topic || "Lesson") + "</span>" +
            thumbImage(item) +
            rank +
            '<span class="duration mono">' + esc(item.duration || "") + "</span>" +
            '<span class="play" aria-hidden="true">' + ICON_PLAY + "</span>" +
            '<div class="lead-caption">' +
              '<span class="lead-kicker mono">' + (item.kind === "short" ? "Short to start" : "Lesson to start") + "</span>" +
              '<h3 class="lead-title">' + esc(item.title) + "</h3>" +
            "</div>" +
          "</div>" +
          '<div class="card-body card-body-lead">' +
            (item.description ? '<p class="card-desc">' + esc(item.description) + "</p>" : "") +
            '<div class="card-foot">' + tag + '<span class="watch">Start ' + ICON_ARROW + "</span></div>" +
          "</div>" +
          hit +
        "</article>"
      );
    }

    return (
      '<article class="card video-card' + (ranked ? " card-compact" : "") + '">' +
        thumb(item) +
        rank +
        '<div class="card-body">' +
          '<h3 class="card-title">' + esc(item.title) + "</h3>" +
          '<p class="card-desc">' + esc(item.description) + "</p>" +
          '<div class="card-foot">' + tag + '<span class="watch">Watch ' + ICON_ARROW + "</span></div>" +
        "</div>" +
        hit +
      "</article>"
    );
  }

  function popularMarkup() {
    var items = [];

    tabsData.forEach(function (tab) {
      if (tab.type === "video") items = items.concat(tab.items || []);
    });

    var picks = items.filter(function (item) { return item.popular; });

    if (picks.length < 3) {
      items.forEach(function (item) {
        if (picks.length < 3 && picks.indexOf(item) === -1) picks.push(item);
      });
    }

    picks = picks.slice(0, 3);
    if (!picks.length) return "";

    return (
      '<div class="home-popular" data-reveal>' +
        '<div class="home-section-head">' +
          "<div>" +
            '<p class="kicker">Start here</p>' +
            "<h2>A few videos to start with</h2>" +
            '<p class="home-section-sub">Three picks from the lessons and shorts library. Browse everything under Lessons or Shorts.</p>' +
          "</div>" +
          '<button class="btn btn-ghost btn-compact" type="button" data-goto="lessons">All lessons ' + ICON_ARROW + "</button>" +
        "</div>" +
        '<div class="featured-grid">' + picks.map(videoCard).join("") + "</div>" +
      "</div>"
    );
  }

  function sectionIndexMarkup() {
    var sections = tabsData.filter(function (tab) { return tab.type !== "home"; });
    if (!sections.length) return "";

    var rows = sections.map(function (section, index) {
      var items = section.items || [];
      var count = items.length ? plural(items.length, countWord(section)) : "Coming soon";
      return (
        '<button class="index-row" type="button" data-goto="' + esc(section.id) + '" data-section="' + esc(section.id) + '">' +
          '<span class="index-num mono" aria-hidden="true">' + pad2(index + 1) + "</span>" +
          '<span class="index-main">' +
            '<span class="index-title">' + esc(section.label) + "</span>" +
            '<span class="index-desc">' + esc(section.description || "") + "</span>" +
          "</span>" +
          '<span class="index-count mono">' + esc(count) + "</span>" +
          '<span class="index-arrow" aria-hidden="true">' + ICON_ARROW + "</span>" +
        "</button>"
      );
    }).join("");

    return (
      '<nav class="home-explore" data-reveal aria-label="Browse sections">' +
        '<div class="explore-head">' +
          "<div>" +
            '<p class="kicker">Browse</p>' +
            "<h2>Find what you need</h2>" +
          "</div>" +
          '<span class="explore-note mono">' + sections.length + " sections · no sign-up</span>" +
        "</div>" +
        '<div class="home-index">' + rows + "</div>" +
      "</nav>"
    );
  }

  function statButton(id) {
    var tab = tabById(id);
    if (!tab) return "";
    var count = (tab.items || []).length;
    return (
      '<button class="hero-stat" type="button" data-goto="' + esc(tab.id) + '" data-content-count="' + esc(tab.id) + '" data-count="' + count + '">' +
        '<strong class="mono">' + (count ? pad2(count) : "—") + "</strong>" +
        "<span>" + esc(tab.statLabel || tab.label.toLowerCase()) + "</span>" +
      "</button>"
    );
  }

  function homeMarkup(tab) {
    var paragraphs = tab.paragraphs || [];
    var stats = [statButton("lessons"), statButton("shorts"), statButton("study-guides")].join("");
    var heading = tab.heading || "Welcome to";
    var headingMark = tab.headingMark || ((tab.name || "Master Calculator") + ".");

    return (
      '<div class="home-hero">' +
        '<div class="home-copy">' +
          (tab.eyebrow ? '<p class="eyebrow"><span class="pulse" aria-hidden="true"></span>' + esc(tab.eyebrow) + "</p>" : "") +
          '<h1 class="home-title"><span class="title-line title-lead">' + esc(heading) + '</span><span class="title-line"><span class="title-mark">' + esc(headingMark) + "</span></span></h1>" +
          paragraphs.map(function (text) { return '<p class="home-lede">' + esc(text) + "</p>"; }).join("") +
          '<div class="hero-actions">' +
            '<a class="btn btn-primary" data-site-link="youtube" href="#" target="_blank" rel="noopener">Subscribe on YouTube ' + ICON_ARROW + "</a>" +
            '<button class="btn btn-ghost" type="button" data-goto="lessons">Watch a lesson</button>' +
          "</div>" +
          (stats ? '<div class="hero-stats" aria-label="Jump to a section">' + stats + "</div>" : "") +
        "</div>" +
        graphLabMarkup() +
      "</div>" +
      spotlightMarkup() +
      popularMarkup() +
      sectionIndexMarkup()
    );
  }

  /* ---------- sidebar units ---------- */

  function videoGroups(tab) {
    var groups = [];

    (tab.items || []).forEach(function (item) {
      var subject = item.subject || "General";
      var topic = item.topic || "General";
      var group = groups.filter(function (entry) { return entry.subject === subject; })[0];

      if (!group) {
        group = { subject: subject, topics: [] };
        groups.push(group);
      }

      var topicGroup = group.topics.filter(function (entry) { return entry.topic === topic; })[0];
      if (!topicGroup) {
        topicGroup = { topic: topic, items: [] };
        group.topics.push(topicGroup);
      }

      topicGroup.items.push(item);
    });

    return groups;
  }

  function guideItemsForSubject(items, subject) {
    return items.filter(function (item) {
      var found = guideSubjectFor(item.subject);
      return found ? found.id === subject.id : false;
    });
  }

  function guideUnits(tab) {
    var items = tab.items || [];

    return guideSubjectOrder.map(function (subject, index) {
      var subjectItems = guideItemsForSubject(items, subject);
      if (!subjectItems.length) return null;

      // Topics come from `topic`; sections inside a topic come from
      // `section`. Both are discovered from the guides themselves, so
      // adding a guide with a new name creates the folder automatically.
      // Guides without a `section` sit directly under their topic.
      var topics = [];
      var byTopic = {};

      subjectItems.forEach(function (item) {
        var topicName = item.topic || "General";
        var sectionName = String(item.section || item.subtopic || "").trim();

        if (!byTopic[topicName]) {
          byTopic[topicName] = { key: topicName, title: topicName, count: 0, sections: [], bySection: {} };
          topics.push(byTopic[topicName]);
        }

        var topic = byTopic[topicName];
        if (!topic.bySection[sectionName]) {
          topic.bySection[sectionName] = {
            key: sectionName || "general",
            title: sectionName,
            count: 0,
            items: []
          };
          topic.sections.push(topic.bySection[sectionName]);
        }

        var section = topic.bySection[sectionName];
        topic.count += 1;
        section.count += 1;
        section.items.push({ id: item.id, title: item.title, meta: shortRead(item.read) });
      });

      return {
        key: subject.id || String(index),
        title: subject.label,
        count: subjectItems.length,
        chapters: topics
      };
    }).filter(Boolean);
  }

  function videoUnits(tab) {
    return videoGroups(tab).map(function (group, index) {
      return {
        key: String(index),
        title: group.subject,
        count: group.topics.reduce(function (total, topic) { return total + topic.items.length; }, 0),
        chapters: group.topics.map(function (topic, topicIndex) {
          return {
            key: String(topicIndex),
            title: topic.topic,
            count: topic.items.length,
            items: topic.items.map(function (item) {
              return { id: item.id, title: item.title, meta: item.duration || "" };
            })
          };
        })
      };
    });
  }

  function librarySidebarMarkup(tab, mode, units) {
    if (!units.length) return "";

    var prefix = mode;
    var sidebarId = tab.id + "-sidebar";
    var allLabel = mode === "guide" ? "All guides" : "All " + countWord(tab) + "s";

    var unitMarkup = units.map(function (unit, index) {
      var unitId = tab.id + "-unit-" + unit.key;
      var open = index === 0;

      function lessonMarkup(item) {
        return (
          '<button class="guide-lesson" type="button" data-' + prefix + '-id="' + esc(item.id) + '" aria-current="false">' +
            '<span class="guide-lesson-title">' + esc(item.title) + "</span>" +
            '<span class="guide-lesson-read">' + esc(item.meta) + "</span>" +
          "</button>"
        );
      }

      var chapters = unit.chapters.map(function (chapter) {
        var listId = tab.id + "-chapter-" + unit.key + "-" + chapter.key;
        var sections = chapter.sections;
        var body;

        if (!sections) {
          // Video tabs have no section level: topic -> videos.
          body = (chapter.items || []).map(lessonMarkup).join("");
        } else if (sections.length === 1 && !sections[0].title) {
          // A topic with one unlabelled section (guides with no `section`)
          // renders as a flat list, exactly like before.
          body = sections[0].items.map(lessonMarkup).join("");
        } else {
          body = sections.map(function (section, sectionIndex) {
              if (!section.title) {
                return section.items.map(lessonMarkup).join("");
              }

              var sectionId = listId + "-s" + sectionIndex;

              return (
                '<div class="guide-section" data-' + prefix + '-section>' +
                  '<button class="guide-section-toggle" type="button" data-' + prefix + '-section-toggle aria-expanded="true" aria-controls="' + esc(sectionId) + '">' +
                    '<span class="guide-section-title">' + esc(section.title) + "</span>" +
                    '<span class="guide-section-count">' + section.count + "</span>" +
                    ICON_CHEVRON +
                  "</button>" +
                  '<div class="guide-section-list" id="' + esc(sectionId) + '" data-' + prefix + '-section-list>' +
                    section.items.map(lessonMarkup).join("") +
                  "</div>" +
                "</div>"
              );
            }).join("");
        }

        return (
          '<div class="guide-chapter" data-' + prefix + '-chapter>' +
            '<button class="guide-chapter-toggle" type="button" data-' + prefix + '-chapter-toggle aria-expanded="true" aria-controls="' + esc(listId) + '">' +
              '<span class="guide-chapter-title">' + esc(chapter.title) + "</span>" +
              '<span class="guide-chapter-count">' + chapter.count + "</span>" +
              ICON_CHEVRON +
            "</button>" +
            '<div class="guide-chapter-list" id="' + esc(listId) + '" data-' + prefix + '-chapter-list>' +
              body +
            "</div>" +
          "</div>"
        );
      }).join("");

      return (
        '<div class="guide-unit' + (open ? "" : " is-collapsed") + '" data-' + prefix + '-unit="' + esc(unit.key) + '">' +
          '<button class="guide-unit-toggle" type="button" data-' + prefix + '-unit-toggle aria-expanded="' + (open ? "true" : "false") + '" aria-controls="' + esc(unitId) + '">' +
            '<span class="guide-unit-index mono">' + pad2(index + 1) + "</span>" +
            '<span class="guide-unit-title">' + esc(unit.title) + "</span>" +
            '<span class="guide-unit-count">' + unit.count + "</span>" +
            '<span class="guide-unit-chev" aria-hidden="true">' + ICON_CHEVRON + "</span>" +
          "</button>" +
          '<div class="guide-unit-panel" id="' + esc(unitId) + '" data-' + prefix + '-unit-panel' + (open ? "" : " hidden") + ">" +
            chapters +
          "</div>" +
        "</div>"
      );
    }).join("");

    return (
      '<aside class="guide-sidebar" id="' + esc(sidebarId) + '" data-' + prefix + '-sidebar aria-label="Contents">' +
        '<div class="guide-sidebar-head">' +
          "<div>" +
            '<p class="kicker">Library</p>' +
            "<h3>Contents</h3>" +
          "</div>" +
          '<div class="guide-sidebar-actions">' +
            '<button class="sidebar-collapse" type="button" data-' + prefix + '-sidebar-collapse aria-label="Collapse contents" title="Collapse contents">' +
              ICON_CHEVRON +
            "</button>" +
            '<button class="sidebar-close" type="button" data-' + prefix + '-sidebar-close aria-label="Close contents" title="Close contents">' +
              ICON_CLOSE +
            "</button>" +
          "</div>" +
        "</div>" +
        '<nav class="guide-nav" data-' + prefix + '-nav aria-label="' + esc(tab.label) + '">' +
          '<button class="guide-nav-all" type="button" data-' + prefix + '-all aria-pressed="true">' +
            "<span>" + esc(allLabel) + "</span>" +
            '<span class="mono">' + (tab.items || []).length + "</span>" +
          "</button>" +
          unitMarkup +
        "</nav>" +
      "</aside>"
    );
  }

  /* ---------- toolbar + search ---------- */

  function tagValues(tab) {
    var values = [];

    (tab.items || []).forEach(function (item) {
      [item.topic].concat(item.tags || [], item.topics || [], item.keywords || []).forEach(function (value) {
        if (value && values.indexOf(value) === -1) values.push(value);
      });
    });

    return values;
  }

  function searchFieldMarkup(tab) {
    var inputId = tab.id + "-search";
    var listId = tab.id + "-tags";
    var word = countWord(tab) + "s";
    var label = "Search " + word;
    var tags = tagValues(tab);

    return (
      '<div class="search" data-search>' +
        '<button class="search-toggle" type="button" data-search-toggle aria-expanded="false" aria-controls="' + esc(inputId) + '" aria-label="' + esc(label) + '" aria-keyshortcuts="/" title="' + esc(label) + ' (press /)">' +
          ICON_SEARCH +
        "</button>" +
        '<div class="search-box">' +
          '<label class="sr-only" for="' + esc(inputId) + '">' + esc(label) + "</label>" +
          '<input class="search-input" id="' + esc(inputId) + '" type="search" list="' + esc(listId) + '" placeholder="' + esc(label) + "&hellip;" + '" autocomplete="off" spellcheck="false" data-search-input />' +
          '<button class="search-clear" type="button" data-search-clear aria-label="Clear search" hidden>' + ICON_CLOSE + "</button>" +
        "</div>" +
        '<span class="search-hint mono" data-search-hint hidden></span>' +
        (tags.length
          ? '<datalist id="' + esc(listId) + '">' +
              tags.map(function (tag) { return '<option value="' + esc(tag) + '"></option>'; }).join("") +
            "</datalist>"
          : "") +
      "</div>"
    );
  }

  function libraryToolbarMarkup(tab, mode) {
    var prefix = mode;
    var sidebarId = tab.id + "-sidebar";
    var label = mode === "guide" ? "All guides" : "All " + countWord(tab) + "s";

    return (
      '<div class="guide-toolbar' + (mode === "video" ? " video-toolbar" : "") + '">' +
        '<button class="filters-toggle" type="button" data-' + prefix + '-filters-toggle aria-expanded="true" aria-controls="' + esc(sidebarId) + '" aria-label="Toggle contents" title="Toggle contents">' +
          ICON_FILTER +
          '<span class="filters-toggle-text">Contents</span>' +
          '<span class="filters-toggle-value" data-' + prefix + '-filters-label>' + esc(label) + "</span>" +
        "</button>" +
        '<div class="panel-tools guide-tools">' + searchFieldMarkup(tab) + "</div>" +
      "</div>"
    );
  }

  /* ---------- readers ---------- */

  function guideTopicsMarkup(item) {
    var topics = (item.tags || []).filter(Boolean);
    if (!topics.length) return "";

    return (
      '<section class="guide-topics" aria-label="Topics in this guide">' +
        '<div class="guide-topics-head">' +
          '<p class="kicker">Inside this guide</p>' +
          '<span class="mono">' + plural(topics.length, "topic") + "</span>" +
        "</div>" +
        '<ul class="guide-topics-list">' +
          topics.map(function (topic, index) {
            // Cycle tones by position so a guide's chips read as an ordered
            // set instead of three near-identical colours in a row.
            return '<li class="tag-tone-' + ((index % 5) + 1) + '"><span class="guide-topics-index mono">' + pad2(index + 1) + "</span>" + esc(topic) + "</li>";
          }).join("") +
        "</ul>" +
      "</section>"
    );
  }

  function guideDocEmptyMarkup() {
    return (
      '<section class="doc-preview doc-empty" data-doc-preview>' +
        '<div class="doc-preview-head">' +
          '<span class="doc-preview-badge">Google Doc</span>' +
          '<div class="doc-preview-copy">' +
            "<strong>Document preview</strong>" +
            "<span>Full guide coming soon</span>" +
          "</div>" +
        "</div>" +
        '<div class="doc-empty-panel">' +
          '<span class="doc-empty-icon" aria-hidden="true">' + ICON_DOC + "</span>" +
          '<div class="doc-empty-copy">' +
            '<p class="kicker">In progress</p>' +
            "<h3>The full notes are on the way.</h3>" +
            "<p>The complete guide will appear here as an embedded Google Doc, ready to read without leaving the page.</p>" +
          "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function readerMarkup(item, next) {
    var kicker = [guideSubjectLabel(item.subject), item.topic, item.section].filter(Boolean).join(" · ") || "Study Guide";
    var media = MEDIA_LABELS[item.mediaType] || "Study Guide";
    var doc = docPreviewMarkup(item);
    var body = doc || guideDocEmptyMarkup();
    var footer = next || doc
      ? '<footer class="reader-foot">' +
          (next
            ? '<div class="reader-next">' +
                '<span class="reader-next-label">Read next</span>' +
                '<button class="reader-next-link" type="button" data-guide-id="' + esc(next.id) + '">' +
                  esc(next.title) + " " + ICON_ARROW +
                "</button>" +
              "</div>"
            : '<div class="reader-next"></div>') +
          (doc ? '<span class="reader-note">Document guide</span>' : "") +
        "</footer>"
      : "";

    return (
      '<header class="reader-head">' +
        '<p class="reader-kicker">' + esc(kicker) + "</p>" +
        '<h2 class="reader-title" id="reader-title">' + esc(item.title) + "</h2>" +
        '<p class="reader-lede">' + esc(item.description) + "</p>" +
        '<div class="reader-meta">' +
          "<span>" + esc(item.read || media) + "</span>" +
          '<span aria-hidden="true">·</span>' +
          "<span>" + esc(media) + "</span>" +
        "</div>" +
      "</header>" +
      '<div class="reader-body guide-body">' + guideTopicsMarkup(item) + body + "</div>" +
      footer
    );
  }

  function practiceMarkup(item) {
    var questions = (item.questions || []).filter(function (q) {
      return q && q.question && Array.isArray(q.options) && q.options.length > 1;
    });
    if (!questions.length) return "";

    return (
      '<section class="practice" data-practice aria-label="Practice questions">' +
        '<div class="practice-head">' +
          '<p class="kicker">Practice</p>' +
          "<h3>Check what stuck</h3>" +
          '<p class="practice-sub">Pick one answer per question. Nothing is saved — no login needed.</p>' +
        "</div>" +
        questions.map(function (q, qi) {
          var correct = Number(q.correctIndex);
          if (!isFinite(correct) || correct < 0 || correct >= q.options.length) correct = 0;
          var name = "practice-" + item.id + "-" + qi;

          return (
            '<fieldset class="practice-q" data-question data-correct="' + correct + '">' +
              '<legend class="practice-prompt"><span class="practice-num mono" aria-hidden="true">' + (qi + 1) + "</span> " + esc(q.question) + "</legend>" +
              '<div class="practice-options">' +
                q.options.map(function (option, oi) {
                  return (
                    '<label class="practice-option" data-option="' + oi + '">' +
                      '<input type="radio" name="' + esc(name) + '" value="' + oi + '" />' +
                      "<span>" + esc(option) + "</span>" +
                    "</label>"
                  );
                }).join("") +
              "</div>" +
              '<p class="practice-feedback" data-feedback aria-live="polite" hidden></p>' +
            "</fieldset>"
          );
        }).join("") +
        '<p class="practice-score mono" data-score aria-live="polite" hidden></p>' +
      "</section>"
    );
  }

  function answerPractice(input) {
    var question = input.closest("[data-question]");
    var scope = input.closest("[data-practice]");
    if (!question || !scope) return;

    var correct = Number(question.getAttribute("data-correct"));
    var picked = Number(input.value);
    var options = question.querySelectorAll("[data-option]");

    options.forEach(function (option, index) {
      option.classList.toggle("is-correct", index === correct);
      option.classList.toggle("is-wrong", index === picked && picked !== correct);
    });

    var feedback = question.querySelector("[data-feedback]");
    if (feedback) {
      var answer = options[correct] ? options[correct].textContent.trim() : "";
      feedback.hidden = false;
      feedback.classList.toggle("is-correct", picked === correct);
      feedback.classList.toggle("is-wrong", picked !== correct);
      feedback.textContent = picked === correct
        ? "Correct."
        : "Not quite. The correct answer is “" + answer + "”.";
    }

    var all = scope.querySelectorAll("[data-question]");
    var right = 0;
    all.forEach(function (q) {
      var checked = q.querySelector("input:checked");
      if (checked && Number(checked.value) === Number(q.getAttribute("data-correct"))) right += 1;
    });

    var score = scope.querySelector("[data-score]");
    if (score) {
      score.hidden = false;
      score.textContent = right + " of " + all.length + " correct";
    }
  }

  function videoPoster(id, isShort) {
    return "https://i.ytimg.com/vi/" + id + "/" + (isShort ? "oar2" : "maxresdefault") + ".jpg";
  }

  function videoReaderMarkup(item, next) {
    var id = youtubeId(item.link);
    var href = item.link || site.youtube || "#";
    var isShort = item.kind === "short";
    var type = isShort ? "Short" : "Lesson";
    var frameClass = "watch-frame" + (isShort ? " is-portrait" : "");
    var tags = (item.tags || []).slice(0, 4);
    var playLabel = isShort ? "Play short" : "Play lesson";

    var media = id
      ? '<div class="' + frameClass + ' is-preview" data-watch-frame data-watch-title="' + esc(item.title) + '">' +
          '<button class="watch-preview" type="button" data-play-video="' + esc(id) + '" aria-label="' + esc(playLabel + ": " + item.title) + '">' +
            '<img class="watch-still" src="' + esc(videoPoster(id, isShort)) + '" alt="" loading="lazy" decoding="async" onerror="if(!this.dataset.f){this.dataset.f=\'1\';this.src=\'https://i.ytimg.com/vi/' + esc(id) + '/hqdefault.jpg\';}else{this.hidden=true;}" />' +
            '<span class="watch-scrim" aria-hidden="true"></span>' +
            '<span class="watch-play" aria-hidden="true">' + ICON_PLAY + "</span>" +
            '<span class="watch-preview-foot" aria-hidden="true">' +
              '<span class="watch-preview-label">' + esc(playLabel) + "</span>" +
              '<span class="watch-preview-time mono">' + esc(item.duration || "") + "</span>" +
            "</span>" +
          "</button>" +
        "</div>"
      : '<div class="' + frameClass + ' is-empty tone-' + (item.tone || 1) + '">' +
          '<div class="watch-placeholder">' +
            '<span class="watch-glyph" aria-hidden="true">' + esc(item.glyph || "∑") + "</span>" +
            "<p>This one is not embedded on the site yet.</p>" +
            '<a class="btn btn-ghost btn-compact" href="' + esc(href) + '" target="_blank" rel="noopener">Watch on YouTube ' + ICON_ARROW + "</a>" +
          "</div>" +
        "</div>";

    return (
      '<header class="reader-head">' +
        '<p class="reader-kicker">' + esc((item.subject || "Video") + " • " + (item.topic || type)) + "</p>" +
        '<h2 class="reader-title">' + esc(item.title) + "</h2>" +
        '<p class="reader-lede">' + esc(item.description || "") + "</p>" +
        '<div class="reader-meta">' +
          '<span class="watch-pill">' + esc(watchLabel(item.duration)) + "</span>" +
          '<span aria-hidden="true">·</span>' +
          "<span>" + esc(type) + "</span>" +
        "</div>" +
        (tags.length
          ? '<div class="reader-tags">' +
              tags.map(function (tag) { return '<span class="tag ' + toneFor(tag) + '">' + esc(tag) + "</span>"; }).join("") +
            "</div>"
          : "") +
      "</header>" +
      '<div class="reader-body watch-body">' +
        media +
        practiceMarkup(item) +
      "</div>" +
      '<footer class="reader-foot">' +
        (next
          ? '<div class="reader-next">' +
              '<span class="reader-next-label">Watch next</span>' +
              '<button class="reader-next-link" type="button" data-video-id="' + esc(next.id) + '">' +
                esc(next.title) + " " + ICON_ARROW +
              "</button>" +
            "</div>"
          : '<div class="reader-next"></div>') +
        '<a class="btn btn-primary" href="' + esc(href) + '" target="_blank" rel="noopener">Watch on YouTube ' + ICON_ARROW + "</a>" +
      "</footer>"
    );
  }

  /* ---------- panels ---------- */

  function libraryLayoutMarkup(tab, mode) {
    var prefix = mode;
    var units = mode === "guide" ? guideUnits(tab) : videoUnits(tab);

    return (
      libraryToolbarMarkup(tab, mode) +
      '<div class="guide-layout' + (mode === "video" ? " video-layout" : "") + '" data-' + prefix + '-layout>' +
        '<button class="guide-overlay" type="button" data-' + prefix + '-overlay tabindex="-1" aria-hidden="true" aria-label="Close contents"></button>' +
        librarySidebarMarkup(tab, mode, units) +
        '<div class="guide-main">' +
          '<article class="reader' + (mode === "video" ? " video-reader" : "") + '" data-' + prefix + '-reader data-reveal aria-live="polite"></article>' +
          '<p class="sr-only" role="status" data-status></p>' +
        "</div>" +
      "</div>"
    );
  }

  function panelMarkup(tab) {
    if (tab.type === "home") return homeMarkup(tab);

    var items = tab.items || [];
    var word = countWord(tab);
    var head =
      '<div class="panel-head" data-reveal>' +
        '<div class="panel-title">' +
          '<p class="kicker">' + kickerMarkup(tab.kicker) + "</p>" +
          "<h2>" + esc(tab.heading) + "</h2>" +
          '<p class="panel-desc">' + esc(tab.description) + "</p>" +
          (tab.notice ? '<p class="panel-notice" role="status">' + esc(tab.notice) + "</p>" : "") +
        "</div>" +
        '<span class="count-pill">' + plural(items.length, word) + "</span>" +
      "</div>";

    if (tab.type === "guide") return head + libraryLayoutMarkup(tab, "guide");
    if (tab.type === "video") return head + libraryLayoutMarkup(tab, "video");
    return head;
  }

  /* ---------- filtering + searching a library ---------- */

  function searchText(item) {
    var parts = [item.title, item.description, item.topic, item.section, item.subject, item.kind, item.duration, item.glyph];
    var subject = guideSubjectLabel(item.subject);

    if (subject) parts.push(subject);
    if (item.tags) parts = parts.concat(item.tags);
    if (item.topics) parts = parts.concat(item.topics);
    if (item.keywords) parts = parts.concat(item.keywords);

    return parts.join(" ").toLowerCase();
  }

  function mountLibrary(panel, tab, mode) {
    var items = tab.items || [];
    var prefix = mode;
    var layout = panel.querySelector("[data-" + prefix + "-layout]");
    var sidebar = panel.querySelector("[data-" + prefix + "-sidebar]");
    var reader = panel.querySelector("[data-" + prefix + "-reader]");
    var overlay = panel.querySelector("[data-" + prefix + "-overlay]");
    var filtersToggle = panel.querySelector("[data-" + prefix + "-filters-toggle]");
    var filtersLabel = panel.querySelector("[data-" + prefix + "-filters-label]");
    var sidebarCollapse = panel.querySelector("[data-" + prefix + "-sidebar-collapse]");
    var sidebarClose = panel.querySelector("[data-" + prefix + "-sidebar-close]");
    var status = panel.querySelector("[data-status]");
    var search = panel.querySelector("[data-search]");
    var toggle = panel.querySelector("[data-search-toggle]");
    var input = panel.querySelector("[data-search-input]");
    var clearBtn = panel.querySelector("[data-search-clear]");
    var hint = panel.querySelector("[data-search-hint]");
    var mobileQuery = window.matchMedia("(max-width: 980px)");

    if (!layout || !sidebar || !reader) return;

    var byId = {};
    items.forEach(function (item) { byId[item.id] = item; });

    var storageKey = mode === "guide" ? "mc-guide-selected" : "mc-video-selected-" + tab.id;
    var collapseKey = mode === "guide" ? "mc-guide-filters" : "mc-video-filters-" + tab.id;
    var defaultLabel = mode === "guide" ? "All guides" : "All " + countWord(tab) + "s";
    var query = "";
    var selectedId = items[0] ? items[0].id : "";

    try {
      var saved = localStorage.getItem(storageKey);
      if (saved && byId[saved]) selectedId = saved;
    } catch (e) {}

    function isMobile() { return mobileQuery.matches; }

    function nextFor(item) {
      var index = item ? items.indexOf(item) : -1;
      return index > -1 ? items[index + 1] || null : null;
    }

    function openUnit(unit) {
      if (!unit) return;
      unit.classList.remove("is-collapsed");
      var button = unit.querySelector("[data-" + prefix + "-unit-toggle]");
      var body = unit.querySelector("[data-" + prefix + "-unit-panel]");
      if (button) button.setAttribute("aria-expanded", "true");
      if (body) body.hidden = false;
    }

    function openChapter(chapter) {
      if (!chapter) return;
      chapter.classList.remove("is-collapsed");
      var button = chapter.querySelector(":scope > [data-" + prefix + "-chapter-toggle]");
      var body = chapter.querySelector(":scope > [data-" + prefix + "-chapter-list]");
      if (button) button.setAttribute("aria-expanded", "true");
      if (body) body.hidden = false;
    }

    function openSection(section) {
      if (!section) return;
      section.classList.remove("is-collapsed");
      var button = section.querySelector("[data-" + prefix + "-section-toggle]");
      var body = section.querySelector("[data-" + prefix + "-section-list]");
      if (button) button.setAttribute("aria-expanded", "true");
      if (body) body.hidden = false;
    }

    function ensureVisible(id) {
      var lesson = sidebar.querySelector('[data-' + prefix + '-id="' + id + '"]');
      if (!lesson) return;
      openSection(lesson.closest("[data-" + prefix + "-section]"));
      openChapter(lesson.closest("[data-" + prefix + "-chapter]"));
      openUnit(lesson.closest("[data-" + prefix + "-unit]"));
    }

    function syncFilterLabel() {
      if (!filtersLabel) return;
      var item = byId[selectedId];
      filtersLabel.textContent = item ? item.title : defaultLabel;
      var all = sidebar.querySelector("[data-" + prefix + "-all]");
      if (all) all.setAttribute("aria-pressed", query.trim() ? "false" : "true");
    }

    function show(id, options) {
      var opts = options || {};
      var item = byId[id];
      if (!item) return;

      selectedId = id;
      reader.innerHTML = mode === "guide"
        ? readerMarkup(item, nextFor(item))
        : videoReaderMarkup(item, nextFor(item));
      wireDocPreview(reader);

      sidebar.querySelectorAll("[data-" + prefix + "-id]").forEach(function (button) {
        button.setAttribute("aria-current", button.getAttribute("data-" + prefix + "-id") === id ? "true" : "false");
      });

      ensureVisible(id);
      syncFilterLabel();

      if (status) status.textContent = (mode === "guide" ? "Reading " : "Now playing ") + item.title + ".";
      try { localStorage.setItem(storageKey, id); } catch (e) {}

      if (opts.focusReader) {
        reader.setAttribute("tabindex", "-1");
        reader.focus({ preventScroll: true });
      }
    }

    function applyFilter() {
      var q = query.trim().toLowerCase();
      var matches = 0;

      sidebar.querySelectorAll("[data-" + prefix + "-unit]").forEach(function (unit) {
        var unitVisible = false;

        unit.querySelectorAll("[data-" + prefix + "-chapter]").forEach(function (chapter) {
          var chapterVisible = false;

          chapter.querySelectorAll("[data-" + prefix + "-id]").forEach(function (button) {
            var item = byId[button.getAttribute("data-" + prefix + "-id")];
            var match = !!item && (!q || searchText(item).indexOf(q) > -1);
            button.hidden = !match;
            if (match) {
              chapterVisible = true;
              matches += 1;
            }
          });

          chapter.querySelectorAll("[data-" + prefix + "-section]").forEach(function (section) {
            var sectionVisible = false;

            section.querySelectorAll("[data-" + prefix + "-id]").forEach(function (button) {
              if (!button.hidden) sectionVisible = true;
            });

            section.hidden = !sectionVisible;
            if (q && sectionVisible) openSection(section);
          });

          chapter.hidden = !chapterVisible;
          if (q && chapterVisible) openChapter(chapter);
          if (chapterVisible) unitVisible = true;
        });

        unit.hidden = !unitVisible;
        if (q && unitVisible) openUnit(unit);
      });

      if (hint) {
        hint.hidden = !q;
        hint.textContent = matches + (matches === 1 ? " match" : " matches");
      }

      if (clearBtn) clearBtn.hidden = !(input && input.value);
      syncFilterLabel();
    }

    function resetFilter() {
      query = "";
      if (input) input.value = "";
      applyFilter();
    }

    function setCollapsed(collapsed) {
      layout.classList.toggle("is-sidebar-collapsed", collapsed);
      if (filtersToggle) filtersToggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
      if (sidebarCollapse) {
        sidebarCollapse.setAttribute("aria-label", collapsed ? "Expand contents" : "Collapse contents");
        sidebarCollapse.setAttribute("title", collapsed ? "Expand contents" : "Collapse contents");
      }
      try {
        localStorage.setItem(collapseKey, collapsed ? "collapsed" : "open");
      } catch (e) {}
    }

    function openDrawer() {
      layout.classList.add("is-drawer-open");
      document.body.classList.add("has-guide-drawer");
      if (overlay) overlay.setAttribute("aria-hidden", "false");
      if (filtersToggle) filtersToggle.setAttribute("aria-expanded", "true");
      if (sidebarClose) sidebarClose.focus();
    }

    function closeDrawer(moveFocus) {
      layout.classList.remove("is-drawer-open");
      document.body.classList.remove("has-guide-drawer");
      if (overlay) overlay.setAttribute("aria-hidden", "true");
      if (filtersToggle) filtersToggle.setAttribute("aria-expanded", "false");
      if (moveFocus && filtersToggle) filtersToggle.focus();
    }

    function openSearch() {
      if (!search) return;
      search.classList.add("is-open");
      if (toggle) toggle.setAttribute("aria-expanded", "true");
      if (input) input.focus();
    }

    function closeSearch() {
      if (!search) return;
      search.classList.remove("is-open");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    }

    sidebar.addEventListener("click", function (event) {
      var unitToggle = event.target.closest("[data-" + prefix + "-unit-toggle]");
      if (unitToggle) {
        var unit = unitToggle.closest("[data-" + prefix + "-unit]");
        var unitBody = unit ? unit.querySelector("[data-" + prefix + "-unit-panel]") : null;
        var unitOpen = unitToggle.getAttribute("aria-expanded") !== "false";
        unitToggle.setAttribute("aria-expanded", unitOpen ? "false" : "true");
        if (unit) unit.classList.toggle("is-collapsed", unitOpen);
        if (unitBody) unitBody.hidden = unitOpen;
        return;
      }

      var sectionToggle = event.target.closest("[data-" + prefix + "-section-toggle]");
      if (sectionToggle) {
        var section = sectionToggle.closest("[data-" + prefix + "-section]");
        var sectionBody = section ? section.querySelector("[data-" + prefix + "-section-list]") : null;
        var sectionOpen = sectionToggle.getAttribute("aria-expanded") !== "false";
        sectionToggle.setAttribute("aria-expanded", sectionOpen ? "false" : "true");
        if (section) section.classList.toggle("is-collapsed", sectionOpen);
        if (sectionBody) sectionBody.hidden = sectionOpen;
        return;
      }

      var chapterToggle = event.target.closest("[data-" + prefix + "-chapter-toggle]");
      if (chapterToggle) {
        var chapter = chapterToggle.closest("[data-" + prefix + "-chapter]");
        var chapterBody = chapter ? chapter.querySelector("[data-" + prefix + "-chapter-list]") : null;
        var chapterOpen = chapterToggle.getAttribute("aria-expanded") !== "false";
        chapterToggle.setAttribute("aria-expanded", chapterOpen ? "false" : "true");
        if (chapter) chapter.classList.toggle("is-collapsed", chapterOpen);
        if (chapterBody) chapterBody.hidden = chapterOpen;
        return;
      }

      var lesson = event.target.closest("[data-" + prefix + "-id]");
      if (lesson) {
        show(lesson.getAttribute("data-" + prefix + "-id"));
        if (isMobile()) closeDrawer(false);
        return;
      }

      if (event.target.closest("[data-" + prefix + "-all]")) {
        resetFilter();
        if (items[0]) show(items[0].id);
        if (isMobile()) closeDrawer(false);
      }
    });

    reader.addEventListener("click", function (event) {
      if (mode === "video") {
        var play = event.target.closest("[data-play-video]");
        if (play) {
          var frame = play.closest("[data-watch-frame]");
          var videoId = play.getAttribute("data-play-video");
          if (!frame || !videoId) return;
          frame.classList.add("is-playing");
          frame.innerHTML =
            '<iframe src="https://www.youtube-nocookie.com/embed/' + esc(videoId) + '?rel=0&autoplay=1&playsinline=1&theme=dark&color=white" title="' +
            esc(frame.getAttribute("data-watch-title") || "Video") +
            '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>';
          return;
        }
      }

      var next = event.target.closest("[data-" + prefix + "-id]");
      if (!next) return;
      show(next.getAttribute("data-" + prefix + "-id"), { focusReader: true });
    });

    reader.addEventListener("change", function (event) {
      var inputEl = event.target;
      if (inputEl.matches('input[type="radio"][name^="practice-"]')) answerPractice(inputEl);
    });

    if (toggle) {
      toggle.addEventListener("click", function () {
        if (search && search.classList.contains("is-open")) {
          closeSearch();
          if (input && input.value) resetFilter();
        } else {
          openSearch();
        }
      });
    }

    if (input) {
      input.addEventListener("input", function () {
        query = input.value;
        applyFilter();
      });

      input.addEventListener("keydown", function (event) {
        if (event.key !== "Escape") return;
        event.preventDefault();
        if (input.value) {
          resetFilter();
        } else {
          closeSearch();
          if (toggle) toggle.focus();
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        resetFilter();
        if (input) input.focus();
      });
    }

    if (filtersToggle) {
      filtersToggle.addEventListener("click", function () {
        if (isMobile()) {
          if (layout.classList.contains("is-drawer-open")) {
            closeDrawer(true);
          } else {
            openDrawer();
          }
        } else {
          setCollapsed(!layout.classList.contains("is-sidebar-collapsed"));
        }
      });
    }

    if (sidebarCollapse) {
      sidebarCollapse.addEventListener("click", function () {
        setCollapsed(true);
        if (filtersToggle) filtersToggle.focus();
      });
    }

    if (sidebarClose) {
      sidebarClose.addEventListener("click", function () {
        if (isMobile()) {
          closeDrawer(true);
        } else {
          setCollapsed(true);
          if (filtersToggle) filtersToggle.focus();
        }
      });
    }

    if (overlay) {
      overlay.addEventListener("click", function () { closeDrawer(true); });
    }

    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      if (layout.classList.contains("is-drawer-open")) {
        event.preventDefault();
        closeDrawer(true);
      }
    });

    var onBreakpointChange = function () {
      closeDrawer(false);
      if (!isMobile() && filtersToggle) {
        filtersToggle.setAttribute("aria-expanded", layout.classList.contains("is-sidebar-collapsed") ? "false" : "true");
      }
    };

    if (mobileQuery.addEventListener) {
      mobileQuery.addEventListener("change", onBreakpointChange);
    } else if (mobileQuery.addListener) {
      mobileQuery.addListener(onBreakpointChange);
    }

    if (isMobile()) {
      if (filtersToggle) filtersToggle.setAttribute("aria-expanded", "false");
    } else {
      try {
        if (localStorage.getItem(collapseKey) === "collapsed") setCollapsed(true);
      } catch (e) {}
    }

    applyFilter();
    show(selectedId);

    if (mode === "video") videoSelectors[tab.id] = show;
    if (mode === "guide") guideSelectors[tab.id] = show;
  }

  /* ---------- build ---------- */

  function mountPanel(tab) {
    var panel = document.getElementById("panel-" + tab.id);
    if (!panel) return;

    if (tab.type === "guide") mountLibrary(panel, tab, "guide");
    if (tab.type === "video") mountLibrary(panel, tab, "video");
  }

  function buildSite() {
    if (!tabsBar || !panelsHost) return;

    tabsData.forEach(function (tab, index) {
      var items = tab.items || [];
      var button = document.createElement("button");
      button.className = "tab";
      button.type = "button";
      button.id = "tab-" + tab.id;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", "panel-" + tab.id);
      button.setAttribute("aria-selected", index === 0 ? "true" : "false");
      button.tabIndex = index === 0 ? 0 : -1;
      button.dataset.tab = tab.id;
      button.textContent = tab.label;
      tabsBar.appendChild(button);

      var panel = document.createElement("section");
      panel.className = "panel" + (index === 0 ? " is-active" : "") + (tab.type === "home" ? " panel-home" : "");
      panel.id = "panel-" + tab.id;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", "tab-" + tab.id);
      panel.tabIndex = 0;
      panel.hidden = index !== 0;
      panel.innerHTML = panelMarkup(tab);
      panelsHost.appendChild(panel);

      if (tab.type === "home") wireHome(panel);

      if (footerSections) {
        var link = document.createElement("button");
        link.type = "button";
        link.dataset.goto = tab.id;
        link.textContent = tab.footerLabel || tab.label;
        footerSections.appendChild(link);
      }

      items.forEach(function (item) {
        itemIndex[item.id] = { tab: tab, item: item };
      });
    });

    tabButtons = Array.prototype.slice.call(document.querySelectorAll(".tab"));
    panels = Array.prototype.slice.call(document.querySelectorAll(".panel"));

    tabsData.forEach(mountPanel);
  }

  /* ---------- reveals ---------- */

  var revealCheck = null;

  function setupReveals() {
    var targets = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
    if (!targets.length) return;

    if (prefersReduced) {
      targets.forEach(function (el) { el.classList.add("is-revealed"); });
      return;
    }

    targets.forEach(function (el) { el.classList.add("reveal"); });

    var pending = targets.slice();
    var observer = null;

    function reveal(el) {
      el.classList.add("is-revealed");
      var index = pending.indexOf(el);
      if (index > -1) pending.splice(index, 1);
      if (observer) observer.unobserve(el);
    }

    revealCheck = function () {
      var limit = window.innerHeight * 0.94;
      for (var i = pending.length - 1; i >= 0; i -= 1) {
        var el = pending[i];
        var rect = el.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < limit) reveal(el);
      }
      if (!pending.length) {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      }
    };

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        revealCheck();
      });
    }

    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) reveal(entry.target);
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
      pending.forEach(function (el) { observer.observe(el); });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    revealCheck();
  }

  /* ---------- tabs ---------- */

  function activate(id, options) {
    var opts = options || {};
    if (id === "videos") id = "lessons";
    var button = tabButtons.filter(function (b) { return b.dataset.tab === id; })[0] || tabButtons[0];
    if (!button) return;
    var name = button.dataset.tab;

    tabButtons.forEach(function (b) {
      var on = b === button;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });

    panels.forEach(function (panel) {
      var on = panel.id === "panel-" + name;
      panel.hidden = !on;
      panel.classList.toggle("is-active", on);
    });

    if (opts.push && location.hash !== "#" + name) {
      try { history.pushState({ tab: name }, "", "#" + name); } catch (e) {}
    }

    if (opts.focus) button.focus();
    if (revealCheck) revealCheck();

    if (opts.scroll) {
      var panel = document.getElementById("panel-" + name);
      var headerH = header ? header.offsetHeight : 68;
      if (panel && panel.getBoundingClientRect().top < headerH) {
        panel.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
      }
    }
  }

  function selectVideo(tabId, itemId) {
    activate(tabId, { push: true, scroll: true });
    var select = videoSelectors[tabId];
    if (select) select(itemId, {});
  }

  if (tabsBar) {
    tabsBar.addEventListener("click", function (event) {
      var button = event.target.closest(".tab");
      if (!button || !tabsBar.contains(button)) return;
      activate(button.dataset.tab, { push: true, scroll: true });
    });

    tabsBar.addEventListener("keydown", function (event) {
      var index = tabButtons.indexOf(document.activeElement);
      if (index < 0) return;
      var next = -1;

      if (event.key === "ArrowRight") next = (index + 1) % tabButtons.length;
      else if (event.key === "ArrowLeft") next = (index - 1 + tabButtons.length) % tabButtons.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabButtons.length - 1;

      if (next > -1) {
        event.preventDefault();
        activate(tabButtons[next].dataset.tab, { push: true, focus: true, scroll: true });
      }
    });
  }

  window.addEventListener("popstate", function () {
    // In-page anchors such as #main only scroll; they must not reset the tab.
    var id = (location.hash || "").slice(1);
    if (id === "videos") id = "lessons";
    var known = tabButtons.some(function (b) { return b.dataset.tab === id; });
    if (known) activate(id, {});
  });

  document.addEventListener("click", function (event) {
    var goto = event.target.closest("[data-goto]");
    if (goto) {
      event.preventDefault();
      activate(goto.getAttribute("data-goto"), { push: true, scroll: true });
      return;
    }

    var guideJump = event.target.closest("[data-guide-jump]");
    if (guideJump) {
      var guideId = guideJump.getAttribute("data-guide-jump");
      var guideEntry = itemIndex[guideId];
      var guideTabId = guideEntry ? guideEntry.tab.id : guideJump.getAttribute("data-guide-tab");
      if (guideTabId) {
        event.preventDefault();
        activate(guideTabId, { push: true, scroll: true });
        if (guideSelectors[guideTabId]) guideSelectors[guideTabId](guideId);
      }
      return;
    }

    var hit = event.target.closest("[data-item-id]");
    if (!hit) return;

    var entry = itemIndex[hit.getAttribute("data-item-id")];
    if (!entry || entry.tab.type !== "video") return;

    event.preventDefault();
    selectVideo(entry.tab.id, entry.item.id);
  });

  /* ---------- opening animation ---------- */

  function setupIntro() {
    if (!intro || !root.classList.contains("intro-pending")) return;

    var tagline = intro.querySelector(".intro-tagline");
    var skip = intro.querySelector(".intro-skip");
    if (tagline && introCopy.tagline) tagline.textContent = introCopy.tagline;
    if (skip && introCopy.skip) skip.textContent = introCopy.skip;

    var regions = [
      header,
      document.getElementById("main"),
      document.querySelector(".site-footer"),
      document.querySelector(".skip-link")
    ].filter(Boolean);
    regions.forEach(function (el) { el.setAttribute("inert", ""); });

    var done = false;
    var finishTimer = window.setTimeout(finishIntro, 2500);

    function finishIntro() {
      if (done) return;
      done = true;
      window.clearTimeout(finishTimer);
      root.classList.add("intro-leaving");
      regions.forEach(function (el) { el.removeAttribute("inert"); });
      document.removeEventListener("keydown", onKey);
      intro.removeEventListener("click", onBackdrop);

      window.setTimeout(function () {
        root.classList.remove("intro-pending", "intro-leaving");
        intro.setAttribute("aria-hidden", "true");
      }, 620);

      // The dialog is closing; land keyboard users in the active tab.
      var active = tabButtons.filter(function (b) {
        return b.getAttribute("aria-selected") === "true";
      })[0] || tabButtons[0];
      if (active) {
        try { active.focus({ preventScroll: true }); } catch (e) { active.focus(); }
      }
    }

    function onKey(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        finishIntro();
      }
    }

    function onBackdrop(event) {
      if (event.target.closest(".intro-skip")) return;
      finishIntro();
    }

    if (skip) skip.addEventListener("click", finishIntro);
    intro.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onKey);

    if (skip) {
      try { skip.focus({ preventScroll: true }); } catch (e) { skip.focus(); }
    }
  }

  /* ---------- scroll progress + back to top ---------- */

  function setupScrollProgress() {
    var bar = document.querySelector(".scroll-progress span");
    var toTop = document.querySelector(".to-top");
    var ticking = false;

    function paint() {
      ticking = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var y = window.scrollY || doc.scrollTop || 0;
      var progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      if (bar) bar.style.transform = "scaleX(" + progress.toFixed(4) + ")";
      if (toTop) toTop.classList.toggle("is-visible", y > window.innerHeight * 0.85);
    }

    function requestPaint() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(paint);
    }

    window.addEventListener("scroll", requestPaint, { passive: true });
    window.addEventListener("resize", requestPaint);
    if (toTop) {
      toTop.addEventListener("click", function (event) {
        window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
        if (event.detail === 0) {
          var active = tabButtons.filter(function (b) {
            return b.getAttribute("aria-selected") === "true";
          })[0] || tabButtons[0];
          if (active) active.focus({ preventScroll: true });
        } else {
          toTop.blur();
        }
      });
    }
    paint();
  }

  /* ---------- "/" focuses the current section's search ---------- */

  function setupSearchShortcut() {
    document.addEventListener("keydown", function (event) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      var target = event.target;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (root.classList.contains("intro-pending")) return;
      if (document.querySelector("dialog[open]")) return;
      var panel = document.querySelector(".panel.is-active");
      if (!panel) return;
      var toggle = panel.querySelector("[data-search-toggle]");
      var input = panel.querySelector("[data-search-input]");
      if (!toggle || !input) return;
      event.preventDefault();
      if (toggle.getAttribute("aria-expanded") !== "true") toggle.click();
      input.focus();
      input.select();
    });
  }

  /* ---------- start ---------- */

  buildSite();
  linkSiteTargets();
  setupReveals();
  setupIntro();
  setupScrollProgress();
  setupSearchShortcut();
  activate((location.hash || "").slice(1), {});
})();
