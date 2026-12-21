/* Master Calculator — calculator interface
   Opens the graph lab into a full calculator with graphing and tool panels. */
(function () {
  "use strict";

  var E = window.MCCalcEngine;
  if (!E) return;

  var modal = null;
  var raf = 0;
  var graphRaf = 0;
  var drawTimer = 0;

  var state = {
    angle: "DEG",
    tab: "graph",
    lastTool: {
      algebra: "quadratic",
      geometry: "circle",
      stats: "describe",
      convert: "units",
      science: "physics"
    },
    values: {},
    graph: {
      f: "x^2 - 2x - 3",
      g: "2x + 1",
      compare: false,
      xmin: -10,
      xmax: 10,
      compiled: null,
      compiled2: null,
      ymin: -5,
      ymax: 10
    }
  };

  var GW = 640;
  var GH = 380;
  var GL = 46;
  var GR = 628;
  var GT = 16;
  var GB = 332;
  var coarsePointer = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

  var ICON_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ICON_ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';
  var ICON_FULLSCREEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5"/></svg>';
  var ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.2"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H16"/></svg>';

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ---------- modal markup ---------- */

  function keypadMarkup() {
    var keys = [
      { insert: "sin(", label: "sin", kind: "fn" },
      { insert: "cos(", label: "cos", kind: "fn" },
      { insert: "tan(", label: "tan", kind: "fn" },
      { insert: "sqrt(", label: "√", kind: "fn" },
      { insert: "^2", label: "x²", kind: "fn" },
      { insert: "ln(", label: "ln", kind: "fn" },
      { insert: "log(", label: "log", kind: "fn" },
      { insert: "^", label: "xʸ", kind: "fn" },
      { insert: "!", label: "n!", kind: "fn" },
      { insert: "pi", label: "π", kind: "fn" },
      { insert: "7", label: "7" },
      { insert: "8", label: "8" },
      { insert: "9", label: "9" },
      { insert: "/", label: "÷", kind: "op" },
      { action: "back", label: "⌫", kind: "util", title: "Backspace" },
      { insert: "4", label: "4" },
      { insert: "5", label: "5" },
      { insert: "6", label: "6" },
      { insert: "*", label: "×", kind: "op" },
      { action: "clear", label: "AC", kind: "util" },
      { insert: "1", label: "1" },
      { insert: "2", label: "2" },
      { insert: "3", label: "3" },
      { insert: "-", label: "−", kind: "op" },
      { action: "sign", label: "±", kind: "util" },
      { insert: "0", label: "0" },
      { insert: ".", label: "." },
      { insert: "(", label: "(" },
      { insert: ")", label: ")" },
      { insert: "+", label: "+", kind: "op" },
      { insert: "x", label: "x", kind: "var" },
      { insert: "abs(", label: "abs", kind: "fn" },
      { insert: "/100", label: "%", kind: "fn" },
      { action: "equals", label: "=", kind: "eq", wide: true }
    ];

    return (
      '<section class="calc-pad" aria-label="Calculator keypad">' +
        '<div class="calc-display">' +
          '<label class="calc-input-label mono" for="calc-expression">Expression</label>' +
          '<input class="calc-input" id="calc-expression" data-calc-input type="text" inputmode="text" autocomplete="off" spellcheck="false" value="12 + 8 × 3" aria-label="Expression">' +
          '<div class="calc-output-row">' +
            '<output class="calc-output" data-calc-output aria-live="polite">36</output>' +
            '<button class="calc-copy" type="button" data-copy-output aria-label="Copy result" title="Copy result">' + ICON_COPY + "<span>Copy</span></button>" +
          "</div>" +
          '<p class="calc-error" data-calc-error role="status"></p>' +
        "</div>" +
        '<div class="calc-keys">' +
          keys.map(function (key) {
            var attrs = key.insert != null ? ' data-insert="' + esc(key.insert) + '"' : ' data-action="' + esc(key.action) + '"';
            var classes = "calc-key" + (key.kind ? " is-" + key.kind : "") + (key.wide ? " is-wide" : "");
            return '<button class="' + classes + '" type="button"' + attrs + (key.title ? ' title="' + esc(key.title) + '"' : "") + ">" + key.label + "</button>";
          }).join("") +
        "</div>" +
        '<p class="calc-pad-hint mono">Press = to save · operators continue with the current answer</p>' +
        '<div class="calc-history" data-calc-history></div>' +
      "</section>"
    );
  }

  function graphMarkup() {
    return (
      '<div class="calc-panel calc-graph-panel" data-calc-panel="graph" id="calc-panel-graph" role="tabpanel" aria-labelledby="calc-tab-graph">' +
        '<div class="calc-panel-head">' +
          "<div>" +
            '<p class="calc-eyebrow mono">Graphing</p>' +
            "<h3>Plot a function</h3>" +
          "</div>" +
          '<div class="calc-view-actions" role="group" aria-label="Graph zoom">' +
            '<button type="button" data-graph-zoom="out" aria-label="Zoom out">−</button>' +
            '<button type="button" data-graph-zoom="in" aria-label="Zoom in">+</button>' +
            '<button type="button" class="is-text" data-graph-zoom="reset">Reset view</button>' +
          "</div>" +
        "</div>" +
        '<div class="calc-graph-form">' +
          '<label class="calc-graph-line"><span class="mono">f(x) =</span>' +
            '<input data-graph-f type="text" autocomplete="off" spellcheck="false" value="x^2 - 2x - 3" aria-label="Function f of x">' +
          "</label>" +
          '<button class="calc-compare" type="button" data-graph-compare aria-pressed="false">Compare</button>' +
          '<label class="calc-graph-line calc-graph-second" data-graph-second hidden><span class="mono">g(x) =</span>' +
            '<input data-graph-g type="text" autocomplete="off" spellcheck="false" value="2x + 1" aria-label="Function g of x">' +
          "</label>" +
        "</div>" +
        '<p class="calc-error" data-graph-error role="status"></p>' +
        '<div class="calc-graph-wrap">' +
          '<svg class="calc-graph" data-graph-svg viewBox="0 0 640 380" role="img" aria-label="Graph of the entered function">' +
            '<g data-graph-grid></g>' +
            '<g data-graph-axis></g>' +
            '<path class="calc-graph-curve" data-graph-curve></path>' +
            '<path class="calc-graph-curve is-second" data-graph-curve2></path>' +
            '<g data-graph-marks></g>' +
            '<g class="calc-graph-trace" data-graph-trace hidden>' +
              '<line data-graph-trace-line x1="0" y1="' + GT + '" x2="0" y2="' + GB + '"/>' +
              '<circle data-graph-trace-dot r="4.5"/>' +
            "</g>" +
          "</svg>" +
          '<div class="calc-graph-readout mono" data-graph-readout>drag to pan · scroll to zoom</div>' +
        "</div>" +
        '<div class="calc-graph-presets" data-graph-presets aria-label="Example functions">' +
          ["x^2 - 2x - 3", "sin(x)", "2x + 1", "x^3 - 3x", "sqrt(x)", "1/x", "e^x", "tan(x)"].map(function (expr, index) {
            var labels = ["x² − 2x − 3", "sin x", "2x + 1", "x³ − 3x", "√x", "1 / x", "eˣ", "tan x"];
            return '<button type="button" data-graph-preset="' + esc(expr) + '">' + labels[index] + "</button>";
          }).join("") +
        "</div>" +
        '<div class="calc-chips" data-graph-insights></div>' +
      "</div>"
    );
  }

  function tabsMarkup() {
    return E.categories.map(function (cat, index) {
      return '<button class="calc-tab" type="button" role="tab" id="calc-tab-' + cat.id + '" data-calc-tab="' + cat.id + '" aria-controls="calc-panel-' + cat.id + '" aria-selected="' + (index === 0 ? "true" : "false") + '" tabindex="' + (index === 0 ? "0" : "-1") + '">' + cat.label + "</button>";
    }).join("");
  }

  function panelsMarkup() {
    var panels = graphMarkup();
    E.categories.slice(1).forEach(function (cat) {
      panels += '<div class="calc-panel" data-calc-panel="' + cat.id + '" id="calc-panel-' + cat.id + '" role="tabpanel" aria-labelledby="calc-tab-' + cat.id + '" hidden><div data-tool-root="' + cat.id + '"></div></div>';
    });
    return panels;
  }

  function modalMarkup() {
    return (
      '<div class="calc-frame">' +
        '<header class="calc-top">' +
          '<div class="calc-title">' +
            '<span class="mono">Master Calculator</span>' +
            "<h2 id=\"calc-heading\">Calculator</h2>" +
          "</div>" +
          '<div class="calc-top-actions">' +
            '<button class="calc-reset calc-clear-all" type="button" data-calc-clear-all>Clear all</button>' +
            '<button class="calc-fullscreen" type="button" data-calc-fullscreen aria-label="Enter fullscreen calculator" title="Enter fullscreen calculator" aria-pressed="false">' + ICON_FULLSCREEN + "</button>" +
            '<button class="calc-mode mono" type="button" data-angle-toggle title="Trigonometry unit" aria-label="Switch trigonometry between degrees and radians">DEG</button>' +
            '<button class="calc-close" type="button" data-calc-close aria-label="Close calculator">' + ICON_CLOSE + "</button>" +
          "</div>" +
        "</header>" +
        '<div class="calc-body">' +
          keypadMarkup() +
          '<section class="calc-work" aria-label="Calculator tools">' +
            '<div class="calc-tabs" role="tablist" aria-label="Calculator sections">' + tabsMarkup() + "</div>" +
            '<div class="calc-panels">' + panelsMarkup() + "</div>" +
          "</section>" +
        "</div>" +
      "</div>"
    );
  }

  function ensureModal() {
    if (modal) return;
    modal = document.createElement("dialog");
    modal.className = "calc-modal";
    modal.setAttribute("aria-labelledby", "calc-heading");
    modal.innerHTML = modalMarkup();
    document.body.appendChild(modal);
    wireModal();
  }

  /* ---------- keypad ---------- */

  function updateKeypad(commit) {
    if (!modal) return;
    var input = $("[data-calc-input]", modal);
    var output = $("[data-calc-output]", modal);
    var error = $("[data-calc-error]", modal);
    var src = input.value.trim();
    var pendingOperator = /[+\-*/^]\s*$/.test(src);
    var expression = pendingOperator ? src.replace(/[+\-*/^]\s*$/, "").trim() : src;

    error.innerHTML = "";
    if (!expression) {
      output.textContent = "0";
      return;
    }

    var answer = E.evaluate(expression, 0, state.angle === "DEG");
    if (answer.error) {
      output.textContent = "—";
      error.textContent = answer.error;
      return;
    }
    if (answer.hasX) {
      output.textContent = "f(x)";
      error.innerHTML = 'This has x. <button type="button" data-graph-this>Graph it ' + ICON_ARROW + "</button>";
      return;
    }
    if (Number.isNaN(answer.value)) {
      output.textContent = "—";
      error.textContent = "That does not give a real number.";
      return;
    }
    output.textContent = E.fmt(answer.value, 8);

    if (commit && !pendingOperator) {
      remember(src, E.fmt(answer.value, 8));
    }
  }

  function remember(expression, answer) {
    var history = state.history || (state.history = []);
    history.unshift({ expression: expression, answer: answer });
    state.history = history.slice(0, 6);
    renderHistory();
  }

  function copyResult(button) {
    if (!modal || !button) return;
    var output = $("[data-calc-output]", modal);
    var text = output ? output.textContent.trim() : "";
    if (!text || text === "—") return;
    var label = button.querySelector("span");
    var timer = button._copyTimer;

    function feedback(message, ok) {
      if (label) label.textContent = message;
      button.classList.toggle("is-copied", ok);
      if (!ok) button.classList.add("is-error");
      window.clearTimeout(timer);
      button._copyTimer = window.setTimeout(function () {
        if (label) label.textContent = "Copy";
        button.classList.remove("is-copied", "is-error");
      }, 1400);
    }

    function fallback() {
      try {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        var copied = document.execCommand("copy");
        area.remove();
        feedback(copied ? "Copied" : "Copy failed", copied);
      } catch (e) {
        feedback("Copy failed", false);
      }
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        feedback("Copied", true);
      }, fallback);
    } else {
      fallback();
    }
  }

  function renderHistory() {
    var box = $("[data-calc-history]", modal);
    if (!box) return;
    var history = state.history || [];
    if (!history.length) {
      box.innerHTML = '<p class="calc-history-empty mono">Press = to keep an answer.</p>';
      return;
    }
    box.innerHTML = history.map(function (entry, index) {
      return '<button type="button" class="calc-history-item" data-history="' + index + '">' +
        '<span class="calc-history-answer">' + esc(entry.answer) + "</span>" +
        '<span class="calc-history-expression">' + esc(entry.expression) + "</span>" +
      "</button>";
    }).join("");
  }

  function insertAtCursor(text) {
    var input = $("[data-calc-input]", modal);
    var start = input.selectionStart == null ? input.value.length : input.selectionStart;
    var end = input.selectionEnd == null ? start : input.selectionEnd;
    input.value = input.value.slice(0, start) + text + input.value.slice(end);
    var caret = start + text.length;
    input.focus();
    input.setSelectionRange(caret, caret);
    updateKeypad();
  }

  function insertOperator(operator) {
    var input = $("[data-calc-input]", modal);
    var value = input.value;
    var start = input.selectionStart == null ? value.length : input.selectionStart;
    var end = input.selectionEnd == null ? start : input.selectionEnd;
    if (start !== value.length || end !== start) {
      insertAtCursor(operator);
      return;
    }

    var pending = /[+\-*/^]\s*$/.test(value);
    var expression = pending ? value.replace(/[+\-*/^]\s*$/, "").trim() : value.trim();
    if (!expression) {
      insertAtCursor(operator);
      return;
    }

    var answer = E.evaluate(expression, 0, state.angle === "DEG");
    if (answer.error || answer.hasX || !isFinite(answer.value)) {
      insertAtCursor(operator);
      return;
    }

    if (!pending) remember(expression, E.fmt(answer.value, 8));
    var chainedValue = Number(answer.value.toPrecision(12)).toString() + operator;
    input.value = chainedValue;
    input.focus();
    input.setSelectionRange(chainedValue.length, chainedValue.length);
    updateKeypad();
  }

  function toggleSign() {
    var input = $("[data-calc-input]", modal);
    var value = input.value;
    var start = input.selectionStart == null ? value.length : input.selectionStart;
    var before = value.slice(0, start);
    var after = value.slice(start);
    var match = before.match(/(\d+\.?\d*)$/);
    if (!match) {
      insertAtCursor("-");
      return;
    }
    var number = match[0];
    var numberStart = before.length - number.length;
    if (/(\(\-|\-\()$/.test(before) && /\)$/.test(after)) {
      input.value = value.slice(0, numberStart - 2) + number + value.slice(start + 1);
    } else {
      input.value = value.slice(0, numberStart) + "(-" + number + ")" + after;
    }
    input.focus();
    var caret = numberStart + number.length + 4;
    input.setSelectionRange(caret, caret);
    updateKeypad();
  }

  function focusKeypad() {
    var input = $("[data-calc-input]", modal);
    if (input) input.focus();
  }

  /* ---------- graph ---------- */

  function mapX(x) {
    return GL + ((x - state.graph.xmin) / (state.graph.xmax - state.graph.xmin)) * (GR - GL);
  }

  function mapY(y) {
    return GB - ((y - state.graph.ymin) / (state.graph.ymax - state.graph.ymin)) * (GB - GT);
  }

  function niceStep(span, target) {
    var raw = span / Math.max(1, target);
    var magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
    var normalized = raw / magnitude;
    var step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
    return step * magnitude;
  }

  function tickLabel(value, step) {
    if (Math.abs(value) < step / 1000) return "0";
    var digits = Math.max(0, Math.min(6, -Math.floor(Math.log10(step))));
    return E.fmt(value, digits);
  }

  function sampleFn(fn, xmin, xmax, count) {
    var points = [];
    var steps = count || 520;
    for (var i = 0; i <= steps; i += 1) {
      var x = xmin + ((xmax - xmin) * i) / steps;
      points.push({ x: x, y: fn(x) });
    }
    return points;
  }

  function fitY(samples) {
    var values = [];
    samples.forEach(function (point) {
      if (isFinite(point.y)) values.push(point.y);
    });
    if (!values.length) return [-5, 5];
    var min = Math.min.apply(null, values);
    var max = Math.max.apply(null, values);
    if (max - min > 400 || Math.abs(max) > 1e5 || Math.abs(min) > 1e5) {
      var sorted = values.slice().sort(function (a, b) { return a - b; });
      min = sorted[Math.floor(sorted.length * 0.02)];
      max = sorted[Math.floor(sorted.length * 0.98)];
    }
    if (!isFinite(min) || !isFinite(max) || max - min < 1e-9) {
      var mid = isFinite(min) ? min : 0;
      var spread = Math.max(1, Math.abs(mid) * 0.2);
      min = mid - spread;
      max = mid + spread;
    }
    var pad = (max - min) * 0.12;
    return [min - pad, max + pad];
  }

  function buildPath(samples) {
    var d = "";
    var open = false;
    var lastY = null;
    var span = state.graph.ymax - state.graph.ymin;
    samples.forEach(function (point) {
      if (!isFinite(point.y)) {
        open = false;
        lastY = null;
        return;
      }
      var px = mapX(point.x);
      var py = mapY(point.y);
      if (open && lastY != null && Math.abs(point.y - lastY) > span * 40) {
        open = false;
      }
      var safeY = Math.max(-GH, Math.min(GH * 2, py));
      d += (open ? "L" : "M") + px.toFixed(1) + " " + safeY.toFixed(1);
      open = true;
      lastY = point.y;
    });
    return d;
  }

  function findRoots(fn, xmin, xmax) {
    var roots = [];
    var steps = 640;
    var prevX = xmin;
    var prevY = fn(xmin);

    function addRoot(x) {
      if (!isFinite(x)) return;
      for (var i = 0; i < roots.length; i += 1) {
        if (Math.abs(roots[i] - x) < 1e-4) return;
      }
      if (roots.length < 6) roots.push(x);
    }

    for (var i = 1; i <= steps; i += 1) {
      var x = xmin + ((xmax - xmin) * i) / steps;
      var y = fn(x);
      if (isFinite(prevY) && isFinite(y)) {
        if (Math.abs(y) < 1e-9) addRoot(x);
        if (prevY * y < 0) {
          var low = prevX;
          var high = x;
          var lowY = prevY;
          for (var j = 0; j < 44; j += 1) {
            var mid = (low + high) / 2;
            var midY = fn(mid);
            if (!isFinite(midY)) break;
            if (lowY * midY <= 0) {
              high = mid;
            } else {
              low = mid;
              lowY = midY;
            }
          }
          addRoot((low + high) / 2);
        }
      }
      prevX = x;
      prevY = y;
    }
    return roots.sort(function (a, b) { return Math.abs(a) - Math.abs(b) || a - b; });
  }

  function quadraticFit(fn) {
    var f0 = fn(0);
    var f1 = fn(1);
    var fm = fn(-1);
    if (!isFinite(f0) || !isFinite(f1) || !isFinite(fm)) return null;
    var a = (f1 + fm - 2 * f0) / 2;
    var b = (f1 - fm) / 2;
    if (Math.abs(a) < 1e-9) return null;
    var c = f0;
    var checks = [2, -2, 3];
    for (var i = 0; i < checks.length; i += 1) {
      var x = checks[i];
      var expected = a * x * x + b * x + c;
      var actual = fn(x);
      if (!isFinite(actual) || Math.abs(expected - actual) > 1e-5 * Math.max(1, Math.abs(actual))) return null;
    }
    return { a: a, b: b, c: c, vx: -b / (2 * a), vy: c - (b * b) / (4 * a) };
  }

  function graphInsights(compiled, samples) {
    var chips = [];
    if (!compiled || compiled.error) return "";
    var fn = compiled.fn;
    var roots = findRoots(fn, state.graph.xmin, state.graph.xmax).filter(function (x) {
      return x >= state.graph.xmin && x <= state.graph.xmax;
    });
    var quad = quadraticFit(fn);

    if (roots.length) {
      chips.push('<span class="calc-chip"><b>roots</b> ' + roots.slice(0, 3).map(function (x) { return "x = " + E.fmt(x, 3); }).join(", ") + "</span>");
    } else if (quad && quad.a !== 0) {
      chips.push('<span class="calc-chip"><b>roots</b> none real</span>');
    }

    var zero = fn(0);
    if (isFinite(zero)) {
      chips.push('<span class="calc-chip"><b>y-intercept</b> ' + E.fmt(zero, 3) + "</span>");
    }

    if (quad && quad.vx >= state.graph.xmin && quad.vx <= state.graph.xmax) {
      chips.push('<span class="calc-chip"><b>vertex</b> (' + E.fmt(quad.vx, 3) + ", " + E.fmt(quad.vy, 3) + ")</span>");
    }

    var gaps = samples.filter(function (point) { return !isFinite(point.y); }).length;
    if (gaps > 0) {
      chips.push('<span class="calc-chip"><b>domain</b> gap in view</span>');
    }

    return chips.join("");
  }

  function drawGraph() {
    if (!modal) return;
    var svg = $("[data-graph-svg]", modal);
    if (!svg) return;

    var f = E.compile(state.graph.f, { degrees: false });
    state.graph.compiled = f;
    var g = null;
    if (state.graph.compare) {
      g = E.compile(state.graph.g, { degrees: false });
      state.graph.compiled2 = g;
    }

    var errorEl = $("[data-graph-error]", modal);
    var messages = [];
    if (f.error) messages.push("f(x): " + f.error);
    if (g && g.error) messages.push("g(x): " + g.error);
    errorEl.textContent = messages.join(" · ");

    var samples = sampleFn(f.fn, state.graph.xmin, state.graph.xmax, 520);
    var secondSamples = g ? sampleFn(g.fn, state.graph.xmin, state.graph.xmax, 520) : [];
    var bounds = fitY(f.error ? secondSamples : samples.concat(secondSamples));
    state.graph.ymin = bounds[0];
    state.graph.ymax = bounds[1];

    $("[data-graph-curve]", modal).setAttribute("d", f.error ? "" : buildPath(samples));
    $("[data-graph-curve2]", modal).setAttribute("d", g && !g.error ? buildPath(secondSamples) : "");

    var xStep = niceStep(state.graph.xmax - state.graph.xmin, 8);
    var yStep = niceStep(state.graph.ymax - state.graph.ymin, 6);
    var grid = "";
    var axis = "";

    var xStart = Math.ceil(state.graph.xmin / xStep) * xStep;
    for (var x = xStart; x <= state.graph.xmax + 1e-9; x += xStep) {
      var px = mapX(x);
      grid += '<line x1="' + px.toFixed(1) + '" y1="' + GT + '" x2="' + px.toFixed(1) + '" y2="' + GB + '"/>';
      if (Math.abs(x) > xStep / 1000) {
        axis += '<text class="calc-tick" x="' + px.toFixed(1) + '" y="' + (GB + 17) + '" text-anchor="middle">' + tickLabel(x, xStep) + "</text>";
      }
    }

    var yStart = Math.ceil(state.graph.ymin / yStep) * yStep;
    for (var y = yStart; y <= state.graph.ymax + 1e-9; y += yStep) {
      var py = mapY(y);
      grid += '<line x1="' + GL + '" y1="' + py.toFixed(1) + '" x2="' + GR + '" y2="' + py.toFixed(1) + '"/>';
      if (Math.abs(y) > yStep / 1000) {
        axis += '<text class="calc-tick" x="' + (GL - 8) + '" y="' + (py + 3).toFixed(1) + '" text-anchor="end">' + tickLabel(y, yStep) + "</text>";
      }
    }

    if (state.graph.xmin < 0 && state.graph.xmax > 0) {
      var x0 = mapX(0).toFixed(1);
      axis += '<line class="calc-axis" x1="' + x0 + '" y1="' + GT + '" x2="' + x0 + '" y2="' + GB + '"/>';
    }
    if (state.graph.ymin < 0 && state.graph.ymax > 0) {
      var y0 = mapY(0).toFixed(1);
      axis += '<line class="calc-axis" x1="' + GL + '" y1="' + y0 + '" x2="' + GR + '" y2="' + y0 + '"/>';
    }
    axis += '<text class="calc-axis-label" x="' + (GR - 4) + '" y="' + (GB - 6) + '" text-anchor="end">x</text>';
    axis += '<text class="calc-axis-label" x="' + (GL + 8) + '" y="' + (GT + 14) + '">y</text>';

    $("[data-graph-grid]", modal).innerHTML = grid;
    $("[data-graph-axis]", modal).innerHTML = axis;

    var marks = "";
    if (!f.error) {
      findRoots(f.fn, state.graph.xmin, state.graph.xmax).forEach(function (root) {
        if (root < state.graph.xmin || root > state.graph.xmax) return;
        marks += '<circle class="calc-root-dot" cx="' + mapX(root).toFixed(1) + '" cy="' + mapY(0).toFixed(1) + '" r="3.4"/>';
      });
      var zero = f.fn(0);
      if (isFinite(zero) && 0 >= state.graph.xmin && 0 <= state.graph.xmax) {
        marks += '<circle class="calc-yint-dot" cx="' + mapX(0).toFixed(1) + '" cy="' + mapY(zero).toFixed(1) + '" r="3"/>';
      }
    }
    $("[data-graph-marks]", modal).innerHTML = marks;

    $("[data-graph-insights]", modal).innerHTML = graphInsights(f, samples);
    hideTrace();
    setDefaultReadout();
  }

  function setDefaultReadout() {
    var readout = $("[data-graph-readout]", modal);
    if (!readout) return;
    readout.textContent = "x ∈ [" + E.fmt(state.graph.xmin, 2) + ", " + E.fmt(state.graph.xmax, 2) + "]" +
      (coarsePointer ? " · drag to pan" : " · drag to pan · scroll to zoom");
  }

  function scheduleGraph() {
    if (graphRaf) return;
    graphRaf = requestAnimationFrame(function () {
      graphRaf = 0;
      drawGraph();
    });
  }

  function hideTrace() {
    if (!modal) return;
    var trace = $("[data-graph-trace]", modal);
    if (trace) trace.setAttribute("hidden", "");
    setDefaultReadout();
  }

  function graphPointerX(clientX) {
    var svg = $("[data-graph-svg]", modal);
    var rect = svg.getBoundingClientRect();
    var px = ((clientX - rect.left) / rect.width) * GW;
    return state.graph.xmin + ((px - GL) / (GR - GL)) * (state.graph.xmax - state.graph.xmin);
  }

  function traceGraph(clientX, clientY) {
    if (!modal || !state.graph.compiled || state.graph.compiled.error) return;
    var svg = $("[data-graph-svg]", modal);
    var rect = svg.getBoundingClientRect();
    var px = ((clientX - rect.left) / rect.width) * GW;
    var py = ((clientY - rect.top) / rect.height) * GH;
    if (px < GL || px > GR || py < GT || py > GB) {
      hideTrace();
      return;
    }
    var x = graphPointerX(clientX);
    var y = state.graph.compiled.fn(x);
    if (!isFinite(y)) {
      hideTrace();
      return;
    }
    var trace = $("[data-graph-trace]", modal);
    trace.removeAttribute("hidden");
    var line = $("[data-graph-trace-line]", modal);
    var dot = $("[data-graph-trace-dot]", modal);
    var dx = mapX(x).toFixed(1);
    line.setAttribute("x1", dx);
    line.setAttribute("x2", dx);
    dot.setAttribute("cx", dx);
    dot.setAttribute("cy", mapY(y).toFixed(1));

    var text = "x = " + E.fmt(x, 3) + " · f(x) = " + E.fmt(y, 3);
    if (state.graph.compare && state.graph.compiled2 && !state.graph.compiled2.error) {
      var gy = state.graph.compiled2.fn(x);
      if (isFinite(gy)) text += " · g(x) = " + E.fmt(gy, 3);
    }
    $("[data-graph-readout]", modal).textContent = text;
  }

  function wireGraph() {
    var fInput = $("[data-graph-f]", modal);
    var gInput = $("[data-graph-g]", modal);
    var svg = $("[data-graph-svg]", modal);
    var compare = $("[data-graph-compare]", modal);
    var second = $("[data-graph-second]", modal);
    var drag = { active: false, startX: 0, min: 0, max: 0, moved: false };

    fInput.addEventListener("input", function () {
      state.graph.f = fInput.value;
      scheduleGraph();
    });
    gInput.addEventListener("input", function () {
      state.graph.g = gInput.value;
      scheduleGraph();
    });

    compare.addEventListener("click", function () {
      state.graph.compare = !state.graph.compare;
      compare.setAttribute("aria-pressed", state.graph.compare ? "true" : "false");
      compare.classList.toggle("is-on", state.graph.compare);
      second.hidden = !state.graph.compare;
      if (state.graph.compare) gInput.focus();
      drawGraph();
    });

    $("[data-graph-presets]", modal).addEventListener("click", function (event) {
      var button = event.target.closest("[data-graph-preset]");
      if (!button) return;
      state.graph.f = button.getAttribute("data-graph-preset");
      fInput.value = state.graph.f;
      state.graph.xmin = -10;
      state.graph.xmax = 10;
      drawGraph();
    });

    $("[data-graph-zoom='in']", modal).addEventListener("click", function () {
      zoomGraph(0.7);
    });
    $("[data-graph-zoom='out']", modal).addEventListener("click", function () {
      zoomGraph(1 / 0.7);
    });
    $("[data-graph-zoom='reset']", modal).addEventListener("click", function () {
      state.graph.xmin = -10;
      state.graph.xmax = 10;
      drawGraph();
    });

    function zoomGraph(factor) {
      var center = (state.graph.xmin + state.graph.xmax) / 2;
      var half = (state.graph.xmax - state.graph.xmin) * factor / 2;
      half = Math.max(0.02, Math.min(1000, half));
      state.graph.xmin = center - half;
      state.graph.xmax = center + half;
      drawGraph();
    }

    svg.addEventListener("pointerdown", function (event) {
      if (event.button != null && event.button !== 0) return;
      drag.active = true;
      drag.startX = event.clientX;
      drag.min = state.graph.xmin;
      drag.max = state.graph.xmax;
      drag.moved = false;
      svg.setPointerCapture(event.pointerId);
      svg.classList.add("is-dragging");
    });

    svg.addEventListener("pointermove", function (event) {
      if (drag.active) {
        var rect = svg.getBoundingClientRect();
        var dx = event.clientX - drag.startX;
        if (Math.abs(dx) > 3) drag.moved = true;
        if (drag.moved) {
          var shift = (-dx / rect.width) * (drag.max - drag.min);
          state.graph.xmin = drag.min + shift;
          state.graph.xmax = drag.max + shift;
          hideTrace();
          scheduleGraph();
        }
        return;
      }
      traceGraph(event.clientX, event.clientY);
    });

    function endDrag(event) {
      if (!drag.active) return;
      drag.active = false;
      svg.classList.remove("is-dragging");
      try { svg.releasePointerCapture(event.pointerId); } catch (err) {}
    }

    svg.addEventListener("pointerup", function (event) {
      var tapped = drag.active && !drag.moved;
      endDrag(event);
      if (tapped) traceGraph(event.clientX, event.clientY);
    });
    svg.addEventListener("pointercancel", endDrag);
    svg.addEventListener("pointerleave", function (event) {
      if (!drag.active && event.pointerType !== "touch") hideTrace();
    });

    svg.addEventListener("wheel", function (event) {
      event.preventDefault();
      var x = graphPointerX(event.clientX);
      var factor = Math.exp(event.deltaY * 0.0015);
      factor = Math.max(0.5, Math.min(2, factor));
      var left = (x - state.graph.xmin) * factor;
      var right = (state.graph.xmax - x) * factor;
      if (left + right < 0.04) return;
      state.graph.xmin = x - left;
      state.graph.xmax = x + right;
      drawGraph();
    }, { passive: false });
  }

  /* ---------- tool panels ---------- */

  function toolFor(cat, id) {
    var tools = E.tools.filter(function (tool) { return tool.cat === cat; });
    for (var i = 0; i < tools.length; i += 1) {
      if (tools[i].id === id) return tools[i];
    }
    return tools[0];
  }

  function fieldsFor(tool, values) {
    return typeof tool.fields === "function" ? tool.fields(values) : tool.fields;
  }

  function syncValues(tool, fields) {
    var values = state.values[tool.id] || (state.values[tool.id] = {});
    fields.forEach(function (field) {
      if (field.type === "select") {
        var options = field.options || [];
        var found = options.some(function (option) { return String(option.value) === String(values[field.key]); });
        if (!found) {
          values[field.key] = field.value != null ? field.value : (options[0] ? options[0].value : "");
        }
      } else if (!(field.key in values)) {
        values[field.key] = field.value;
      }
    });
    return values;
  }

  function fieldMarkup(field, values) {
    var value = values[field.key];
    var control = "";
    var wide = field.wide ? " is-wide" : "";

    if (field.type === "select") {
      var options = (field.options || []).map(function (option) {
        var selected = String(option.value) === String(value) ? " selected" : "";
        return '<option value="' + esc(option.value) + '"' + selected + ">" + esc(option.label) + "</option>";
      }).join("");
      control = '<select data-field="' + esc(field.key) + '"' + (field.redraw ? " data-redraw" : "") + ">" + options + "</select>";
    } else if (field.type === "textarea") {
      control = '<textarea rows="3" data-field="' + esc(field.key) + '" spellcheck="false">' + esc(value) + "</textarea>";
    } else {
      var type = field.type === "text" ? "text" : field.type === "date" ? "date" : "number";
      var attrs = ' type="' + type + '" data-field="' + esc(field.key) + '"';
      if (field.step != null) attrs += ' step="' + esc(field.step) + '"';
      else if (type === "number") attrs += ' step="any"';
      if (field.min != null) attrs += ' min="' + esc(field.min) + '"';
      if (field.max != null) attrs += ' max="' + esc(field.max) + '"';
      if (type === "number") attrs += ' inputmode="decimal"';
      attrs += ' value="' + esc(value) + '" autocomplete="off" spellcheck="false"';
      control = "<input" + attrs + ">";
    }

    return (
      '<label class="calc-field' + wide + '">' +
        '<span class="calc-field-label">' + esc(field.label) +
          (field.unit ? '<span class="calc-unit">' + esc(field.unit) + "</span>" : "") +
        "</span>" +
        control +
      "</label>"
    );
  }

  function resultMarkup(output) {
    if (!output) return "";
    if (output.error) {
      return '<div class="calc-result is-error"><p class="calc-result-label mono">Check the inputs</p><p class="calc-result-note">' + esc(output.error) + "</p></div>";
    }
    var primary = output.primary || {};
    var html = '<div class="calc-result">';
    html += '<p class="calc-result-label mono">' + esc(primary.label || "Result") + "</p>";
    html += '<p class="calc-result-value">' + esc(primary.value) + (primary.unit ? ' <span class="calc-result-unit">' + esc(primary.unit) + "</span>" : "") + "</p>";
    if (output.rows && output.rows.length) {
      html += '<dl class="calc-result-rows">' + output.rows.map(function (entry) {
        return "<div><dt>" + esc(entry.label) + "</dt><dd>" + esc(entry.value) + "</dd></div>";
      }).join("") + "</dl>";
    }
    if (output.note) html += '<p class="calc-result-note">' + esc(output.note) + "</p>";
    return html + "</div>";
  }

  function renderResult(cat, tool) {
    var root = $('[data-tool-root="' + cat + '"]', modal);
    if (!root) return;
    var target = $("[data-tool-result]", root);
    if (!target) return;
    var values = state.values[tool.id] || {};
    try {
      target.innerHTML = resultMarkup(tool.compute(values));
    } catch (error) {
      target.innerHTML = resultMarkup({ error: error && error.message ? error.message : "Check the inputs." });
    }
  }

  function renderFields(cat, tool) {
    var root = $('[data-tool-root="' + cat + '"]', modal);
    if (!root) return;
    var values = state.values[tool.id] || (state.values[tool.id] = {});
    var fields = fieldsFor(tool, values);
    syncValues(tool, fields);
    $("[data-tool-fields]", root).innerHTML = fields.map(function (field) {
      return fieldMarkup(field, values);
    }).join("");
    renderResult(cat, tool);
  }

  function renderTool(cat) {
    var root = $('[data-tool-root="' + cat + '"]', modal);
    if (!root) return;
    var tools = E.tools.filter(function (tool) { return tool.cat === cat; });
    if (!tools.length) return;
    var tool = toolFor(cat, state.lastTool[cat]);
    state.lastTool[cat] = tool.id;

    root.innerHTML =
      '<div class="calc-tool-head">' +
        '<label class="calc-tool-select"><span class="mono">Tool</span>' +
          '<select data-tool-select>' + tools.map(function (entry) {
            return '<option value="' + esc(entry.id) + '"' + (entry.id === tool.id ? " selected" : "") + ">" + esc(entry.label) + "</option>";
          }).join("") + "</select>" +
        "</label>" +
        '<button class="calc-reset" type="button" data-tool-reset>Reset values</button>' +
      "</div>" +
      (tool.intro ? '<p class="calc-tool-intro">' + esc(tool.intro) + "</p>" : "") +
      '<div class="calc-fields" data-tool-fields></div>' +
      '<div data-tool-result aria-live="polite"></div>';

    renderFields(cat, tool);
  }

  function activeTool(cat) {
    return toolFor(cat, state.lastTool[cat]);
  }

  function clearToolValues(cat) {
    var tool = activeTool(cat);
    state.values[tool.id] = {};
    renderTool(cat);
  }

  function clearAll() {
    if (!modal) return;
    var input = $("[data-calc-input]", modal);
    input.value = "";
    state.history = [];
    renderHistory();
    updateKeypad();

    if (state.tab === "graph") {
      state.graph.f = "x^2 - 2x - 3";
      state.graph.g = "2x + 1";
      state.graph.compare = false;
      state.graph.xmin = -10;
      state.graph.xmax = 10;
      $("[data-graph-f]", modal).value = state.graph.f;
      $("[data-graph-g]", modal).value = state.graph.g;
      $("[data-graph-second]", modal).hidden = true;
      var compare = $("[data-graph-compare]", modal);
      compare.setAttribute("aria-pressed", "false");
      compare.classList.remove("is-on");
      drawGraph();
      return;
    }

    clearToolValues(state.tab);
  }

  function toggleFullscreen() {
    if (!modal) return;
    var button = $("[data-calc-fullscreen]", modal);
    var fullscreen = modal.classList.toggle("is-fullscreen");
    button.setAttribute("aria-pressed", fullscreen ? "true" : "false");
    button.setAttribute("aria-label", fullscreen ? "Exit fullscreen calculator" : "Enter fullscreen calculator");
    button.setAttribute("title", fullscreen ? "Exit fullscreen calculator" : "Enter fullscreen calculator");
    if (state.tab === "graph") scheduleGraph();
  }

  /* ---------- tabs ---------- */

  function activateTab(id) {
    if (!modal) return;
    state.tab = id;
    $$("[data-calc-tab]", modal).forEach(function (button) {
      var active = button.getAttribute("data-calc-tab") === id;
      button.setAttribute("aria-selected", active ? "true" : "false");
      button.tabIndex = active ? 0 : -1;
    });
    $$("[data-calc-panel]", modal).forEach(function (panel) {
      var active = panel.getAttribute("data-calc-panel") === id;
      panel.hidden = !active;
    });
    if (id === "graph") {
      drawGraph();
    } else {
      renderTool(id);
    }
  }

  function wireTabs() {
    var tablist = $(".calc-tabs", modal);
    tablist.addEventListener("click", function (event) {
      var button = event.target.closest("[data-calc-tab]");
      if (!button) return;
      activateTab(button.getAttribute("data-calc-tab"));
    });
    tablist.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      var buttons = $$("[data-calc-tab]", modal);
      var current = buttons.indexOf(document.activeElement);
      if (current < 0) return;
      event.preventDefault();
      var next = (current + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next].focus();
      activateTab(buttons[next].getAttribute("data-calc-tab"));
    });
  }

  /* ---------- modal wiring ---------- */

  function wireModal() {
    $("[data-calc-close]", modal).addEventListener("click", close);
    var copyButton = $("[data-copy-output]", modal);
    if (copyButton) {
      copyButton.addEventListener("click", function () { copyResult(copyButton); });
    }
    $("[data-calc-clear-all]", modal).addEventListener("click", clearAll);
    $("[data-calc-fullscreen]", modal).addEventListener("click", toggleFullscreen);
    $("[data-angle-toggle]", modal).addEventListener("click", function () {
      state.angle = state.angle === "DEG" ? "RAD" : "DEG";
      this.textContent = state.angle;
      updateKeypad();
    });

    $(".calc-keys", modal).addEventListener("click", function (event) {
      var button = event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-insert")) {
        var inserted = button.getAttribute("data-insert");
        if (/^[+\-*/^]$/.test(inserted)) insertOperator(inserted);
        else insertAtCursor(inserted);
        return;
      }
      var action = button.getAttribute("data-action");
      if (action === "clear") {
        $("[data-calc-input]", modal).value = "";
        $("[data-calc-input]", modal).focus();
        updateKeypad();
      } else if (action === "back") {
        var input = $("[data-calc-input]", modal);
        var start = input.selectionStart || 0;
        var end = input.selectionEnd || 0;
        if (start !== end) {
          input.value = input.value.slice(0, start) + input.value.slice(end);
        } else if (start > 0) {
          input.value = input.value.slice(0, start - 1) + input.value.slice(start);
          start -= 1;
        }
        input.focus();
        input.setSelectionRange(start, start);
        updateKeypad();
      } else if (action === "sign") {
        toggleSign();
      } else if (action === "equals") {
        updateKeypad(true);
      }
    });

    $("[data-calc-input]", modal).addEventListener("input", function () {
      if (drawTimer) clearTimeout(drawTimer);
      drawTimer = setTimeout(function () { updateKeypad(); }, 60);
    });

    $("[data-calc-input]", modal).addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        updateKeypad(true);
      }
    });

    $("[data-calc-history]", modal).addEventListener("click", function (event) {
      var button = event.target.closest("[data-history]");
      if (!button) return;
      var item = (state.history || [])[Number(button.getAttribute("data-history"))];
      if (!item) return;
      $("[data-calc-input]", modal).value = item.expression;
      focusKeypad();
      updateKeypad();
    });

    modal.addEventListener("click", function (event) {
      if (event.target === modal) close();
      var graphThis = event.target.closest("[data-graph-this]");
      if (graphThis) {
        var expression = $("[data-calc-input]", modal).value;
        state.graph.f = expression;
        $("[data-graph-f]", modal).value = expression;
        activateTab("graph");
        drawGraph();
        $("[data-graph-f]", modal).focus();
      }
    });

    modal.addEventListener("cancel", function (event) {
      event.preventDefault();
      close();
    });
    modal.addEventListener("close", function () {
      document.body.classList.remove("calc-open");
    });

    $(".calc-work", modal).addEventListener("change", function (event) {
      var field = event.target.closest("[data-field]");
      if (field) {
        var cat = state.tab;
        var tool = activeTool(cat);
        var values = state.values[tool.id] || (state.values[tool.id] = {});
        values[field.getAttribute("data-field")] = field.value;
        if (field.getAttribute("data-field") === "roman_mode") delete values.roman_value;
        if (field.getAttribute("data-field") === "unit_category") {
          delete values.unit_from;
          delete values.unit_to;
        }
        if (field.hasAttribute("data-redraw")) {
          renderFields(cat, tool);
        } else {
          renderResult(cat, tool);
        }
        return;
      }
      var select = event.target.closest("[data-tool-select]");
      if (select) {
        state.lastTool[state.tab] = select.value;
        renderTool(state.tab);
      }
    });

    $(".calc-work", modal).addEventListener("input", function (event) {
      var field = event.target.closest("[data-field]");
      if (!field || field.tagName === "SELECT") return;
      var cat = state.tab;
      var tool = activeTool(cat);
      var values = state.values[tool.id] || (state.values[tool.id] = {});
      values[field.getAttribute("data-field")] = field.value;
      renderResult(cat, tool);
    });

    $(".calc-work", modal).addEventListener("click", function (event) {
      if (event.target.closest("[data-tool-reset]")) {
        clearToolValues(state.tab);
      }
    });

    wireTabs();
    wireGraph();
    renderHistory();
    updateKeypad();
  }

  /* ---------- open / close ---------- */

  function open(seed) {
    ensureModal();
    if (seed) {
      state.graph.f = seed;
      state.graph.xmin = -10;
      state.graph.xmax = 10;
      $("[data-graph-f]", modal).value = seed;
      state.tab = "graph";
    }
    if (!modal.open) {
      var expressionInput = $("[data-calc-input]", modal);
      expressionInput.setSelectionRange(expressionInput.value.length, expressionInput.value.length);
      modal.showModal();
      document.body.classList.add("calc-open");
    }
    activateTab(state.tab);
    if (state.tab === "graph") {
      $("[data-graph-f]", modal).focus();
    } else {
      focusKeypad();
    }
  }

  function close() {
    if (!modal) return;
    if (modal.open) modal.close();
    document.body.classList.remove("calc-open");
  }

  document.addEventListener("click", function (event) {
    var trigger = event.target.closest("[data-open-calculator]");
    if (!trigger) return;
    event.preventDefault();
    open(trigger.getAttribute("data-calc-seed") || "");
  });

  document.addEventListener("keydown", function (event) {
    if (event.key.toLowerCase() === "c" && (event.metaKey || event.ctrlKey) && event.shiftKey) {
      event.preventDefault();
      open("");
    }
  });

  window.MasterCalculator = { open: open, close: close };
})();
