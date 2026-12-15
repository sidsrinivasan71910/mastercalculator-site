/* Master Calculator — calculation engine
   Expression parser + the tool set that powers the calculator panel.
   No DOM in here; calculator.js handles the interface. */
(function () {
  "use strict";

  /* ---------- formatting ---------- */

  function fmt(value, digits) {
    if (value === null || value === undefined) return "—";
    if (typeof value === "string") {
      var text = value.trim();
      if (!text) return value;
      var parsed = Number(text);
      if (!isFinite(parsed)) return value;
      value = parsed;
    }
    if (typeof value !== "number" || Number.isNaN(value)) return "—";
    if (!isFinite(value)) return value > 0 ? "∞" : "−∞";
    var abs = Math.abs(value);
    if (abs !== 0 && (abs >= 1e9 || abs < 1e-4)) {
      return value.toExponential(4)
        .replace("e+", "e")
        .replace("e-", "e−")
        .replace("-", "−");
    }
    var places = digits == null ? 4 : Math.max(0, Math.min(100, Math.floor(digits)));
    var out = value.toFixed(places);
    if (out.indexOf(".") >= 0) out = out.replace(/0+$/, "").replace(/\.$/, "");
    var negative = out.charAt(0) === "-";
    if (negative) out = out.slice(1);
    var decimalAt = out.indexOf(".");
    var integerPart = decimalAt < 0 ? out : out.slice(0, decimalAt);
    var fractionPart = decimalAt < 0 ? "" : out.slice(decimalAt);
    integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (negative ? "−" : "") + integerPart + fractionPart;
  }

  function num(value) {
    if (value === "" || value === null || value === undefined) return NaN;
    if (typeof value === "string" && !value.trim()) return NaN;
    var parsed = Number(value);
    return isFinite(parsed) ? parsed : NaN;
  }

  function need(value, label) {
    var parsed = num(value);
    if (!isFinite(parsed)) throw new Error("Enter a number for " + label + ".");
    return parsed;
  }

  function integer(value, label, min) {
    var parsed = need(value, label);
    if (!Number.isInteger(parsed)) throw new Error(label + " needs to be a whole number.");
    if (min != null && parsed < min) throw new Error(label + " must be at least " + min + ".");
    return parsed;
  }

  function result(label, value, rows, note, unit) {
    return {
      primary: { label: label, value: value, unit: unit || "" },
      rows: rows || [],
      note: note || ""
    };
  }

  function row(label, value) {
    return { label: label, value: value };
  }

  /* ---------- expression parser ---------- */

  var FUNC_NAMES = {
    sin: 1, cos: 1, tan: 1,
    asin: 1, acos: 1, atan: 1,
    sinh: 1, cosh: 1, tanh: 1,
    sqrt: 1, cbrt: 1, abs: 1,
    ln: 1, log: 1, log2: 1, exp: 1,
    floor: 1, ceil: 1, round: 1, sign: 1,
    mod: 1, min: 1, max: 1, pow: 1, root: 1
  };

  function makeFuncs(degrees) {
    var turn = degrees ? Math.PI / 180 : 1;

    function factorial(n) {
      if (!Number.isInteger(n) || n < 0) return NaN;
      if (n > 170) return Infinity;
      var total = 1;
      for (var i = 2; i <= n; i += 1) total *= i;
      return total;
    }

    return {
      sin: function (a) { return Math.sin(a * turn); },
      cos: function (a) { return Math.cos(a * turn); },
      tan: function (a) { return Math.tan(a * turn); },
      asin: function (a) { return degrees ? Math.asin(a) / turn : Math.asin(a); },
      acos: function (a) { return degrees ? Math.acos(a) / turn : Math.acos(a); },
      atan: function (a) { return degrees ? Math.atan(a) / turn : Math.atan(a); },
      sinh: Math.sinh,
      cosh: Math.cosh,
      tanh: Math.tanh,
      sqrt: Math.sqrt,
      cbrt: Math.cbrt,
      abs: Math.abs,
      ln: Math.log,
      log: function (a, base) {
        return base === undefined ? Math.log10(a) : Math.log(a) / Math.log(base);
      },
      log2: Math.log2,
      exp: Math.exp,
      floor: Math.floor,
      ceil: Math.ceil,
      round: Math.round,
      sign: Math.sign,
      mod: function (a, b) { return a % b; },
      min: function () { return Math.min.apply(null, arguments); },
      max: function () { return Math.max.apply(null, arguments); },
      pow: function (a, b) { return Math.pow(a, b); },
      root: function (a, n) {
        if (a < 0 && n % 2 === 0) return NaN;
        return a < 0 ? -Math.pow(-a, 1 / n) : Math.pow(a, 1 / n);
      },
      fact: factorial
    };
  }

  function tokenize(source) {
    var src = String(source == null ? "" : source)
      .replace(/[−–—]/g, "-")
      .replace(/[×·]/g, "*")
      .replace(/÷/g, "/")
      .replace(/π/g, "pi")
      .replace(/√/g, "sqrt")
      .replace(/²/g, "^2")
      .replace(/³/g, "^3")
      .replace(/\s+/g, "");

    var tokens = [];
    var i = 0;

    while (i < src.length) {
      var ch = src.charAt(i);

      if (/[0-9.]/.test(ch)) {
        var start = i;
        while (i < src.length && /[0-9.]/.test(src.charAt(i))) i += 1;
        if (src.charAt(i) === "e" || src.charAt(i) === "E") {
          var save = i;
          i += 1;
          if (src.charAt(i) === "+" || src.charAt(i) === "-") i += 1;
          if (/[0-9]/.test(src.charAt(i) || "")) {
            while (/[0-9]/.test(src.charAt(i) || "")) i += 1;
          } else {
            i = save;
          }
        }
        var raw = src.slice(start, i);
        if (!/^\d*\.?\d*$/.test(raw) || raw === "." || raw === "") {
          throw new Error("Check the number “" + raw + "”.");
        }
        tokens.push({ t: "num", v: parseFloat(raw) });
        continue;
      }

      if (/[a-zA-Z]/.test(ch)) {
        var nameStart = i;
        while (i < src.length && /[a-zA-Z]/.test(src.charAt(i))) i += 1;
        tokens.push({ t: "id", v: src.slice(nameStart, i).toLowerCase() });
        continue;
      }

      if (ch === "(") { tokens.push({ t: "lp" }); i += 1; continue; }
      if (ch === ")") { tokens.push({ t: "rp" }); i += 1; continue; }
      if (ch === ",") { tokens.push({ t: "comma" }); i += 1; continue; }
      if (ch === "!") { tokens.push({ t: "fact" }); i += 1; continue; }
      if (ch === "%") { tokens.push({ t: "pct" }); i += 1; continue; }
      if ("+-*/^".indexOf(ch) >= 0) { tokens.push({ t: "op", v: ch }); i += 1; continue; }

      throw new Error("Unexpected “" + ch + "”.");
    }

    return insertImplicit(tokens);
  }

  function endsValue(token) {
    if (!token) return false;
    return token.t === "num" || token.t === "rp" || token.t === "fact" ||
      token.t === "pct" || (token.t === "id" && !FUNC_NAMES[token.v]);
  }

  function startsValue(token) {
    if (!token) return false;
    return token.t === "num" || token.t === "lp" || token.t === "id";
  }

  function insertImplicit(tokens) {
    var out = [];
    for (var i = 0; i < tokens.length; i += 1) {
      if (i > 0 && endsValue(tokens[i - 1]) && startsValue(tokens[i])) {
        out.push({ t: "op", v: "*" });
      }
      out.push(tokens[i]);
    }
    return out;
  }

  function makeParser(tokens) {
    var pos = 0;

    function peek() { return tokens[pos]; }
    function take() { return tokens[pos++]; }
    function isOp(token, value) { return token && token.t === "op" && token.v === value; }

    function parseExpression() {
      var node = parseTerm();
      while (isOp(peek(), "+") || isOp(peek(), "-")) {
        var op = take().v;
        node = { t: op, a: node, b: parseTerm() };
      }
      return node;
    }

    function parseTerm() {
      var node = parseUnary();
      while (isOp(peek(), "*") || isOp(peek(), "/")) {
        var op = take().v;
        node = { t: op, a: node, b: parseUnary() };
      }
      return node;
    }

    function parseUnary() {
      if (isOp(peek(), "+")) { take(); return parseUnary(); }
      if (isOp(peek(), "-")) { take(); return { t: "neg", a: parseUnary() }; }
      return parsePower();
    }

    function parsePower() {
      var node = parsePostfix();
      if (isOp(peek(), "^")) {
        take();
        node = { t: "^", a: node, b: parseUnary() };
      }
      return node;
    }

    function parsePostfix() {
      var node = parsePrimary();
      while (peek() && (peek().t === "fact" || peek().t === "pct")) {
        node = { t: take().t, a: node };
      }
      return node;
    }

    function parsePrimary() {
      var token = peek();
      if (!token) throw new Error("The expression is unfinished.");

      if (token.t === "num") { take(); return { t: "num", v: token.v }; }

      if (token.t === "lp") {
        take();
        var inner = parseExpression();
        if (!peek() || peek().t !== "rp") throw new Error("Add a closing bracket.");
        take();
        return inner;
      }

      if (token.t === "id") {
        take();
        if (FUNC_NAMES[token.v]) {
          var args = [];
          if (peek() && peek().t === "lp") {
            take();
            if (peek() && peek().t !== "rp") {
              args.push(parseExpression());
              while (peek() && peek().t === "comma") { take(); args.push(parseExpression()); }
            }
            if (!peek() || peek().t !== "rp") throw new Error("Add a closing bracket.");
            take();
          } else {
            args.push(parseUnary());
          }
          return { t: "call", name: token.v, args: args };
        }
        if (token.v === "x") return { t: "var" };
        if (token.v === "pi") return { t: "num", v: Math.PI };
        if (token.v === "e") return { t: "num", v: Math.E };
        if (token.v === "tau") return { t: "num", v: Math.PI * 2 };
        throw new Error("Unknown name “" + token.v + "”.");
      }

      throw new Error("Check the expression.");
    }

    var ast = parseExpression();
    if (pos < tokens.length) throw new Error("Check the expression.");
    return ast;
  }

  function hasVariable(node) {
    if (!node) return false;
    if (node.t === "var") return true;
    if (node.a && hasVariable(node.a)) return true;
    if (node.b && hasVariable(node.b)) return true;
    if (node.args) {
      for (var i = 0; i < node.args.length; i += 1) {
        if (hasVariable(node.args[i])) return true;
      }
    }
    return false;
  }

  function evalNode(node, x, funcs) {
    switch (node.t) {
      case "num": return node.v;
      case "var": return x;
      case "neg": return -evalNode(node.a, x, funcs);
      case "+": return evalNode(node.a, x, funcs) + evalNode(node.b, x, funcs);
      case "-": return evalNode(node.a, x, funcs) - evalNode(node.b, x, funcs);
      case "*": return evalNode(node.a, x, funcs) * evalNode(node.b, x, funcs);
      case "/": return evalNode(node.a, x, funcs) / evalNode(node.b, x, funcs);
      case "^": return Math.pow(evalNode(node.a, x, funcs), evalNode(node.b, x, funcs));
      case "fact": return funcs.fact(evalNode(node.a, x, funcs));
      case "pct": return evalNode(node.a, x, funcs) / 100;
      case "call":
        var fn = funcs[node.name];
        if (!fn) throw new Error("Unknown function “" + node.name + "”.");
        var args = node.args.map(function (arg) { return evalNode(arg, x, funcs); });
        return fn.apply(null, args);
      default:
        throw new Error("Check the expression.");
    }
  }

  function compile(source, options) {
    var settings = options || {};
    var funcs = makeFuncs(!!settings.degrees);
    try {
      var ast = makeParser(tokenize(source));
      return {
        fn: function (x) {
          try {
            return evalNode(ast, x == null ? 0 : x, funcs);
          } catch (err) {
            return NaN;
          }
        },
        hasX: hasVariable(ast),
        error: ""
      };
    } catch (err) {
      return {
        fn: function () { return NaN; },
        hasX: false,
        error: err && err.message ? err.message : "Check the expression."
      };
    }
  }

  function evaluate(source, x, degrees) {
    var compiled = compile(source, { degrees: degrees });
    if (compiled.error) return { value: NaN, error: compiled.error, hasX: false };
    var value = compiled.fn(x || 0);
    return { value: value, error: "", hasX: compiled.hasX };
  }

  /* ---------- geometry & algebra helpers ---------- */

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) { var t = b; b = a % b; a = t; }
    return a;
  }

  function primeFactors(n) {
    var factors = [];
    var count = 0;
    while (n % 2 === 0) { n /= 2; count += 1; }
    if (count) factors.push([2, count]);
    for (var p = 3; p * p <= n; p += 2) {
      count = 0;
      while (n % p === 0) { n /= p; count += 1; }
      if (count) factors.push([p, count]);
    }
    if (n > 1) factors.push([n, 1]);
    return factors;
  }

  function factorText(n) {
    if (n < 2) return String(n);
    return primeFactors(n).map(function (entry) {
      return entry[1] === 1 ? String(entry[0]) : entry[0] + "^" + entry[1];
    }).join(" × ");
  }

  function divisorCount(n) {
    if (n < 1) return 0;
    return primeFactors(n).reduce(function (total, entry) {
      return total * (entry[1] + 1);
    }, 1);
  }

  function romanize(value) {
    if (value < 1 || value > 3999) throw new Error("Roman numerals run from 1 to 3999.");
    var table = [
      [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"],
      [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
      [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]
    ];
    var out = "";
    table.forEach(function (pair) {
      while (value >= pair[0]) { out += pair[1]; value -= pair[0]; }
    });
    return out;
  }

  function fromRoman(text) {
    var s = String(text || "").toUpperCase().replace(/\s+/g, "");
    if (!/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(s) || !s) {
      throw new Error("That is not a standard Roman numeral.");
    }
    var values = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    var total = 0;
    for (var i = 0; i < s.length; i += 1) {
      var current = values[s.charAt(i)];
      var next = values[s.charAt(i + 1)] || 0;
      total += current < next ? -current : current;
    }
    return total;
  }

  function toBase(value, base) {
    if (base < 2 || base > 36) throw new Error("Use a base between 2 and 36.");
    return Math.trunc(value).toString(base).toUpperCase();
  }

  function fromBase(text, base) {
    if (base < 2 || base > 36) throw new Error("Use a base between 2 and 36.");
    var clean = String(text || "").trim().toUpperCase();
    if (!clean) throw new Error("Enter a number.");
    if (!/^[0-9A-Z]+$/.test(clean)) throw new Error("Only digits and letters A–Z are allowed.");
    for (var i = 0; i < clean.length; i += 1) {
      if (parseInt(clean.charAt(i), 36) >= base) {
        throw new Error("The digit “" + clean.charAt(i) + "” does not fit base " + base + ".");
      }
    }
    var value = parseInt(clean, base);
    if (!isFinite(value)) throw new Error("That digit does not fit base " + base + ".");
    return value;
  }

  /* ---------- unit tables ---------- */

  var UNIT_LABELS = {
    mm: "millimetre (mm)", cm: "centimetre (cm)", m: "metre (m)", km: "kilometre (km)",
    in: "inch (in)", ft: "foot (ft)", yd: "yard (yd)", mi: "mile (mi)",
    mg: "milligram (mg)", g: "gram (g)", kg: "kilogram (kg)", t: "tonne (t)",
    oz: "ounce (oz)", lb: "pound (lb)", st: "stone (st)",
    mm2: "square millimetre (mm²)", cm2: "square centimetre (cm²)", m2: "square metre (m²)",
    km2: "square kilometre (km²)", in2: "square inch (in²)", ft2: "square foot (ft²)",
    yd2: "square yard (yd²)", acre: "acre", ha: "hectare (ha)",
    mL: "millilitre (mL)", L: "litre (L)", m3: "cubic metre (m³)", cm3: "cubic centimetre (cm³)",
    in3: "cubic inch (in³)", ft3: "cubic foot (ft³)", cup: "cup", pint: "pint", gal: "gallon",
    mps: "metre/second (m/s)", kph: "kilometre/hour (km/h)", mph: "mile/hour (mph)",
    knot: "knot", fps: "foot/second (ft/s)",
    s: "second (s)", min: "minute (min)", h: "hour (h)", day: "day", week: "week", year: "year",
    B: "byte (B)", KB: "kilobyte (KB)", MB: "megabyte (MB)", GB: "gigabyte (GB)", TB: "terabyte (TB)",
    J: "joule (J)", kJ: "kilojoule (kJ)", cal: "calorie (cal)", kcal: "kilocalorie (kcal)",
    Wh: "watt-hour (Wh)", kWh: "kilowatt-hour (kWh)",
    C: "Celsius (°C)", F: "Fahrenheit (°F)", K: "Kelvin (K)"
  };

  var UNITS = {
    length: {
      label: "Length", base: "m", defaults: ["m", "ft"],
      units: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 }
    },
    mass: {
      label: "Mass", base: "kg", defaults: ["kg", "lb"],
      units: { mg: 1e-6, g: 0.001, kg: 1, t: 1000, oz: 0.028349523125, lb: 0.45359237, st: 6.35029318 }
    },
    area: {
      label: "Area", base: "m²", defaults: ["m2", "ft2"],
      units: { mm2: 1e-6, cm2: 1e-4, m2: 1, km2: 1e6, in2: 0.00064516, ft2: 0.09290304, yd2: 0.83612736, acre: 4046.8564224, ha: 10000 }
    },
    volume: {
      label: "Volume", base: "L", defaults: ["L", "gal"],
      units: { mL: 0.001, L: 1, m3: 1000, cm3: 0.001, in3: 0.016387064, ft3: 28.316846592, cup: 0.2365882365, pint: 0.473176473, gal: 3.785411784 }
    },
    speed: {
      label: "Speed", base: "m/s", defaults: ["kph", "mph"],
      units: { mps: 1, kph: 1 / 3.6, mph: 0.44704, knot: 0.514444444, fps: 0.3048 }
    },
    time: {
      label: "Time", base: "s", defaults: ["h", "min"],
      units: { s: 1, min: 60, h: 3600, day: 86400, week: 604800, year: 31557600 }
    },
    data: {
      label: "Data", base: "B", defaults: ["MB", "GB"],
      units: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 }
    },
    energy: {
      label: "Energy", base: "J", defaults: ["kcal", "kJ"],
      units: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3600000 }
    },
    temperature: {
      label: "Temperature", base: "°C", defaults: ["C", "F"],
      temperature: true,
      units: { C: 1, F: 1, K: 1 }
    }
  };

  function unitCategory(value) {
    return UNITS[value] ? value : "length";
  }

  function unitKeySet(category) {
    return Object.keys(UNITS[unitCategory(category)].units);
  }

  function resolveUnitPair(values) {
    var cat = unitCategory(values.unit_category);
    var defs = UNITS[cat].defaults;
    var keys = unitKeySet(cat);
    var from = keys.indexOf(values.unit_from) >= 0 ? values.unit_from : defs[0];
    var to = keys.indexOf(values.unit_to) >= 0 ? values.unit_to : defs[1];
    return { cat: cat, from: from, to: to };
  }

  function convertTemperature(value, from, to) {
    var celsius = value;
    if (from === "F") celsius = (value - 32) * 5 / 9;
    if (from === "K") celsius = value - 273.15;
    if (to === "F") return celsius * 9 / 5 + 32;
    if (to === "K") return celsius + 273.15;
    return celsius;
  }

  function unitConvert(value, cat, from, to) {
    var table = UNITS[cat];
    if (table.temperature) return convertTemperature(value, from, to);
    var inBase = value * table.units[from];
    return inBase / table.units[to];
  }

  /* ---------- science formulas ---------- */

  var PLANETS = [
    { id: "mercury", label: "Mercury", g: 3.7 },
    { id: "venus", label: "Venus", g: 8.87 },
    { id: "earth", label: "Earth", g: 9.81 },
    { id: "moon", label: "Moon", g: 1.62 },
    { id: "mars", label: "Mars", g: 3.71 },
    { id: "jupiter", label: "Jupiter", g: 24.79 },
    { id: "saturn", label: "Saturn", g: 10.44 },
    { id: "uranus", label: "Uranus", g: 8.69 },
    { id: "neptune", label: "Neptune", g: 11.15 }
  ];

  function planetById(id) {
    for (var i = 0; i < PLANETS.length; i += 1) {
      if (PLANETS[i].id === id) return PLANETS[i];
    }
    return PLANETS[2];
  }

  var FORMULAS = [
    {
      id: "force", label: "Force", expression: "F = m × a",
      fields: [
        { key: "m", label: "Mass", unit: "kg", value: 10 },
        { key: "a", label: "Acceleration", unit: "m/s²", value: 2 }
      ],
      compute: function (v) {
        var force = v.m * v.a;
        return result("Force", fmt(force), [
          row("Mass", fmt(v.m) + " kg"),
          row("Acceleration", fmt(v.a) + " m/s²")
        ], "F = m × a", "N");
      }
    },
    {
      id: "work", label: "Work", expression: "W = F × d",
      fields: [
        { key: "f", label: "Force", unit: "N", value: 20 },
        { key: "d", label: "Distance", unit: "m", value: 5 }
      ],
      compute: function (v) {
        return result("Work", fmt(v.f * v.d), [
          row("Force", fmt(v.f) + " N"),
          row("Distance", fmt(v.d) + " m")
        ], "W = F × d", "J");
      }
    },
    {
      id: "kinetic", label: "Kinetic energy", expression: "KE = ½mv²",
      fields: [
        { key: "m", label: "Mass", unit: "kg", value: 4 },
        { key: "v", label: "Velocity", unit: "m/s", value: 3 }
      ],
      compute: function (v) {
        return result("Kinetic energy", fmt(0.5 * v.m * v.v * v.v), [
          row("Mass", fmt(v.m) + " kg"),
          row("Velocity", fmt(v.v) + " m/s")
        ], "KE = ½ × m × v²", "J");
      }
    },
    {
      id: "gpe", label: "Gravitational PE", expression: "PE = mgh",
      fields: [
        { key: "m", label: "Mass", unit: "kg", value: 5 },
        { key: "h", label: "Height", unit: "m", value: 10 },
        { key: "g", label: "Gravity", unit: "m/s²", value: 9.81 }
      ],
      compute: function (v) {
        return result("Gravitational PE", fmt(v.m * v.g * v.h), [
          row("Mass", fmt(v.m) + " kg"),
          row("Height", fmt(v.h) + " m"),
          row("Gravity", fmt(v.g) + " m/s²")
        ], "PE = m × g × h", "J");
      }
    },
    {
      id: "power", label: "Power", expression: "P = W / t",
      fields: [
        { key: "w", label: "Work", unit: "J", value: 600 },
        { key: "t", label: "Time", unit: "s", value: 4 }
      ],
      compute: function (v) {
        if (!v.t) throw new Error("Time cannot be zero.");
        return result("Power", fmt(v.w / v.t), [
          row("Work", fmt(v.w) + " J"),
          row("Time", fmt(v.t) + " s")
        ], "P = W / t", "W");
      }
    },
    {
      id: "momentum", label: "Momentum", expression: "p = mv",
      fields: [
        { key: "m", label: "Mass", unit: "kg", value: 6 },
        { key: "v", label: "Velocity", unit: "m/s", value: 4 }
      ],
      compute: function (v) {
        return result("Momentum", fmt(v.m * v.v), [
          row("Mass", fmt(v.m) + " kg"),
          row("Velocity", fmt(v.v) + " m/s")
        ], "p = m × v", "kg·m/s");
      }
    },
    {
      id: "ohm", label: "Ohm’s law", expression: "V = IR",
      fields: [
        { key: "i", label: "Current", unit: "A", value: 2 },
        { key: "r", label: "Resistance", unit: "Ω", value: 12 }
      ],
      compute: function (v) {
        return result("Voltage", fmt(v.i * v.r), [
          row("Current", fmt(v.i) + " A"),
          row("Resistance", fmt(v.r) + " Ω"),
          row("Power", fmt(v.i * v.i * v.r) + " W")
        ], "V = I × R", "V");
      }
    },
    {
      id: "elecpower", label: "Electrical power", expression: "P = VI",
      fields: [
        { key: "v", label: "Voltage", unit: "V", value: 12 },
        { key: "i", label: "Current", unit: "A", value: 2 }
      ],
      compute: function (v) {
        return result("Electrical power", fmt(v.v * v.i), [
          row("Voltage", fmt(v.v) + " V"),
          row("Current", fmt(v.i) + " A")
        ], "P = V × I", "W");
      }
    },
    {
      id: "wave", label: "Wave speed", expression: "v = fλ",
      fields: [
        { key: "f", label: "Frequency", unit: "Hz", value: 440 },
        { key: "l", label: "Wavelength", unit: "m", value: 0.78 }
      ],
      compute: function (v) {
        return result("Wave speed", fmt(v.f * v.l), [
          row("Frequency", fmt(v.f) + " Hz"),
          row("Wavelength", fmt(v.l) + " m")
        ], "v = f × λ", "m/s");
      }
    },
    {
      id: "photon", label: "Photon energy", expression: "E = hf",
      fields: [
        { key: "f", label: "Frequency", unit: "Hz", value: 5e14 }
      ],
      compute: function (v) {
        var energy = 6.62607015e-34 * v.f;
        return result("Photon energy", fmt(energy), [
          row("Frequency", fmt(v.f) + " Hz"),
          row("In electronvolts", fmt(energy / 1.602176634e-19) + " eV")
        ], "E = h × f, with h = 6.626 × 10⁻³⁴ J·s", "J");
      }
    },
    {
      id: "density", label: "Density", expression: "ρ = m / V",
      fields: [
        { key: "m", label: "Mass", unit: "kg", value: 2 },
        { key: "v", label: "Volume", unit: "m³", value: 0.5 }
      ],
      compute: function (v) {
        if (!v.v) throw new Error("Volume cannot be zero.");
        return result("Density", fmt(v.m / v.v), [
          row("Mass", fmt(v.m) + " kg"),
          row("Volume", fmt(v.v) + " m³")
        ], "ρ = m / V", "kg/m³");
      }
    },
    {
      id: "gas", label: "Ideal gas law", expression: "PV = nRT",
      fields: [
        { key: "p", label: "Pressure", unit: "Pa", value: 101325 },
        { key: "v", label: "Volume", unit: "L", value: 24.5 },
        { key: "t", label: "Temperature", unit: "K", value: 298 }
      ],
      compute: function (v) {
        if (!v.t) throw new Error("Temperature must be above zero.");
        var moles = (v.p * (v.v / 1000)) / (8.314462618 * v.t);
        return result("Moles of gas", fmt(moles), [
          row("Pressure", fmt(v.p) + " Pa"),
          row("Volume", fmt(v.v) + " L"),
          row("Temperature", fmt(v.t) + " K")
        ], "n = PV / RT, with R = 8.314 J/(mol·K)", "mol");
      }
    },
    {
      id: "molarity", label: "Molarity", expression: "M = n / V",
      fields: [
        { key: "n", label: "Moles", unit: "mol", value: 0.5 },
        { key: "v", label: "Volume", unit: "L", value: 2 }
      ],
      compute: function (v) {
        if (!v.v) throw new Error("Volume cannot be zero.");
        return result("Molarity", fmt(v.n / v.v), [
          row("Moles", fmt(v.n) + " mol"),
          row("Volume", fmt(v.v) + " L")
        ], "M = n / V", "mol/L");
      }
    },
    {
      id: "heat", label: "Specific heat", expression: "q = mcΔT",
      fields: [
        { key: "m", label: "Mass", unit: "kg", value: 1 },
        { key: "c", label: "Specific heat", unit: "J/(kg·K)", value: 4186 },
        { key: "t", label: "Temperature change", unit: "°C", value: 10 }
      ],
      compute: function (v) {
        return result("Heat energy", fmt(v.m * v.c * v.t), [
          row("Mass", fmt(v.m) + " kg"),
          row("Specific heat", fmt(v.c) + " J/(kg·K)"),
          row("Change", fmt(v.t) + " °C")
        ], "q = m × c × ΔT", "J");
      }
    },
    {
      id: "weight", label: "Weight on a planet", expression: "W = mg",
      fields: [
        { key: "m", label: "Mass", unit: "kg", value: 70 },
        { key: "planet", label: "Planet", type: "select", value: "earth",
          options: PLANETS.map(function (p) { return { value: p.id, label: p.label + " (g = " + p.g + ")" }; }) }
      ],
      compute: function (v) {
        var planet = planetById(v.planet);
        return result("Weight", fmt(v.m * planet.g), [
          row("Mass", fmt(v.m) + " kg"),
          row("Gravity", fmt(planet.g) + " m/s²"),
          row("Compare with Earth", fmt(v.m * planet.g / 9.81, 3) + "×")
        ], "W = m × g on " + planet.label, "N");
      }
    },
    {
      id: "escape", label: "Escape velocity", expression: "v = √(2GM/r)",
      fields: [
        { key: "m", label: "Planet mass", unit: "kg", value: 5.972e24 },
        { key: "r", label: "Planet radius", unit: "km", value: 6371 }
      ],
      compute: function (v) {
        var speed = Math.sqrt((2 * 6.6743e-11 * v.m) / (v.r * 1000));
        return result("Escape velocity", fmt(speed), [
          row("Planet mass", fmt(v.m) + " kg"),
          row("Planet radius", fmt(v.r) + " km"),
          row("In km/s", fmt(speed / 1000) + " km/s")
        ], "v = √(2GM/r), with G = 6.674 × 10⁻¹¹", "m/s");
      }
    },
    {
      id: "acceleration", label: "Acceleration", expression: "a = (v − u) / t",
      fields: [
        { key: "u", label: "Initial velocity", unit: "m/s", value: 0 },
        { key: "v", label: "Final velocity", unit: "m/s", value: 20 },
        { key: "t", label: "Time", unit: "s", value: 4 }
      ],
      compute: function (v) {
        if (!v.t) throw new Error("Time cannot be zero.");
        return result("Acceleration", fmt((v.v - v.u) / v.t), [
          row("Change in velocity", fmt(v.v - v.u) + " m/s"),
          row("Time", fmt(v.t) + " s")
        ], "a = (v − u) / t", "m/s²");
      }
    }
  ];

  function formulaById(id) {
    for (var i = 0; i < FORMULAS.length; i += 1) {
      if (FORMULAS[i].id === id) return FORMULAS[i];
    }
    return FORMULAS[0];
  }

  var SCIENCE_DEFINITIONS = [
    { id: "force", label: "Force", definition: "A push or pull that can change an object's motion.", formula: "F = m × a", unit: "newton (N)" },
    { id: "mass", label: "Mass", definition: "A measure of the amount of matter in an object and its resistance to acceleration.", formula: "m = F / a", unit: "kilogram (kg)" },
    { id: "acceleration", label: "Acceleration", definition: "The rate at which velocity changes over time.", formula: "a = Δv / t", unit: "metre per second squared (m/s²)" },
    { id: "work", label: "Work", definition: "Energy transferred when a force moves an object through a distance.", formula: "W = F × d", unit: "joule (J)" },
    { id: "energy", label: "Energy", definition: "The capacity to do work or transfer heat.", formula: "KE = ½mv²", unit: "joule (J)" },
    { id: "power", label: "Power", definition: "The rate at which energy is transferred or work is done.", formula: "P = W / t", unit: "watt (W)" },
    { id: "momentum", label: "Momentum", definition: "The product of an object's mass and velocity.", formula: "p = m × v", unit: "kilogram metre per second (kg·m/s)" },
    { id: "density", label: "Density", definition: "The amount of mass contained in a unit of volume.", formula: "ρ = m / V", unit: "kilogram per cubic metre (kg/m³)" },
    { id: "voltage", label: "Voltage", definition: "The electrical potential difference, or energy transferred per unit charge.", formula: "V = I × R", unit: "volt (V)" },
    { id: "current", label: "Electric current", definition: "The rate at which electric charge flows through a point.", formula: "I = Q / t", unit: "ampere (A)" },
    { id: "resistance", label: "Electrical resistance", definition: "A measure of how strongly a material opposes electric current.", formula: "R = V / I", unit: "ohm (Ω)" },
    { id: "frequency", label: "Frequency", definition: "The number of complete cycles or repeating events per second.", formula: "f = 1 / T", unit: "hertz (Hz)" },
    { id: "wavelength", label: "Wavelength", definition: "The distance between matching points on consecutive waves.", formula: "v = f × λ", unit: "metre (m)" },
    { id: "temperature", label: "Temperature", definition: "A measure related to the average kinetic energy of particles in a substance.", formula: "K = °C + 273.15", unit: "kelvin (K)" }
  ];

  /* ---------- periodic table data (from the workbook) ---------- */

  var ELEMENTS = [[1,"Hydrogen","H","Hydrogen-1",1,0,6,2],[2,"Helium","He","Helium-4",4,1,8,2],[3,"Lithium","Li","Lithium-7",7,3,8,4],[4,"Beryllium","Be","Beryllium-9",9,5,10,5],[5,"Boron","B","Boron-11",11,5,14,6],[6,"Carbon","C","Carbon-12",12,2,16,10],[7,"Nitrogen","N","Nitrogen-14",14,3,18,10],[8,"Oxygen","O","Oxygen-16",16,4,20,10],[9,"Fluorine","F","Fluorine-19",19,5,22,10],[10,"Neon","Ne","Neon-20",20,5,24,10],[11,"Sodium","Na","Sodium-23",23,7,26,12],[12,"Magnesium","Mg","Magnesium-24",24,7,28,13],[13,"Aluminum","Al","Aluminum-27",27,8,30,14],[14,"Silicon","Si","Silicon-28",28,8,32,18],[15,"Phosphorus","P","Phosphorus-31",31,10,34,18],[16,"Sulfur","S","Sulfur-32",32,10,36,18],[17,"Chlorine","Cl","Chlorine-35",35,11,38,18],[18,"Argon","Ar","Argon-40",40,11,40,18],[19,"Potassium","K","Potassium-39",39,14,42,20],[20,"Calcium","Ca","Calcium-40",40,14,44,21],[21,"Scandium","Sc","Scandium-45",45,15,46,22],[22,"Titanium","Ti","Titanium-48",48,16,48,23],[23,"Vanadium","V","Vanadium-51",51,17,50,24],[24,"Chromium","Cr","Chromium-52",52,18,52,25],[25,"Manganese","Mn","Manganese-55",55,19,54,26],[26,"Iron","Fe","Iron-56",56,20,56,27],[27,"Cobalt","Co","Cobalt-59",59,21,58,28],[28,"Nickel","Ni","Nickel-58",58,20,60,29],[29,"Copper","Cu","Copper-63",63,23,62,30],[30,"Zinc","Zn","Zinc-64",64,24,64,31],[31,"Gallium","Ga","Gallium-69",69,25,66,32],[32,"Germanium","Ge","Germanium-74",74,26,68,36],[33,"Arsenic","As","Arsenic-75",75,27,70,36],[34,"Selenium","Se","Selenium-80",80,30,72,36],[35,"Bromine","Br","Bromine-79",79,31,74,36],[36,"Krypton","Kr","Krypton-84",84,33,76,36],[37,"Rubidium","Rb","Rubidium-85",85,34,78,38],[38,"Strontium","Sr","Strontium-88",88,35,80,39],[39,"Yttrium","Y","Yttrium-89",89,37,82,40],[40,"Zirconium","Zr","Zirconium-90",90,38,84,41],[41,"Niobium","Nb","Niobium-93",93,40,86,42],[42,"Molybdenum","Mo","Molybdenum-98",98,41,88,43],[43,"Technetium","Tc","Technetium-97*",97,42,90,44],[44,"Ruthenium","Ru","Ruthenium-102",102,43,92,45],[45,"Rhodium","Rh","Rhodium-103",103,44,94,46],[46,"Palladium","Pd","Palladium-106",106,45,96,47],[47,"Silver","Ag","Silver-107",107,46,98,48],[48,"Cadmium","Cd","Cadmium-114",114,47,100,49],[49,"Indium","In","Indium-115",115,48,102,50],[50,"Tin","Sn","Tin-120",120,49,104,54],[51,"Antimony","Sb","Antimony-121",121,52,106,54],[52,"Tellurium","Te","Tellurium-130",130,53,108,54],[53,"Iodine","I","Iodine-127",127,55,110,54],[54,"Xenon","Xe","Xenon-132",132,54,112,54],[55,"Cesium","Cs","Cesium-133",133,57,114,56],[56,"Barium","Ba","Barium-138",138,58,116,57],[57,"Lanthanum","La","Lanthanum-139",139,59,118,58],[58,"Cerium","Ce","Cerium-140",140,61,120,59],[59,"Praseodymium","Pr","Praseodymium-141",141,62,122,60],[60,"Neodymium","Nd","Neodymium-142",142,64,124,61],[61,"Promethium","Pm","Promethium-145*",145,65,126,62],[62,"Samarium","Sm","Samarium-152",152,66,128,63],[63,"Europium","Eu","Europium-153",153,67,130,64],[64,"Gadolinium","Gd","Gadolinium-158",158,68,132,65],[65,"Terbium","Tb","Terbium-159",159,70,134,66],[66,"Dysprosium","Dy","Dysprosium-164",164,72,136,67],[67,"Holmium","Ho","Holmium-165",165,73,138,68],[68,"Erbium","Er","Erbium-166",166,75,140,69],[69,"Thulium","Tm","Thulium-169",169,76,142,70],[70,"Ytterbium","Yb","Ytterbium-174",174,78,144,71],[71,"Lutetium","Lu","Lutetium-175",175,79,146,72],[72,"Hafnium","Hf","Hafnium-180",180,81,148,73],[73,"Tantalum","Ta","Tantalum-181",181,82,150,74],[74,"Tungsten","W","Tungsten-184",184,84,152,75],[75,"Rhenium","Re","Rhenium-187",187,85,154,76],[76,"Osmium","Os","Osmium-192",192,85,156,77],[77,"Iridium","Ir","Iridium-193",193,87,158,78],[78,"Platinum","Pt","Platinum-195",195,88,160,79],[79,"Gold","Au","Gold-197",197,90,162,80],[80,"Mercury","Hg","Mercury-202",202,91,164,81],[81,"Thallium","Tl","Thallium-205",205,95,166,82],[82,"Lead","Pb","Lead-208",208,96,168,86],[83,"Bismuth","Bi","Bismuth-209",209,99,170,86],[84,"Polonium","Po","Polonium-209*",209,104,172,86],[85,"Astatine","At","Astatine-210*",210,106,174,86],[86,"Radon","Rn","Radon-222*",222,107,176,86],[87,"Francium","Fr","Francium-223*",223,110,178,88],[88,"Radium","Ra","Radium-226*",226,114,180,89],[89,"Actinium","Ac","Actinium-227*",227,117,182,90],[90,"Thorium","Th","Thorium-232",232,119,184,91],[91,"Protactinium","Pa","Protactinium-231",231,121,186,92],[92,"Uranium","U","Uranium-238",238,123,188,93],[93,"Neptunium","Np","Neptunium-237*",237,126,190,94],[94,"Plutonium","Pu","Plutonium-244*",244,127,192,95],[95,"Americium","Am","Americium-243*",243,128,194,96],[96,"Curium","Cm","Curium-247*",247,131,196,97],[97,"Berkelium","Bk","Berkelium-247*",247,134,198,98],[98,"Californium","Cf","Californium-251*",251,137,200,99],[99,"Einsteinium","Es","Einsteinium-252*",252,138,202,100],[100,"Fermium","Fm","Fermium-257*",257,141,204,101],[101,"Mendelevium","Md","Mendelevium-258*",258,144,206,102],[102,"Nobelium","No","Nobelium-259*",259,146,208,103],[103,"Lawrencium","Lr","Lawrencium-266*",266,147,210,104],[104,"Rutherfordium","Rf","Rutherfordium-267*",267,149,212,105],[105,"Dubnium","Db","Dubnium-268*",268,150,214,106],[106,"Seaborgium","Sg","Seaborgium-269*",269,152,216,107],[107,"Bohrium","Bh","Bohrium-270*",270,153,218,108],[108,"Hassium","Hs","Hassium-269*",269,155,220,109],[109,"Meitnerium","Mt","Meitnerium-278*",278,156,222,110],[110,"Darmstadtium","Ds","Darmstadtium-281*",281,157,224,111],[111,"Roentgenium","Rg","Roentgenium-282*",282,159,226,112],[112,"Copernicium","Cn","Copernicium-285*",285,161,228,113],[113,"Nihonium","Nh","Nihonium-286*",286,163,230,114],[114,"Flerovium","Fl","Flerovium-289*",289,166,232,115],[115,"Moscovium","Mc","Moscovium-290*",290,168,234,116],[116,"Livermorium","Lv","Livermorium-293*",293,170,236,117],[117,"Tennessine","Ts","Tennessine-294*",294,173,238,118],[118,"Oganesson","Og","Oganesson-294*",294,176,240,118]];

  function elementQuery(text) {
    var q = String(text || "").trim().toLowerCase();
    if (!q) return null;
    var exact = ELEMENTS.filter(function (el) {
      return String(el[0]) === q || el[1].toLowerCase() === q || el[2].toLowerCase() === q;
    });
    if (exact.length) return exact[0];
    var partial = ELEMENTS.filter(function (el) {
      return el[1].toLowerCase().indexOf(q) === 0 || el[2].toLowerCase().indexOf(q) === 0;
    });
    return partial.length ? partial[0] : null;
  }

  /* ---------- tool definitions ---------- */

  var CATEGORIES = [
    { id: "graph", label: "Graph" },
    { id: "algebra", label: "Algebra" },
    { id: "geometry", label: "Geometry" },
    { id: "stats", label: "Stats" },
    { id: "convert", label: "Convert" },
    { id: "science", label: "Science" }
  ];

  var TOOLS = [
    /* ---------- algebra ---------- */
    {
      id: "quadratic", cat: "algebra", label: "Quadratic solver",
      intro: "y = ax² + bx + c",
      fields: [
        { key: "a", label: "a", value: 1 },
        { key: "b", label: "b", value: -2 },
        { key: "c", label: "c", value: -3 }
      ],
      compute: function (v) {
        var a = need(v.a, "a");
        var b = need(v.b, "b");
        var c = need(v.c, "c");
        if (a === 0) {
          if (b === 0) throw new Error("With a = 0 and b = 0 there is no equation to solve.");
          var lineRoot = -c / b;
          return result("Root", "x = " + fmt(lineRoot), [
            row("Equation", "y = " + fmt(b) + "x + " + fmt(c)),
            row("Note", "a = 0, so this is a straight line.")
          ]);
        }
        var disc = b * b - 4 * a * c;
        var vertexX = -b / (2 * a);
        var vertexY = a * vertexX * vertexX + b * vertexX + c;
        var roots;
        if (disc > 0) {
          var rootA = (-b + Math.sqrt(disc)) / (2 * a);
          var rootB = (-b - Math.sqrt(disc)) / (2 * a);
          roots = "x = " + fmt(rootA, 4) + " and " + fmt(rootB, 4);
        } else if (Math.abs(disc) < 1e-12) {
          roots = "x = " + fmt(vertexX, 4) + " (double root)";
        } else {
          var real = -b / (2 * a);
          var imag = Math.sqrt(-disc) / (2 * a);
          roots = "x = " + fmt(real, 3) + " ± " + fmt(Math.abs(imag), 3) + "i";
        }
        return result("Roots", roots, [
          row("Discriminant", fmt(disc, 6)),
          row("Vertex", "(" + fmt(vertexX, 3) + ", " + fmt(vertexY, 3) + ")"),
          row("Axis of symmetry", "x = " + fmt(vertexX, 3)),
          row("Y-intercept", fmt(c, 4)),
          row("Direction", a > 0 ? "Opens upwards" : "Opens downwards")
        ], disc > 0 ? "Two real roots." : disc === 0 ? "One repeated real root." : "No real roots — the parabola misses the x-axis.");
      }
    },
    {
      id: "linear", cat: "algebra", label: "Line from two points",
      intro: "Slope, equation, midpoint and distance",
      fields: [
        { key: "x1", label: "x₁", value: -2 },
        { key: "y1", label: "y₁", value: -1 },
        { key: "x2", label: "x₂", value: 4 },
        { key: "y2", label: "y₂", value: 5 }
      ],
      compute: function (v) {
        var x1 = need(v.x1, "x₁"); var y1 = need(v.y1, "y₁");
        var x2 = need(v.x2, "x₂"); var y2 = need(v.y2, "y₂");
        var dx = x2 - x1;
        var dy = y2 - y1;
        var midX = (x1 + x2) / 2;
        var midY = (y1 + y2) / 2;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (Math.abs(dx) < 1e-12) {
          return result("Equation", "x = " + fmt(x1), [
            row("Slope", "Undefined (vertical)"),
            row("Midpoint", "(" + fmt(midX, 3) + ", " + fmt(midY, 3) + ")"),
            row("Distance", fmt(dist))
          ], "A vertical line has no y-intercept form.");
        }
        var m = dy / dx;
        var b = y1 - m * x1;
        var equation = "y = " + fmt(m, 4) + "x " + (b >= 0 ? "+ " : "− ") + fmt(Math.abs(b), 4);
        return result("Equation", equation, [
          row("Slope", fmt(m, 5)),
          row("Y-intercept", fmt(b, 5)),
          row("Midpoint", "(" + fmt(midX, 3) + ", " + fmt(midY, 3) + ")"),
          row("Distance", fmt(dist))
        ], "Rise over run: (y₂ − y₁) / (x₂ − x₁).");
      }
    },
    {
      id: "exponential", cat: "algebra", label: "Exponential function",
      intro: "y = a · bˣ + c",
      fields: [
        { key: "a", label: "a", value: 2 },
        { key: "b", label: "b (base)", value: 3 },
        { key: "c", label: "c", value: 0 },
        { key: "x", label: "x", value: 2 }
      ],
      compute: function (v) {
        var a = need(v.a, "a"); var b = need(v.b, "b");
        var c = need(v.c, "c"); var x = need(v.x, "x");
        if (b <= 0) throw new Error("The base b must be positive.");
        var y = a * Math.pow(b, x) + c;
        var trend = b > 1 ? "Exponential growth" : b === 1 ? "Constant" : "Exponential decay";
        return result("y", fmt(y), [
          row("Y-intercept", fmt(a + c)),
          row("At x = 0", fmt(a + c)),
          row("Trend", trend),
          row("Doubling/halving", b > 1 ? "Doubles every " + fmt(Math.log(2) / Math.log(b), 3) + " in x" : b < 1 ? "Halves every " + fmt(Math.log(0.5) / Math.log(b), 3) + " in x" : "Never changes")
        ], "Plug x into y = a · bˣ + c.");
      }
    },
    {
      id: "factors", cat: "algebra", label: "Factors & primes",
      intro: "Prime test, factorisation and divisors",
      fields: [
        { key: "n", label: "Whole number", value: 84, min: 0, step: 1 }
      ],
      compute: function (v) {
        var n = integer(v.n, "The number", 0);
        if (n > 1000000000) throw new Error("Keep the number below one billion.");
        var isPrime = n >= 2 && primeFactors(n).length === 1 && primeFactors(n)[0][1] === 1;
        var divisorTotal = divisorCount(n);
        var type = n < 2 ? "Neither prime nor composite" : isPrime ? "Prime" : "Composite";
        var rows = [
          row("Prime factorisation", n < 2 ? "—" : factorText(n)),
          row("Number of divisors", String(divisorTotal)),
          row("Type", type)
        ];
        if (n >= 2) rows.push(row("Divisor sum", fmt(primeFactors(n).reduce(function (sum, entry) {
          var p = entry[0]; var k = entry[1];
          return sum * ((Math.pow(p, k + 1) - 1) / (p - 1));
        }, 1))));
        if (isPrime && Math.log2(n + 1) % 1 === 0) {
          rows.push(row("Special", "Mersenne prime: 2^" + Math.log2(n + 1) + " − 1"));
        }
        return result("Classification", type, rows, "A prime has exactly two divisors: 1 and itself.");
      }
    },
    {
      id: "radicals", cat: "algebra", label: "Radicals",
      intro: "Simplify a root",
      fields: [
        { key: "coef", label: "Coefficient", value: 1 },
        { key: "index", label: "Index", value: 2, min: 2, step: 1 },
        { key: "rad", label: "Radicand", value: 50 }
      ],
      compute: function (v) {
        var coef = need(v.coef, "the coefficient");
        var index = integer(v.index, "The index", 2);
        var rad = need(v.rad, "the radicand");
        if (rad < 0 && index % 2 === 0) throw new Error("An even root of a negative number is not real.");
        var sign = rad < 0 ? -1 : 1;
        var inside = Math.abs(rad);
        var outside = coef;
        if (Number.isInteger(inside)) {
          for (var p = 2; Math.pow(p, index) <= inside; p += 1) {
            var power = Math.pow(p, index);
            while (inside % power === 0) {
              outside *= p;
              inside /= power;
            }
          }
        }
        var decimal = coef * (rad < 0 ? -Math.pow(-rad, 1 / index) : Math.pow(rad, 1 / index));
        var symbol = index === 2 ? "√" : index === 3 ? "∛" : index + "√";
        var simplified;
        if (Number.isInteger(inside) && inside !== 1) {
          simplified = (outside === 1 ? "" : fmt(outside)) + symbol + inside;
        } else if (inside === 1) {
          simplified = fmt(outside);
        } else {
          simplified = fmt(decimal);
        }
        if (sign < 0 && Number.isInteger(inside)) simplified = "−" + simplified;
        return result("Simplified", simplified, [
          row("Decimal", fmt(decimal, 6)),
          row("Index", String(index)),
          row("Radicand", fmt(rad))
        ], "Pull out the largest perfect " + index + (index === 2 ? "nd" : index === 3 ? "rd" : "th") + " power.");
      }
    },
    {
      id: "system", cat: "algebra", label: "2 × 2 system",
      intro: "a₁x + b₁y = c₁ and a₂x + b₂y = c₂",
      fields: [
        { key: "a1", label: "a₁", value: 2 }, { key: "b1", label: "b₁", value: 1 }, { key: "c1", label: "c₁", value: 5 },
        { key: "a2", label: "a₂", value: 1 }, { key: "b2", label: "b₂", value: -1 }, { key: "c2", label: "c₂", value: 1 }
      ],
      compute: function (v) {
        var a1 = need(v.a1, "a₁"); var b1 = need(v.b1, "b₁"); var c1 = need(v.c1, "c₁");
        var a2 = need(v.a2, "a₂"); var b2 = need(v.b2, "b₂"); var c2 = need(v.c2, "c₂");
        var det = a1 * b2 - a2 * b1;
        if (Math.abs(det) < 1e-12) {
          throw new Error("The lines are parallel or identical — there is no single solution.");
        }
        var x = (c1 * b2 - c2 * b1) / det;
        var y = (a1 * c2 - a2 * c1) / det;
        return result("Solution", "(" + fmt(x, 4) + ", " + fmt(y, 4) + ")", [
          row("x", fmt(x, 5)),
          row("y", fmt(y, 5)),
          row("Determinant", fmt(det, 5))
        ], "Solved by elimination.");
      }
    },

    /* ---------- geometry ---------- */
    {
      id: "circle", cat: "geometry", label: "Circle",
      intro: "Radius in, area and circumference out",
      fields: [{ key: "r", label: "Radius", value: 5 }],
      compute: function (v) {
        var r = need(v.r, "the radius");
        if (r < 0) throw new Error("A radius cannot be negative.");
        return result("Area", fmt(Math.PI * r * r), [
          row("Circumference", fmt(2 * Math.PI * r)),
          row("Diameter", fmt(2 * r)),
          row("Area", fmt(Math.PI * r * r))
        ], "A = πr², C = 2πr.");
      }
    },
    {
      id: "rectangle", cat: "geometry", label: "Rectangle",
      intro: "Width and height",
      fields: [
        { key: "w", label: "Width", value: 6 },
        { key: "h", label: "Height", value: 4 }
      ],
      compute: function (v) {
        var w = need(v.w, "the width"); var h = need(v.h, "the height");
        if (w < 0 || h < 0) throw new Error("Lengths cannot be negative.");
        return result("Area", fmt(w * h), [
          row("Perimeter", fmt(2 * w + 2 * h)),
          row("Diagonal", fmt(Math.sqrt(w * w + h * h))),
          row("Area", fmt(w * h))
        ], "A = wh, P = 2w + 2h.");
      }
    },
    {
      id: "triangle", cat: "geometry", label: "Triangle (3 sides)",
      intro: "Heron’s formula plus all three angles",
      fields: [
        { key: "a", label: "Side a", value: 3 },
        { key: "b", label: "Side b", value: 4 },
        { key: "c", label: "Side c", value: 5 }
      ],
      compute: function (v) {
        var a = need(v.a, "side a"); var b = need(v.b, "side b"); var c = need(v.c, "side c");
        if (a <= 0 || b <= 0 || c <= 0) throw new Error("Sides need to be positive.");
        if (a + b <= c || a + c <= b || b + c <= a) throw new Error("Those sides cannot make a triangle.");
        var s = (a + b + c) / 2;
        var area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
        function angle(opposite, x, y) {
          var cos = (x * x + y * y - opposite * opposite) / (2 * x * y);
          return Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
        }
        return result("Area", fmt(area), [
          row("Perimeter", fmt(a + b + c)),
          row("Semiperimeter", fmt(s)),
          row("Angles", fmt(angle(a, b, c), 2) + "°, " + fmt(angle(b, a, c), 2) + "°, " + fmt(angle(c, a, b), 2) + "°"),
          row("Height to a", fmt(2 * area / a))
        ], "A = √(s(s − a)(s − b)(s − c)).");
      }
    },
    {
      id: "trapezoid", cat: "geometry", label: "Trapezoid",
      intro: "Two parallel sides and a height",
      fields: [
        { key: "a", label: "Base a", value: 6 },
        { key: "b", label: "Base b", value: 4 },
        { key: "h", label: "Height", value: 3 }
      ],
      compute: function (v) {
        var a = need(v.a, "base a"); var b = need(v.b, "base b"); var h = need(v.h, "the height");
        if (a <= 0 || b <= 0 || h <= 0) throw new Error("Lengths need to be positive.");
        return result("Area", fmt((a + b) / 2 * h), [
          row("Median", fmt((a + b) / 2)),
          row("Area", fmt((a + b) / 2 * h)),
          row("Parallelogram check", fmt(Math.abs(a - b)) + " difference between bases")
        ], "A = ½(a + b)h.");
      }
    },
    {
      id: "polygon", cat: "geometry", label: "Regular polygon",
      intro: "n sides of length s",
      fields: [
        { key: "n", label: "Sides", value: 6, min: 3, step: 1 },
        { key: "s", label: "Side length", value: 4 }
      ],
      compute: function (v) {
        var n = integer(v.n, "The number of sides", 3);
        var s = need(v.s, "the side length");
        if (s <= 0) throw new Error("The side length needs to be positive.");
        var apothem = s / (2 * Math.tan(Math.PI / n));
        var area = (n * s * apothem) / 2;
        return result("Area", fmt(area), [
          row("Perimeter", fmt(n * s)),
          row("Apothem", fmt(apothem)),
          row("Interior angle", fmt((n - 2) * 180 / n, 2) + "°"),
          row("Exterior angle", fmt(360 / n, 2) + "°")
        ], "A = ½ × perimeter × apothem.");
      }
    },
    {
      id: "prism", cat: "geometry", label: "Rectangular prism",
      intro: "Length, width and height",
      fields: [
        { key: "l", label: "Length", value: 4 },
        { key: "w", label: "Width", value: 3 },
        { key: "h", label: "Height", value: 2 }
      ],
      compute: function (v) {
        var l = need(v.l, "the length"); var w = need(v.w, "the width"); var h = need(v.h, "the height");
        if (l <= 0 || w <= 0 || h <= 0) throw new Error("Lengths need to be positive.");
        return result("Volume", fmt(l * w * h), [
          row("Surface area", fmt(2 * (l * w + l * h + w * h))),
          row("Space diagonal", fmt(Math.sqrt(l * l + w * w + h * h))),
          row("Volume", fmt(l * w * h))
        ], "V = lwh, SA = 2(lw + lh + wh).");
      }
    },
    {
      id: "cylinder", cat: "geometry", label: "Cylinder",
      intro: "Radius and height",
      fields: [
        { key: "r", label: "Radius", value: 3 },
        { key: "h", label: "Height", value: 5 }
      ],
      compute: function (v) {
        var r = need(v.r, "the radius"); var h = need(v.h, "the height");
        if (r < 0 || h < 0) throw new Error("Lengths cannot be negative.");
        return result("Volume", fmt(Math.PI * r * r * h), [
          row("Lateral area", fmt(2 * Math.PI * r * h)),
          row("Total surface area", fmt(2 * Math.PI * r * (r + h))),
          row("Base area", fmt(Math.PI * r * r))
        ], "V = πr²h, SA = 2πr(r + h).");
      }
    },
    {
      id: "sphere", cat: "geometry", label: "Sphere",
      intro: "Radius only",
      fields: [{ key: "r", label: "Radius", value: 3 }],
      compute: function (v) {
        var r = need(v.r, "the radius");
        if (r < 0) throw new Error("A radius cannot be negative.");
        return result("Volume", fmt(4 / 3 * Math.PI * r * r * r), [
          row("Surface area", fmt(4 * Math.PI * r * r)),
          row("Diameter", fmt(2 * r)),
          row("Great circle area", fmt(Math.PI * r * r))
        ], "V = 4/3 πr³, SA = 4πr².");
      }
    },
    {
      id: "cone", cat: "geometry", label: "Cone",
      intro: "Radius and height",
      fields: [
        { key: "r", label: "Radius", value: 3 },
        { key: "h", label: "Height", value: 4 }
      ],
      compute: function (v) {
        var r = need(v.r, "the radius"); var h = need(v.h, "the height");
        if (r < 0 || h < 0) throw new Error("Lengths cannot be negative.");
        var slant = Math.sqrt(r * r + h * h);
        return result("Volume", fmt(Math.PI * r * r * h / 3), [
          row("Slant height", fmt(slant)),
          row("Lateral area", fmt(Math.PI * r * slant)),
          row("Total surface area", fmt(Math.PI * r * (r + slant)))
        ], "V = ⅓πr²h, SA = πr(r + l).");
      }
    },
    {
      id: "pyramid", cat: "geometry", label: "Square pyramid",
      intro: "Base side and height",
      fields: [
        { key: "a", label: "Base side", value: 4 },
        { key: "h", label: "Height", value: 3 }
      ],
      compute: function (v) {
        var a = need(v.a, "the base side"); var h = need(v.h, "the height");
        if (a <= 0 || h <= 0) throw new Error("Lengths need to be positive.");
        var slant = Math.sqrt(h * h + (a / 2) * (a / 2));
        return result("Volume", fmt(a * a * h / 3), [
          row("Slant height", fmt(slant)),
          row("Lateral area", fmt(2 * a * slant)),
          row("Total surface area", fmt(a * a + 2 * a * slant))
        ], "V = ⅓a²h, SA = a² + 2al.");
      }
    },
    {
      id: "pythagoras", cat: "geometry", label: "Pythagorean theorem",
      intro: "Leave one side blank to solve for it",
      fields: [
        { key: "a", label: "Leg a", value: 3 },
        { key: "b", label: "Leg b", value: 4 },
        { key: "c", label: "Hypotenuse c", value: "" }
      ],
      compute: function (v) {
        var raw = [v.a, v.b, v.c];
        var filled = raw.filter(function (x) { return String(x == null ? "" : x).trim() !== ""; });
        if (filled.length < 2) throw new Error("Fill in any two sides.");
        var a = num(v.a); var b = num(v.b); var c = num(v.c);
        var solved = "";
        if (String(v.c || "").trim() === "") {
          if (!(a > 0) || !(b > 0)) throw new Error("Legs need to be positive.");
          c = Math.sqrt(a * a + b * b);
          solved = "c";
        } else if (String(v.a || "").trim() === "") {
          if (!(c > 0) || !(b > 0) || c <= b) throw new Error("The hypotenuse must be longer than the leg.");
          a = Math.sqrt(c * c - b * b);
          solved = "a";
        } else if (String(v.b || "").trim() === "") {
          if (!(c > 0) || !(a > 0) || c <= a) throw new Error("The hypotenuse must be longer than the leg.");
          b = Math.sqrt(c * c - a * a);
          solved = "b";
        } else {
          if (!(a > 0) || !(b > 0) || !(c > 0)) throw new Error("Sides need to be positive.");
          if (Math.abs(a * a + b * b - c * c) > 1e-6 * Math.max(1, c * c)) {
            throw new Error("Those sides do not make a right triangle.");
          }
          solved = "check";
        }
        if (solved !== "check") {
          return result("Solved " + solved, solved + " = " + fmt(solved === "a" ? a : solved === "b" ? b : c), [
            row("a", fmt(a)), row("b", fmt(b)), row("c", fmt(c)),
            row("Area", fmt(0.5 * a * b)),
            row("Perimeter", fmt(a + b + c)),
            row("Other leg", fmt(Math.sqrt(Math.max(0, c * c - (solved === "a" ? b * b : a * a)))))
          ], "a² + b² = c².");
        }
        return result("Right triangle", "Yes", [
          row("a² + b²", fmt(a * a + b * b)),
          row("c²", fmt(c * c)),
          row("Area", fmt(0.5 * a * b)),
          row("Perimeter", fmt(a + b + c))
        ], "a² + b² = c² checks out.");
      }
    },
    {
      id: "triples", cat: "geometry", label: "Pythagorean triples",
      intro: "Whole-number right triangles up to a limit",
      fields: [{ key: "max", label: "Largest side", value: 50, min: 5, step: 1 }],
      compute: function (v) {
        var limit = integer(v.max, "The largest side", 5);
        if (limit > 500) throw new Error("Keep the limit at 500 or below.");
        var found = [];
        for (var m = 2; m * m < limit; m += 1) {
          for (var n = 1; n < m; n += 1) {
            if ((m - n) % 2 === 0) continue;
            if (gcd(m, n) !== 1) continue;
            var a = m * m - n * n;
            var b = 2 * m * n;
            var c = m * m + n * n;
            if (c <= limit) found.push("(" + a + ", " + b + ", " + c + ")");
          }
        }
        if (!found.length) throw new Error("Try a larger limit.");
        return result("Triples", found.join("  "), [
          row("Count", String(found.length)),
          row("Pairs", found.slice(-2).join("  "))
        ], "Primitive triples only — multiples are skipped.");
      }
    },
    {
      id: "angles", cat: "geometry", label: "Interior & exterior angles",
      intro: "For a regular polygon with n sides",
      fields: [{ key: "n", label: "Sides", value: 6, min: 3, step: 1 }],
      compute: function (v) {
        var n = integer(v.n, "The number of sides", 3);
        return result("Interior angle", fmt((n - 2) * 180 / n, 3) + "°", [
          row("Interior angle sum", fmt((n - 2) * 180) + "°"),
          row("Exterior angle", fmt(360 / n, 3) + "°"),
          row("Exterior sum", "360°")
        ], "Each exterior angle is 360° / n.");
      }
    },
    {
      id: "righttriangle", cat: "geometry", label: "Right triangle solver",
      intro: "One angle and one side",
      fields: [
        { key: "angle", label: "Angle", value: 30, unit: "°" },
        { key: "side", label: "Known side", value: 10 },
        { key: "type", label: "That side is", type: "select", value: "opposite",
          options: [
            { value: "opposite", label: "Opposite the angle" },
            { value: "adjacent", label: "Adjacent to the angle" },
            { value: "hypotenuse", label: "The hypotenuse" }
          ] }
      ],
      compute: function (v) {
        var angle = need(v.angle, "the angle");
        var side = need(v.side, "the side");
        if (angle <= 0 || angle >= 90) throw new Error("The angle needs to be between 0° and 90°.");
        if (side <= 0) throw new Error("The side needs to be positive.");
        var rad = angle * Math.PI / 180;
        var opp;
        var adj;
        var hyp;
        if (v.type === "opposite") {
          opp = side; hyp = side / Math.sin(rad); adj = side / Math.tan(rad);
        } else if (v.type === "adjacent") {
          adj = side; hyp = side / Math.cos(rad); opp = side * Math.tan(rad);
        } else {
          hyp = side; opp = side * Math.sin(rad); adj = side * Math.cos(rad);
        }
        return result("Hypotenuse", fmt(hyp), [
          row("Opposite", fmt(opp)),
          row("Adjacent", fmt(adj)),
          row("Angle", fmt(angle, 2) + "°"),
          row("Other angle", fmt(90 - angle, 2) + "°"),
          row("Area", fmt(0.5 * opp * adj)),
          row("Perimeter", fmt(opp + adj + hyp))
        ], "Trigonometry on a right triangle.");
      }
    },

    /* ---------- stats ---------- */
    {
      id: "describe", cat: "stats", label: "Describe a data set",
      intro: "Paste numbers separated by commas or spaces",
      fields: [
        { key: "data", label: "Numbers", type: "textarea", wide: true, value: "2, 4, 4, 6, 8, 10" }
      ],
      compute: function (v) {
        var entries = String(v.data || "").split(/[,\s;]+/).filter(Boolean);
        var values = entries.map(function (entry) {
          var value = Number(entry.replace(/[−–—]/g, "-"));
          if (!isFinite(value)) throw new Error("Check the value “" + entry + "”.");
          return value;
        });
        if (values.length < 2) throw new Error("Enter at least two numbers.");
        var sorted = values.slice().sort(function (a, b) { return a - b; });
        var n = values.length;
        var sum = values.reduce(function (a, b) { return a + b; }, 0);
        var mean = sum / n;
        var median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
        var counts = {};
        values.forEach(function (x) { counts[x] = (counts[x] || 0) + 1; });
        var top = Math.max.apply(null, Object.keys(counts).map(function (k) { return counts[k]; }));
        var modes = Object.keys(counts).filter(function (k) { return counts[k] === top; }).map(parseFloat);
        var variance = values.reduce(function (a, b) { return a + Math.pow(b - mean, 2); }, 0) / (n - 1);
        var pVariance = values.reduce(function (a, b) { return a + Math.pow(b - mean, 2); }, 0) / n;
        function quartile(q) {
          var pos = (n - 1) * q;
          var base = Math.floor(pos);
          var rest = pos - base;
          return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
        }
        return result("Mean", fmt(mean), [
          row("Count", String(n)),
          row("Sum", fmt(sum)),
          row("Median", fmt(median)),
          row("Mode", top === 1 ? "No repeated value" : modes.map(function (m) { return fmt(m); }).join(", ")),
          row("Range", fmt(sorted[n - 1] - sorted[0])),
          row("Min / max", fmt(sorted[0]) + " / " + fmt(sorted[n - 1])),
          row("Quartiles (Q1 / Q3)", fmt(quartile(0.25)) + " / " + fmt(quartile(0.75))),
          row("IQR", fmt(quartile(0.75) - quartile(0.25))),
          row("Sample SD", fmt(Math.sqrt(variance))),
          row("Population SD", fmt(Math.sqrt(pVariance)))
        ], "Sample variance uses n − 1; population variance uses n.");
      }
    },
    {
      id: "permcomb", cat: "stats", label: "Permutation & combination",
      intro: "nPr counts order; nCr ignores it",
      fields: [
        { key: "n", label: "n", value: 10, min: 0, step: 1 },
        { key: "r", label: "r", value: 3, min: 0, step: 1 },
        { key: "mode", label: "Operation", type: "select", value: "P",
          options: [{ value: "P", label: "Permutation (nPr)" }, { value: "C", label: "Combination (nCr)" }] }
      ],
      compute: function (v) {
        var n = integer(v.n, "n", 0);
        var r = integer(v.r, "r", 0);
        if (r > n) throw new Error("r cannot be larger than n.");
        function fact(k) { var t = 1; for (var i = 2; i <= k; i += 1) t *= i; return t; }
        var permutation = fact(n) / fact(n - r);
        var combination = permutation / fact(r);
        return result(v.mode === "P" ? "Permutation" : "Combination", fmt(v.mode === "P" ? permutation : combination), [
          row("nPr", fmt(permutation)),
          row("nCr", fmt(combination)),
          row("Factorials", n + "! / " + (n - r) + "!" + (v.mode === "C" ? " / " + r + "!" : ""))
        ], v.mode === "P" ? "Order matters." : "Order does not matter.");
      }
    },
    {
      id: "arithmetic", cat: "algebra", label: "Arithmetic sequence",
      intro: "First term a₁, common difference d",
      fields: [
        { key: "a1", label: "First term a₁", value: 2 },
        { key: "d", label: "Difference d", value: 3 },
        { key: "n", label: "Term number n", value: 10, min: 1, step: 1 }
      ],
      compute: function (v) {
        var a1 = need(v.a1, "the first term");
        var d = need(v.d, "the difference");
        var n = integer(v.n, "The term number", 1);
        var nth = a1 + (n - 1) * d;
        var sum = n * (2 * a1 + (n - 1) * d) / 2;
        var terms = [];
        for (var i = 0; i < Math.min(n, 6); i += 1) terms.push(fmt(a1 + i * d));
        return result("Term " + n, fmt(nth), [
          row("First six terms", terms.join(", ") + (n > 6 ? ", …" : "")),
          row("Sum of first n", fmt(sum)),
          row("Recursive rule", "aₙ = aₙ₋₁ + " + fmt(d)),
          row("Explicit rule", "aₙ = " + fmt(a1) + " + (n − 1)(" + fmt(d) + ")")
        ], "Add the common difference each time.");
      }
    },
    {
      id: "geometric", cat: "algebra", label: "Geometric sequence",
      intro: "First term a₁, common ratio r",
      fields: [
        { key: "a1", label: "First term a₁", value: 2 },
        { key: "r", label: "Ratio r", value: 3 },
        { key: "n", label: "Term number n", value: 5, min: 1, step: 1 }
      ],
      compute: function (v) {
        var a1 = need(v.a1, "the first term");
        var r = need(v.r, "the ratio");
        var n = integer(v.n, "The term number", 1);
        var nth = a1 * Math.pow(r, n - 1);
        var sum = Math.abs(r - 1) < 1e-12 ? a1 * n : a1 * (1 - Math.pow(r, n)) / (1 - r);
        var terms = [];
        for (var i = 0; i < Math.min(n, 6); i += 1) terms.push(fmt(a1 * Math.pow(r, i)));
        return result("Term " + n, fmt(nth), [
          row("First six terms", terms.join(", ") + (n > 6 ? ", …" : "")),
          row("Sum of first n", fmt(sum)),
          row("Infinite sum", Math.abs(r) < 1 ? fmt(a1 / (1 - r)) : "Does not converge"),
          row("Explicit rule", "aₙ = " + fmt(a1) + " × " + fmt(r) + "^(n − 1)")
        ], "Multiply by the common ratio each time.");
      }
    },

    /* ---------- convert ---------- */
    {
      id: "units", cat: "convert", label: "Unit converter",
      intro: "Length, mass, area, volume, speed, time, data, energy and temperature",
      fields: function (v) {
        var cat = unitCategory(v.unit_category);
        var table = UNITS[cat];
        var keys = Object.keys(table.units);
        var from = keys.indexOf(v.unit_from) >= 0 ? v.unit_from : table.defaults[0];
        var to = keys.indexOf(v.unit_to) >= 0 ? v.unit_to : table.defaults[1];
        return [
          { key: "unit_category", label: "Category", type: "select", value: cat, redraw: true,
            options: Object.keys(UNITS).map(function (key) { return { value: key, label: UNITS[key].label }; }) },
          { key: "unit_value", label: "Value", value: 1 },
          { key: "unit_from", label: "From", type: "select", value: from,
            options: keys.map(function (key) { return { value: key, label: UNIT_LABELS[key] || key }; }) },
          { key: "unit_to", label: "To", type: "select", value: to,
            options: keys.map(function (key) { return { value: key, label: UNIT_LABELS[key] || key }; }) }
        ];
      },
      compute: function (v) {
        var value = need(v.unit_value, "the value");
        var pair = resolveUnitPair(v);
        var output = unitConvert(value, pair.cat, pair.from, pair.to);
        return result(fmt(value) + " " + pair.from + " =", fmt(output), [
          row("Converted", fmt(output) + " " + pair.to),
          row("Category", UNITS[pair.cat].label),
          row("Base unit", UNITS[pair.cat].base),
          row("Back-check", fmt(unitConvert(output, pair.cat, pair.to, pair.from)) + " " + pair.from)
        ], "Exact factors used; temperature uses the standard offsets.");
      }
    },
    {
      id: "base", cat: "convert", label: "Base converter",
      intro: "Convert between base 2 and base 36",
      fields: [
        { key: "value", label: "Number", type: "text", value: "101101" },
        { key: "from", label: "From base", value: 2, min: 2, max: 36, step: 1 },
        { key: "to", label: "To base", value: 10, min: 2, max: 36, step: 1 }
      ],
      compute: function (v) {
        var from = integer(v.from, "The starting base", 2);
        var to = integer(v.to, "The target base", 2);
        var decimal = fromBase(v.value, from);
        var converted = toBase(decimal, to);
        return result("Result", converted, [
          row("Decimal", String(decimal)),
          row("From base", String(from)),
          row("To base", String(to)),
          row("Digits", String(converted.length))
        ], "Digits past 9 use A–Z.");
      }
    },
    {
      id: "roman", cat: "convert", label: "Roman numerals",
      intro: "Numbers 1–3999, both directions",
      fields: function (v) {
        return [
          { key: "roman_mode", label: "Direction", type: "select", value: v.roman_mode || "toRoman", redraw: true,
            options: [
              { value: "toRoman", label: "Number → Roman" },
              { value: "fromRoman", label: "Roman → number" }
            ] },
          { key: "roman_value", label: (v.roman_mode === "fromRoman" ? "Roman numeral" : "Number"),
            type: v.roman_mode === "fromRoman" ? "text" : "number",
            value: v.roman_mode === "fromRoman" ? "MCMXCIV" : 1994 }
        ];
      },
      compute: function (v) {
        if (v.roman_mode === "fromRoman") {
          var number = fromRoman(v.roman_value);
          return result("Number", String(number), [
            row("Roman", String(v.roman_value).toUpperCase()),
            row("Digits", String(number).length)
          ], "Standard subtractive notation.");
        }
        var value = integer(v.roman_value, "The number", 1);
        if (value > 3999) throw new Error("Roman numerals stop at 3999.");
        return result("Roman", romanize(value), [
          row("Number", String(value)),
          row("Length", romanize(value).length + " symbols")
        ], "I, V, X, L, C, D, M.");
      }
    },
    {
      id: "dates", cat: "convert", label: "Date tools",
      intro: "Days between, days until, or day of the week",
      fields: function (v) {
        var today = new Date();
        var later = new Date(today.getTime() + 30 * 86400000);
        function iso(date) { return date.toISOString().slice(0, 10); }
        return [
          { key: "date_mode", label: "Tool", type: "select", value: v.date_mode || "between", redraw: true,
            options: [
              { value: "between", label: "Days between two dates" },
              { value: "until", label: "Days until a date" },
              { value: "weekday", label: "Day of the week" }
            ] },
          { key: "date_start", label: "Start date", type: "date", value: v.date_start || iso(today) },
          { key: "date_end", label: "End date", type: "date", value: v.date_end || iso(later) }
        ];
      },
      compute: function (v) {
        function parseDate(text, label) {
          if (!text) throw new Error("Pick " + label + ".");
          var parts = String(text).split("-").map(Number);
          if (parts.length !== 3) throw new Error("Pick " + label + ".");
          return Date.UTC(parts[0], parts[1] - 1, parts[2]);
        }
        var start = parseDate(v.date_start, "a start date");
        var end = parseDate(v.date_end, "an end date");
        var days = Math.round((end - start) / 86400000);
        if (v.date_mode === "weekday") {
          var name = new Date(start).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
          return result("Day", name, [
            row("Date", String(v.date_start)),
            row("Days from today", String(Math.round((start - Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 86400000)))
          ], "Calculated in UTC to avoid timezone slips.");
        }
        if (v.date_mode === "until") {
          return result("Days until", String(days), [
            row("Weeks", fmt(Math.floor(Math.abs(days) / 7)) + " weeks " + (Math.abs(days) % 7) + " days"),
            row("Date", String(v.date_end)),
            row("Direction", days >= 0 ? "In the future" : "In the past")
          ], "Whole calendar days.");
        }
        return result("Days between", String(Math.abs(days)), [
          row("Weeks and days", fmt(Math.floor(Math.abs(days) / 7)) + " weeks " + (Math.abs(days) % 7) + " days"),
          row("Start", String(v.date_start)),
          row("End", String(v.date_end)),
          row("Sign", days >= 0 ? "End is later" : "End is earlier")
        ], "Whole calendar days.");
      }
    },

    /* ---------- science ---------- */
    {
      id: "physics", cat: "science", label: "Physics formulas",
      intro: "Pick a formula, fill in the variables",
      fields: function (v) {
        var formula = formulaById(v.formula || "force");
        var fields = [{ key: "formula", label: "Formula", type: "select", value: formula.id, redraw: true,
          options: FORMULAS.map(function (f) { return { value: f.id, label: f.label + " · " + f.expression }; }) }];
        formula.fields.forEach(function (field) {
          fields.push({
            key: "formula_" + formula.id + "_" + field.key,
            label: field.label,
            unit: field.unit || "",
            type: field.type === "select" ? "select" : "number",
            value: field.value,
            options: field.options || null
          });
        });
        return fields;
      },
      compute: function (v) {
        var formula = formulaById(v.formula || "force");
        var values = {};
        formula.fields.forEach(function (field) {
          var key = "formula_" + formula.id + "_" + field.key;
          var raw = v[key] == null ? field.value : v[key];
          values[field.key] = field.type === "select" ? raw : need(raw, field.label.toLowerCase());
        });
        return formula.compute(values);
      }
    },
    {
      id: "elements", cat: "science", label: "Periodic table lookup",
      intro: "Search by name, symbol or atomic number",
      fields: [
        { key: "element", label: "Element", type: "text", value: "Fe" }
      ],
      compute: function (v) {
        var el = elementQuery(v.element);
        if (!el) throw new Error("No element found for “" + String(v.element || "") + "”.");
        var mass = el[4];
        return result("Element", el[1] + " · " + el[2], [
          row("Atomic number", String(el[0])),
          row("Common isotope", el[3] || "—"),
          row("Mass number", mass == null ? "—" : String(mass)),
          row("Neutrons", el[5] == null ? "—" : el[5] + "–" + el[6]),
          row("Electrons (max)", el[7] == null ? "—" : String(el[7])),
          row("Protons", String(el[0]))
        ], "Data mirrors the workbook’s element lookup. Mass number is for the common isotope.");
      }
    },
    {
      id: "definitions", cat: "science", label: "Science definitions",
      intro: "Look up a core science term, related formula and SI unit",
      fields: [
        { key: "definition", label: "Term", type: "select", value: "force",
          options: SCIENCE_DEFINITIONS.map(function (entry) {
            return { value: entry.id, label: entry.label };
          }) }
      ],
      compute: function (v) {
        var entry = SCIENCE_DEFINITIONS.filter(function (item) { return item.id === v.definition; })[0];
        if (!entry) throw new Error("Choose a science term.");
        return result(entry.label, entry.definition, [
          row("Related formula", entry.formula),
          row("SI unit", entry.unit)
        ]);
      }
    }
  ];

  /* expose */
  window.MCCalcEngine = {
    compile: compile,
    evaluate: evaluate,
    fmt: fmt,
    num: num,
    categories: CATEGORIES,
    tools: TOOLS,
    units: UNITS,
    unitLabels: UNIT_LABELS,
    unitCategory: unitCategory,
    unitKeySet: unitKeySet,
    unitConvert: unitConvert,
    elements: ELEMENTS,
    formulas: FORMULAS,
    planets: PLANETS,
    romanize: romanize,
    fromRoman: fromRoman
  };
})();
