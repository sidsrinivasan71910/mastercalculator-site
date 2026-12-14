/* ============================================================
   MASTER CALCULATOR — CONTENT
   Everything the site shows lives in this file.

   LESSONS / SHORTS → subjects → topics → videos
   GUIDES           → subjects → topics → study guides
   TABS             → tab order, labels and intro copy
   ============================================================ */

const SITE = {
  name: "Master Calculator",
  youtube: "https://www.youtube.com/@mastercalculator",
  instagram: "https://www.instagram.com/mastercalculator.education",
  email: "mastercalculatoryt@gmail.com"
};

/* ---------- study guide subjects ----------
   These are the top-level groups in the Study Guides sidebar.
   To add another subject, add one line here and then use its
   `id` on a guide below.
*/
const GUIDE_SUBJECTS = [
  { id: "math", label: "Math" },
  { id: "science", label: "Science" }
];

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
          description: video.description || "",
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
    items.push(item);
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
          },
          {
            title: "Square any number ending 5 in your head", duration: "00:51", glyph: "95²", tone: 1,
            link: "",
            tags: ["Number Theory", "Decimals", "Proof"]
          }
        ]
      }
    ]
  },
  {
    subject: "Block Theorem",
    topics: [
      {
        name: "Volume",
        videos: [
          {
            title: "How many blocks are in a chunk?", duration: "00:47", glyph: "16²", tone: 1,
            description: "16 × 16 × 384. We count it out, then work out how long it would take to mine one.",
            link: "",
            tags: ["Volume", "Multiplication", "Blocks", "Block Theorem"]
          }
        ]
      },
      {
        name: "Coordinates",
        videos: [
          {
            title: "Coordinates are just the coordinate plane", duration: "00:52", glyph: "x,z", tone: 2,
            description: "x, y and z are the same axes from your maths book. Here is how to read a position like a graph.",
            link: "",
            tags: ["Coordinates", "Graphing", "Coordinate plane", "Block Theorem"]
          }
        ]
      },
      {
        name: "Logic",
        videos: [
          {
            title: "Redstone is boolean algebra", duration: "00:58", glyph: "0/1", tone: 3,
            description: "AND, OR and NOT gates, built out of dust and torches — the same logic running inside your phone.",
            link: "",
            tags: ["Boolean algebra", "Logic gates", "Binary", "Block Theorem"]
          }
        ]
      },
      {
        name: "Ratios",
        videos: [
          {
            title: "Nether travel is a scale factor", duration: "00:44", glyph: "8×", tone: 4,
            description: "One block in the Nether is eight in the Overworld. That is a ratio, and it is why portal maths goes wrong.",
            link: "",
            tags: ["Ratios", "Scale factor", "Proportions", "Block Theorem"]
          }
        ]
      },
      {
        name: "Geometry",
        videos: [
          {
            title: "A round base without a circle tool", duration: "01:00", glyph: "π", tone: 1,
            description: "No circle block? Use 3-4-5 triangles to lay out a base that actually looks round.",
            link: "",
            tags: ["Geometry", "Triangles", "Circles", "Block Theorem"]
          }
        ]
      }
    ]
  }
]), AUTO.shorts);

/* ---------- study guides ----------
   HOW TO ADD A GUIDE
   1. Copy one of the guide blocks below.
   2. Change `id` to a new unique name.
   3. Choose `subject`: "math" or "science" (capitalised works too).
   4. Set `topic` to the folder name you want in the sidebar:
      Math → Algebra, Science → Biology, etc.
   5. Set `section` for the folder inside the topic:
      Science → Biology → Chemistry of Life.
      Reuse an existing name to add to that folder; a new name creates
      a new folder. Leave `section` out to put a guide directly in the topic.
   6. Paste a Google Doc link into `docUrl` — either link works:
        • the normal share link  .../document/d/DOC_ID/edit
        • the published link     .../document/d/e/2PACX-.../pub
      If a published doc previews badly, use the share link instead
      (or vice versa) — the site handles both.
   7. The preview and the "Open in new tab" button are automatic.
   8. Put the main ideas in `tags` — they appear under
      "Inside this guide" above the document.

   GUIDE FIELDS
   id          unique name, used in links and to remember the selection
   subject     id or label from GUIDE_SUBJECTS above
   topic       sidebar top folder (e.g. Biology)
   section     sidebar sub-folder inside the topic (e.g. Chemistry of Life)
               optional — omit it to show the guide directly under the topic
   title       guide heading
   description one-sentence summary
   tags        main topics shown inside the guide
   keywords    extra words used by search
   read        small meta label under the title
   docUrl      Google share link OR published link (both work)
   docEmbed    optional. Paste any embeddable URL to force the preview.
               Use this only if a doc refuses to preview on its own.
*/

const GUIDES = [
  /* ==========================================================
     EXAMPLE 1 — MATH GUIDE
     Replace this block with your first real math guide.
     ========================================================== */
  {
    id: "neutralgeometry-axioms",
    subject: "Math",
    topic: "Neutral Geometry",
    section: "Axioms & Theorems",
    title: "Axioms of Neutral Geometry",
    description: "These are the basic axioms, or rules, we use to prove other theorems in neutral geometry.",
    tags: ["Neutral Geometry", "Axioms", "Euclidean"],
    mediaType: "guide",
    keywords: ["Neutral Geometry", "Axioms", "Theorems", "Euclidean"],
    read: "9 min read",

    // Paste the published link here, e.g.
    // https://docs.google.com/document/d/e/2PACX-.../pub
    docUrl: "https://docs.google.com/document/d/e/2PACX-1vS4OT1LPiBGB34HimFezA7Bl_6bnbTbrmJ7noAv4_SD3yigKp1qzXbAK4v9-1D1MvZffVpunsRPR72u/pub"
  },
 {
    id: "geometry-trianglecong",
    subject: "Math",
    topic: "Geometry",
    section: "Congruence",
    title: "Triangle Congruence",
    description: "4 main triangle congruence - SAS, SSS, ASA, and AAS",
    tags: ["Geometry", "Triangle", "Euclidean", "Congruence"],
    mediaType: "guide",
    keywords: ["Geometry", "Triangle", "Euclidean", "Congruence"],
    read: "2 min read",

    // Paste the published link here, e.g.
    // https://docs.google.com/document/d/e/2PACX-.../pub
    docUrl: "https://docs.google.com/document/d/1S1-a81FcJ9CaMdPDX9aKY6eoIi-bhcowXE7p7Ezco5k/edit?tab=t.0"
  },

  /* ==========================================================
     EXAMPLE 2 — SCIENCE GUIDE
     Replace this block with your first real science guide.
     ========================================================== */
  {
    id: "example-science-guide",
    subject: "science",
    topic: "Biology",
    section: "Chemistry of Life",
    title: "Cells & cellular respiration",
    description: "What each organelle does, then how glucose becomes ATP — the basics USABO questions build on.",
    tags: ["Cell organelles", "Glycolysis", "Krebs cycle", "ATP & USABO"],
    mediaType: "guide",
    keywords: ["mitochondria", "glycolysis", "krebs cycle", "electron transport chain", "usabo", "cell biology"],
    read: "8 min read",

    // Paste the published link here, e.g.
    // https://docs.google.com/document/d/e/2PACX-.../pub
    docUrl: ""
  }
];

const TABS = [
  {
    id: "home",
    label: "Home",
    type: "home",
    eyebrow: "9th grader · math & science",
    name: "Master Calculator",
    paragraphs: [
      "I'm a 9th grader who loves math and science, and I built this site to explain the ideas school skips. Every lesson is short, visual, and made to finally make it click."
    ]
  },
  {
    id: "lessons",
    label: "Lessons",
    type: "video",
    kicker: "01 — Lessons",
    heading: "Short, clear, and to the point",
    description: "Full explanations of the topics that need more than a minute. Open a unit on the left, then watch the lesson in the pane beside it.",
    items: LESSONS
  },
  {
    id: "shorts",
    label: "Shorts",
    type: "video",
    countWord: "short",
    kicker: "02 — Shorts",
    heading: "One idea, sixty seconds",
    description: "Quick tricks, one-line proofs and fast explanations — including the Block Theorem series, grouped in its own unit on the left.",
    items: SHORTS
  },
  {
    id: "study-guides",
    label: "Study guides",
    type: "guide",
    kicker: "03 — Study guides",
    heading: "Notes you can actually use",
    description: "Free, no-signup guides written the way I would explain it to a friend the night before an exam. Open a unit on the left, then read the full guide in the pane beside it.",
    items: GUIDES
  }
];

const SITE_DATA = {
  site: SITE,
  guideSubjects: GUIDE_SUBJECTS,
  tabs: TABS
};
