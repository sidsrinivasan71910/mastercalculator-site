#!/usr/bin/env node
/*
  Fetches the channel RSS feed and writes js/videos.generated.js.
  Run with: npm run update-videos
*/

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const CHANNEL_ID = process.env.YOUTUBE_CHANNEL_ID || "UC7q3mq7FkHy3jIsWntT5OYg";
const FEED_URL = "https://www.youtube.com/feeds/videos.xml?channel_id=" + CHANNEL_ID;
const ROOT = path.resolve(__dirname, "..");
const OUTPUT = path.join(ROOT, "js", "videos.generated.js");
const OVERRIDES_FILE = path.join(__dirname, "video-overrides.json");

function decodeEntities(value) {
  return String(value || "")
    .replace(/&#x([0-9a-f]+);/gi, function (_, hex) { return String.fromCodePoint(parseInt(hex, 16)); })
    .replace(/&#(\d+);/g, function (_, dec) { return String.fromCodePoint(Number(dec)); })
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function cleanText(value) {
  return decodeEntities(value)
    .replace(/<[^>]+>/g, " ")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function shortDescription(value) {
  var text = cleanText(value);
  if (text.length <= 180) return text;
  return text.slice(0, 177).replace(/\s+\S*$/, "") + "…";
}

function pick(block, re) {
  var match = block.match(re);
  return match ? decodeEntities(match[1]).trim() : "";
}

function parseFeed(xml) {
  return xml.split(/<entry>/).slice(1).map(function (block) {
    var entry = block.split("</entry>")[0];
    var href = pick(entry, /<link rel="alternate" href="([^"]+)"/);

    return {
      videoId: pick(entry, /<yt:videoId>([^<]+)<\/yt:videoId>/),
      title: pick(entry, /<title>([^<]+)<\/title>/),
      href: href,
      published: pick(entry, /<published>([^<]+)<\/published>/),
      description: pick(entry, /<media:description>([\s\S]*?)<\/media:description>/)
    };
  }).filter(function (entry) {
    return entry.videoId && entry.title;
  });
}

function isBlockTheorem(text) {
  return /block\s*\/{0,2}\s*theorem|minecraft/i.test(text);
}

function isChannelPost(text) {
  return /\b(subscribe|instagram|100 subs|thank you|good luck)\b/i.test(text);
}

function guessSubject(text, channelPost) {
  if (isBlockTheorem(text)) return "Block Theorem";
  if (channelPost) return "Master Calculator";
  if (/\b(biolog\w*|biochem\w*|cells?|cellular|dna|photosynth\w*|genetic\w*|enzymes?|organelles?|macromolecule\w*|polymers?|monomers?|hydrolysis|dehydration|proteins?|lipids?|nucleic|carbohydrates?|atp)\b/i.test(text)) return "Science";
  if (/\b(chemistry|atoms?|atomic|elements?|periodic|molecules?|reactions?|acids?|bases?|bonds?|compounds?)\b/i.test(text)) return "Science";
  if (/\b(physics|newton\w*|forces?|motion|energy|waves?|electric\w*|gravity)\b/i.test(text)) return "Science";
  if (/\b(scientific method|hypothesis|experiment\w*)\b/i.test(text)) return "Science";
  return "Math";
}

function guessTopic(text, isShort, channelPost) {
  if (isBlockTheorem(text)) return isShort ? "Shorts" : "Lessons";
  if (channelPost) return "Channel";

  var rules = [
    [/scientific method|hypothesis|experiment/i, "Scientific Method"],
    [/\b(biolog\w*|biochem\w*|cells?|cellular|dna|photosynth\w*|genetic\w*|enzymes?|organelles?|macromolecule\w*|polymers?|monomers?|hydrolysis|dehydration|proteins?|lipids?|nucleic|carbohydrates?|atp)\b/i, "Biology"],
    [/\b(chemistry|atoms?|atomic|elements?|periodic|molecules?|reactions?|acids?|bases?|bonds?|compounds?)\b/i, "Chemistry"],
    [/\b(physics|newton\w*|forces?|motion|energy|waves?|electric\w*|gravity)\b/i, "Physics"],
    [/fractions?|decimals?|denominator|numerator/i, "Fractions"],
    [/\b(percent\w*|ratios?|proportions?|discounts?)\b/i, "Percentages & Ratios"],
    [/\b(exponents?|powers?|indices)\b/i, "Exponents"],
    [/\b(geometry|triangles?|circles?|angles?|areas?|perimeters?|volumes?|axioms?|neutral geometry|pythagor\w*|polygons?|quadrilaterals?)\b/i, "Geometry"],
    [/\b(algebra|equations?|solve for x|linear)\b/i, "Algebra"],
    [/\b(primes?|factors?|divisib\w*|number theory|modulo|remainders?)\b/i, "Number Theory"],
    [/\b(statistics?|mean|median|mode|probability|average)\b/i, "Statistics"],
    [/\b(mental|tricks?|multiply|multiplying|multiplication|faster|speed)\b/i, "Mental Math"]
  ];

  for (var i = 0; i < rules.length; i += 1) {
    if (rules[i][0].test(text)) return rules[i][1];
  }

  return isShort ? "Shorts" : "Lessons";
}

function glyphFor(topic, isShort) {
  var glyphs = {
    "Fractions": "½",
    "Percentages & Ratios": "%",
    "Exponents": "xⁿ",
    "Algebra": "x",
    "Geometry": "△",
    "Number Theory": "#",
    "Statistics": "x̄",
    "Mental Math": "×",
    "Biology": "🧬",
    "Chemistry": "⚗",
    "Scientific Method": "🔬",
    "Physics": "⚛",
    "Block Theorem": "16²"
  };
  return glyphs[topic] || (isShort ? "⚡" : "▶");
}

function toneFor(videoId) {
  var hash = 0;
  for (var i = 0; i < videoId.length; i += 1) {
    hash = (hash * 31 + videoId.charCodeAt(i)) >>> 0;
  }
  return (hash % 4) + 1;
}

function formatDuration(total, isShort) {
  var hours = Math.floor(total / 3600);
  var minutes = Math.floor((total % 3600) / 60);
  var seconds = total % 60;
  var ss = seconds < 10 ? "0" + seconds : String(seconds);

  if (hours) {
    return hours + ":" + String(minutes).padStart(2, "0") + ":" + ss;
  }

  var mm = isShort && minutes < 10 ? "0" + minutes : String(minutes);
  return mm + ":" + ss;
}

async function fetchText(url) {
  var response = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0 (compatible; MasterCalculatorBot/1.0)",
      "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
    },
    signal: AbortSignal.timeout(20000)
  });

  if (!response.ok) throw new Error("HTTP " + response.status + " for " + url);
  return response.text();
}

async function durationFor(videoId, isShort) {
  try {
    var html = await fetchText("https://www.youtube.com/watch?v=" + videoId);
    var match = html.match(/"lengthSeconds":"(\d+)"/);
    if (!match) return "";
    return formatDuration(Number(match[1]), isShort);
  } catch (error) {
    console.warn("  could not read duration for " + videoId + ": " + error.message);
    return "";
  }
}

function loadPreviousVideos() {
  try {
    var source = fs.readFileSync(OUTPUT, "utf8");
    var value = new Function(source + "\nreturn AUTO_VIDEOS;")();
    return value || {};
  } catch (error) {
    return {};
  }
}

function previousDurations() {
  var previous = loadPreviousVideos();
  var map = {};

  (previous.lessons || []).concat(previous.shorts || []).forEach(function (item) {
    if (item.videoId && item.duration) map[item.videoId] = item.duration;
  });

  return map;
}

function loadOverrides() {
  try {
    return JSON.parse(fs.readFileSync(OVERRIDES_FILE, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") console.warn("Ignoring video-overrides.json: " + error.message);
    return {};
  }
}

async function mapLimit(items, limit, worker) {
  var results = new Array(items.length);
  var next = 0;

  async function run() {
    while (next < items.length) {
      var index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

function writeFile(contents) {
  var previous = "";
  try { previous = fs.readFileSync(OUTPUT, "utf8"); } catch (error) {}

  if (previous === contents) {
    console.log("No changes — " + path.relative(ROOT, OUTPUT) + " is already up to date.");
    return;
  }

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, contents);
  console.log("Updated " + path.relative(ROOT, OUTPUT));
}

/*
  GitHub Actions runs the fetch step on Node 20, then the deploy action
  installs firebase-tools@latest, which needs Node 22+. Put the runner's
  newer Node at the front of PATH for the remaining workflow steps so the
  deploy succeeds without touching the workflow file.
*/
function exposeNewerNodeToLaterSteps() {
  if (process.env.GITHUB_ACTIONS !== "true" || !process.env.GITHUB_PATH || process.platform !== "linux") return;

  try {
    var root = "/opt/hostedtoolcache/node";
    var best = null;

    fs.readdirSync(root, { withFileTypes: true }).forEach(function (entry) {
      if (!entry.isDirectory()) return;
      ["x64", "arm64"].forEach(function (arch) {
        var binDir = path.join(root, entry.name, arch, "bin");
        var nodePath = path.join(binDir, "node");
        if (!fs.existsSync(nodePath)) return;

        try {
          var version = execFileSync(nodePath, ["-v"], { encoding: "utf8" }).trim();
          var major = parseInt(version.replace(/^v/, "").split(".")[0], 10);
          if (major >= 22 && (!best || major > best.major)) {
            best = { dir: binDir, version: version, major: major };
          }
        } catch (error) {}
      });
    });

    if (!best) return;
    fs.appendFileSync(process.env.GITHUB_PATH, best.dir + "\n");
    console.log("GitHub Actions: using Node " + best.version + " for later steps.");
  } catch (error) {
    console.warn("Could not adjust Node for later CI steps: " + error.message);
  }
}

async function main() {
  exposeNewerNodeToLaterSteps();
  console.log("Fetching " + FEED_URL);
  var xml = await fetchText(FEED_URL);
  var entries = parseFeed(xml);

  if (!entries.length) throw new Error("The RSS feed did not contain any videos.");

  var overrides = loadOverrides();
  var knownDurations = previousDurations();
  var lessons = [];
  var shorts = [];

  var items = await mapLimit(entries, 4, async function (entry) {
    var text = entry.title + " " + entry.description;
    var isShort = /\/shorts\//.test(entry.href);
    var channelPost = isChannelPost(entry.title);
    var override = overrides[entry.videoId] || {};
    var subject = override.subject || guessSubject(text, channelPost);
    var topic = override.topic || guessTopic(text, isShort, channelPost);
    var duration = knownDurations[entry.videoId] || override.duration || await durationFor(entry.videoId, isShort);
    var hashtags = (entry.title.match(/#[A-Za-z0-9_]+/g) || []).map(function (tag) { return tag.slice(1); });

    return {
      id: "yt-" + entry.videoId,
      videoId: entry.videoId,
      title: entry.title,
      description: shortDescription(entry.description),
      subject: subject,
      topic: topic,
      kind: isShort ? "short" : "lesson",
      duration: duration,
      glyph: override.glyph || glyphFor(topic, isShort),
      tone: override.tone || toneFor(entry.videoId),
      link: override.link || (isShort
        ? "https://www.youtube.com/shorts/" + entry.videoId
        : "https://www.youtube.com/watch?v=" + entry.videoId),
      tags: override.tags || hashtags.concat(subject, topic),
      popular: !!override.popular,
      questions: [],
      publishedAt: entry.published
    };
  });

  items.forEach(function (item) {
    if (item.kind === "short") shorts.push(item);
    else lessons.push(item);
  });

  var payload = {
    channelId: CHANNEL_ID,
    lessons: lessons,
    shorts: shorts
  };

  var contents =
    "/* Generated by scripts/fetch-videos.js — do not edit by hand. */\n" +
    "const AUTO_VIDEOS = " + JSON.stringify(payload, null, 2) + ";\n";

  writeFile(contents);

  console.log("Feed videos: " + entries.length + " (" + lessons.length + " lessons, " + shorts.length + " shorts).");
  lessons.slice(0, 3).forEach(function (item) {
    console.log("  lesson: " + item.title + " [" + item.topic + "]");
  });
  shorts.slice(0, 3).forEach(function (item) {
    console.log("  short:  " + item.title + " [" + item.topic + "]");
  });
}

main().catch(function (error) {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
