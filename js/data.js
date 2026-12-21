/* ============================================================
   MASTER CALCULATOR — VIDEOS + PAGE COPY
   Videos and page copy live here. Study guides have their own
   small file: js/guides.js.

   LESSONS / SHORTS → subjects → topics → videos
   TABS             → tab order, labels and intro copy
   ============================================================ */

const SITE = {
  name: "Master Calculator",
  youtube: "https://www.youtube.com/@mastercalculator",
  instagram: "https://www.instagram.com/mastercalculator.education",
  email: "mastercalculatoryt@gmail.com"
};

/* Optional caption overrides, keyed by the YouTube video ID. */
const VIDEO_CAPTIONS = {
  // "VIDEO_ID": "Your edited caption."
};

/* Copy shown during the opening animation. */
const INTRO = {
  tagline: "Math and science explained.",
  skip: "Skip intro"
};

/* ---------- helpers ---------- */

function slug(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* Flattens subjects → topics → videos into the list the site renders.
   A video only needs a title and link; everything else is optional.
   If you leave out id, one is generated from subject + topic + title. */
function videoLibrary(kind, groups) {
  var items = [];

  groups.forEach(function (group) {
    group.topics.forEach(function (topic) {
      topic.videos.forEach(function (video) {
        items.push({
          id: video.id || slug(group.subject + "-" + topic.name + "-" + video.title),
          title: video.title,
          description: videoCaption(video),
          subject: group.subject,
          topic: topic.name,
          kind: kind,
          duration: video.duration || "",
          glyph: video.glyph || "",
          tone: video.tone || 1,
          link: video.link || "",
          tags: video.tags || [],
          popular: !!video.popular,
          questions: video.questions || []
        });
      });
    });
  });

  return items;
}

function youtubeKey(link) {
  var match = String(link || "").match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : "";
}

function videoCaption(video) {
  var key = youtubeKey(video.link) || video.videoId || video.id;
  return Object.prototype.hasOwnProperty.call(VIDEO_CAPTIONS, key)
    ? VIDEO_CAPTIONS[key]
    : video.description || "";
}

/* Adds videos written by scripts/fetch-videos.js, skipping any that are
   already in the hand-written library above. */
function mergeAuto(items, autoItems) {
  var seen = {};

  items.forEach(function (item) {
    var key = youtubeKey(item.link) || item.id;
    if (key) seen[key] = true;
  });

  (autoItems || []).forEach(function (item) {
    var key = youtubeKey(item.link) || item.id;
    if (!key || seen[key]) return;
    seen[key] = true;
    items.push(Object.assign({}, item, { description: videoCaption(item) }));
  });

  return items;
}

const AUTO = typeof AUTO_VIDEOS !== "undefined" ? AUTO_VIDEOS : { lessons: [], shorts: [] };

/* ---------- lessons ---------- */

const LESSONS = mergeAuto(videoLibrary("lesson", [
  {
    subject: "Math",
    topics: [
      {
        name: "Divisibility",
        videos: [
          {
            title: "Divisibility Rules 1-10", duration: "2:59", glyph: "/", tone: 1,
            link: "https://youtu.be/dtbT3QX-DMg",
            tags: ["Factors & multiples", "Division", "Number theory"], popular: true
          }
        ]
      },
      {
        name: "LCM & GCF",
        videos: [
          {
            title: "GCF & LCM", duration: "6:03", glyph: "GCF & LCM", tone: 2,
            link: "https://youtu.be/8AE4r-Sc4E0",
            tags: ["Factors", "Multiples", "Prime factorisation"], popular: true
          }
        ]
      },
      {
        name: "Fractions",
        videos: [
          {
            title: "Improper Fractions to Mixed Numbers", duration: "4:05", glyph: "✓", tone: 3,
            link: "https://youtu.be/ZyV7sxK7p-8",
            tags: ["Fractions", "Mixed numbers", "Division"]
          },
          {
            title: "Mixed Numbers to Improper Fractions", duration: "4:07", glyph: "→", tone: 4,
            link: "https://youtu.be/RKJigXefkuM",
            tags: ["Fractions", "Improper fractions", "Conversion"]
          },
          {
            title: "Subtracting Mixed Numbers with Regrouping", duration: "5:38", glyph: "-", tone: 1,
            link: "https://youtu.be/GGmldUhn9gk",
            tags: ["Fractions", "Subtraction", "Regrouping"]
          },
          {
            title: "Adding Mixed Numbers with Regrouping", duration: "4:04", glyph: "+", tone: 2,
            link: "https://youtu.be/bU7K6r1BUNk",
            tags: ["Fractions", "Addition", "Regrouping"]
          },
          {
            title: "Equivalent Fractions", duration: "3:47", glyph: "=", tone: 3,
            link: "https://youtu.be/tvuXq3Oe-lY",
            tags: ["Fractions", "Equivalent fractions", "Simplifying"]
          },
          {
            title: "Adding and Subtracting Fractions with Like Denominators", duration: "3:02", glyph: "+/-", tone: 4,
            link: "https://youtu.be/ywLb4XTU0f8",
            tags: ["Fractions", "Addition", "Subtraction"]
          },
          {
            title: "Adding and Subtracting Fractions with Unlike Denominators", duration: "5:26", glyph: "≠", tone: 1,
            link: "https://youtu.be/EaVff-xFo94",
            tags: ["Fractions", "Unlike denominators", "LCM"]
          },
          {
            title: "How to Simplify Fractions", duration: "4:09", glyph: "÷", tone: 2,
            link: "https://youtu.be/uXQoR1VoH7Y",
            tags: ["Fractions", "Simplifying", "GCF"]
          },
          {
            title: "Multiplying Fractions", duration: "3:26", glyph: "×", tone: 3,
            link: "https://youtu.be/DLeLZsfq-xs",
            tags: ["Fractions", "Multiplication"]
          },
          {
            title: "Multiplying Fractions with Cross Canceling", duration: "5:38", glyph: "✕", tone: 4,
            link: "https://youtu.be/P9ArqtJmYlE",
            tags: ["Fractions", "Multiplication", "Cross canceling"]
          },
          {
            title: "Dividing Fractions (Keep, Change, Flip)", duration: "7:31", glyph: "KCF", tone: 1,
            link: "https://youtu.be/n8EJySGZwks",
            tags: ["Fractions", "Division", "Reciprocals"]
          }
        ]
      },
      {
        name: "Exponents",
        videos: [
          {
            title: "Learn All 5 Exponent Rules", duration: "8:57", glyph: "xⁿ", tone: 3,
            link: "https://youtu.be/HUduTgnMX_0",
            tags: ["Exponents", "Algebra", "Powers"]
          }
        ]
      },
      {
        name: "Prime Factorization",
        videos: [
          {
            title: "Prime Factorization Using Factor Trees", duration: "6:33", glyph: "🌳", tone: 4,
            link: "https://youtu.be/Jv_aF01--GE",
            tags: ["Factors", "Prime numbers", "Factor trees"]
          }
        ]
      },
      {
        name: "Number Systems",
        videos: [
          {
            title: "Number Systems Explained", duration: "8:39", glyph: "ℝ", tone: 1,
            link: "https://youtu.be/E__6ibudcvc",
            tags: ["Natural numbers", "Whole numbers", "Integers", "Rational numbers"]
          }
        ]
      },
      {
        name: "Statistics",
        videos: [
          {
            title: "Mean, Median, Mode & Range", duration: "10:11", glyph: "x̄", tone: 2,
            link: "https://youtu.be/YjTp-gEnBc4",
            tags: ["Mean", "Median", "Mode", "Range"]
          }
        ]
      },
      {
        name: "Algebra",
        videos: [
          {
            title: "Solving One-Step Linear Equations", duration: "4:11", glyph: "x", tone: 2,
            link: "https://youtu.be/jZXkLuAmx0o",
            tags: ["Equations", "Linear equations", "Variables"]
          }
        ]
      },
      {
        name: "Patterns & Sequences",
        videos: [
          {
            title: "What Are Triangular Numbers? (Gauss's Formula)", duration: "4:14", glyph: "Δ", tone: 3,
            link: "https://youtu.be/D4i-h99fK8E",
            tags: ["Triangular numbers", "Gauss", "Formulas"]
          }
        ]
      }
    ]
  },
  {
    subject: "Science",
    topics: [
      {
        name: "Scientific Method",
        videos: [
          {
            title: "What is the Scientific Method?", duration: "4:47", glyph: "🔬", tone: 4,
            link: "https://youtu.be/HRNy6D0qGUw",
            tags: ["Science", "Hypothesis", "Experiments"]
          }
        ]
      },
      {
        name: "Biology",
        videos: [
          {
            title: "What is Biology?", duration: "2:41", glyph: "🧬", tone: 1,
            link: "https://youtu.be/_V3Q5vhdJEQ",
            tags: ["Biology", "Life science", "Introduction"]
          }
        ]
      }
    ]
  }
]), AUTO.lessons);

/* ---------- shorts ---------- */

const SHORTS = mergeAuto(videoLibrary("short", [
  {
    subject: "Math",
    topics: [
      {
        name: "Geometry",
        videos: [
          {
            title: "Do you know the difference between Area & Perimeter?", duration: "00:30", glyph: "Area vs Perimeter", tone: 1,
            link: "https://youtube.com/shorts/WHKGPdm2c1A",
            tags: ["Area", "Perimeter", "Geometry"]
          }
        ]
      },
      {
        name: "Number Theory",
        videos: [
          {
            title: "Did you know numbers have MANNESS? (Polite Numbers)", duration: "00:30", glyph: "#", tone: 3,
            link: "https://youtube.com/shorts/Z0nxTwZYXis",
            tags: ["Number theory"]
          }
        ]
      },
      {
        name: "Mental Math",
        videos: [
          {
            title: "Stop Memorizing! Multiply by 9 with Your FINGERS", duration: "00:43", glyph: "9", tone: 4,
            link: "https://youtube.com/shorts/AcCoNKyfcPQ",
            tags: ["Multiplication", "Tricks", "Mental math"]
          },
          {
            title: "The Coolest Math Trick (Kaprekar's Constant)", duration: "00:51", glyph: "6174", tone: 2,
            link: "https://youtube.com/shorts/l_KmKbdqb3o",
            tags: ["Kaprekar's constant", "Math trick", "Numbers"]
          },
          {
            title: "The Secret Multiplication Trick Your Teacher Never Taught You", duration: "00:27", glyph: "×", tone: 3,
            link: "https://youtube.com/shorts/aOAPW0VMS0c",
            tags: ["Multiplication", "Tricks", "Mental math"]
          },
          {
            title: "Multiplying by 11 has never been easier!", duration: "00:27", glyph: "11", tone: 4,
            link: "https://youtube.com/shorts/4wQJd9hYPR8",
            tags: ["Multiplication", "Tricks", "Mental math"]
          }
        ]
      }
    ]
  }
]), AUTO.shorts);

/* ---------- study guides ----------
   The guide subjects, entries and tab copy live in js/guides.js.
   The STUDY_GUIDES_TAB object is loaded before this file.
*/

const TABS = [
  {
    id: "home",
    label: "Home",
    type: "home",
    eyebrow: "Made by a student · free to use",
    heading: "Welcome to",
    headingMark: "Master Calculator.",
    name: "Master Calculator",
    paragraphs: [
      "I'm a student, and I make short math and science videos plus free study guides. It's the plain-English version of the topics that are easy to miss in class."
    ]
  },
  {
    id: "lessons",
    label: "Lessons",
    type: "video",
    kicker: "01 — Lessons",
    heading: "Lessons that go step by step",
    description: "Walkthroughs for the topics that need more than a minute — fractions, algebra, geometry and more. Pick a topic on the left and watch here.",
    items: LESSONS
  },
  {
    id: "shorts",
    label: "Shorts",
    type: "video",
    countWord: "short",
    kicker: "02 — Shorts",
    heading: "Quick tricks in under a minute",
    description: "Mental-math shortcuts, one-minute proofs and quick refreshers. Pick a topic on the left to start.",
    items: SHORTS
  },
  STUDY_GUIDES_TAB
];

const SITE_DATA = {
  site: SITE,
  intro: INTRO,
  guideSubjects: GUIDE_SUBJECTS,
  tabs: TABS
};
