/* ============================================================
   MASTER CALCULATOR — CONTENT
   Everything the site shows lives in this file.

   LESSONS / SHORTS → subjects → topics → videos
   GUIDES           → study guides (paste a Google Doc into docUrl)
   TABS             → tab order, labels and intro copy
   ============================================================ */

const SITE = {
  name: "Master Calculator",
  youtube: "https://www.youtube.com/@mastercalculator",
  instagram: "https://www.instagram.com/mastercalculator.education",
  email: "mastercalculatoryt@gmail.com"
};

const GUIDE_CATEGORIES = [
  { id: "fractions", label: "Fractions & Decimals" },
  { id: "percentages", label: "Percentages & Ratios" },
  { id: "algebra", label: "Algebra & Equations" },
  { id: "geometry", label: "Geometry & Measurement" },
  { id: "number-theory", label: "Number Theory" },
  { id: "counting-probability", label: "Counting & Probability" },
  { id: "biology", label: "Biology / USABO" },
  { id: "study-skills", label: "Study Skills" }
];

const GUIDE_SUBJECTS = [
  {
    id: "math",
    label: "Math",
    categories: ["fractions", "percentages", "algebra", "geometry", "number-theory", "counting-probability"]
  },
  {
    id: "science",
    label: "Science",
    categories: ["biology"]
  },
  {
    id: "study-skills",
    label: "Study Skills",
    categories: ["study-skills"]
  }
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
   A guide can use article `content`, a `docUrl`, or both.
   Paste the normal share link for a Google Doc, Sheet, Slides deck or
   Drive file into docUrl; the preview is built automatically.
   Examples:
     docUrl: "https://docs.google.com/document/d/DOC_ID/edit"
     docUrl: "https://docs.google.com/presentation/d/DECK_ID/edit"
*/

const GUIDES = [
  {
    id: "g1",
    title: "Fractions without fear",
    description: "Adding, subtracting, multiplying and dividing fractions — without memorising a pile of rules.",
    topic: "Fractions",
    tags: ["Simplifying fractions", "Mixed numbers", "Reciprocals"],
    subject: "Math",
    categories: ["fractions"],
    mediaType: "guide",
    featured: true,
    keywords: ["common denominators", "dividing fractions", "equivalent fractions", "basic fractions"],
    read: "6 min read",
    docUrl: "https://app.notion.com/p/Addition-Study-Guide-40c7eb6ffec18068a022d00ee2f8ff90?source=copy_link",
    topics: ["Common denominators", "Simplifying", "Reciprocals"],
    content: [
      { type: "p", text: "A fraction is just a division waiting to happen. 3/4 means three of four equal pieces, and it also means 3 ÷ 4. Keeping both pictures in your head makes every rule easier to rebuild when you forget it." },
      { type: "h", text: "Adding and subtracting" },
      { type: "p", text: "The pieces have to be the same size before you can count them. That is the whole reason for a common denominator — not a rule to memorise, just a way to make the pieces comparable." },
      { type: "formula", text: "a/c + b/c = (a + b)/c" },
      { type: "p", text: "When the denominators differ, multiply each fraction by a form of 1 that gives both the same denominator. For 1/2 + 1/3, use 3/3 and 2/2: 3/6 + 2/6 = 5/6." },
      { type: "h", text: "Multiplying and dividing" },
      { type: "ul", items: [
        "Multiply straight across: 2/3 × 4/5 = 8/15.",
        "Dividing by a fraction is multiplying by its reciprocal: 2/3 ÷ 4/5 = 2/3 × 5/4 = 10/12 = 5/6.",
        "Simplify early when you can — the numbers stay small and the answer is easier to check."
      ] },
      { type: "h", text: "Mixed numbers" },
      { type: "p", text: "Turn mixed numbers into improper fractions before multiplying or dividing. For addition and subtraction you can keep the whole parts separate, but converting is usually safer." },
      { type: "tip", text: "If an answer looks bigger than you expected, estimate first. 7/8 + 3/4 should be close to 1.6, so an answer of 10/12 is a signal that something went wrong." }
    ]
  },
  {
    id: "g2",
    title: "Percentages, ratios & proportions",
    description: "The three percentage moves that cover almost every exam question, plus how ratios actually work.",
    topic: "Percentages",
    tags: ["Ratios", "Proportions", "Percent change"],
    subject: "Math",
    categories: ["percentages"],
    mediaType: "guide",
    featured: true,
    keywords: ["percent increase", "percent decrease", "cross multiply", "unit rates", "proportions"],
    read: "7 min read",
    topics: ["Percent change", "Ratios", "Proportions"],
    content: [
      { type: "p", text: "Percent means “per hundred”. 37% is 37/100 = 0.37. Almost every percentage question is just a choice between those two forms." },
      { type: "h", text: "Finding a percentage: pick your tool" },
      { type: "ul", items: [
        "Decimal: 18% of 250 → 0.18 × 250 = 45.",
        "Fraction: 25% of 80 → 1/4 × 80 = 20.",
        "Anchor: 15% of 60 → 10% is 6, 5% is 3, so 15% is 9."
      ] },
      { type: "p", text: "The anchor method is the one to practise. Once you can find 10% and 1% in your head, you can build any percentage out of them." },
      { type: "h", text: "Increase and decrease" },
      { type: "p", text: "A 20% increase is the original amount plus 20% of it — which is the same as multiplying by 1.20. A 20% decrease is multiplying by 0.80. One multiplication instead of two steps." },
      { type: "formula", text: "new = old × (1 ± r)" },
      { type: "h", text: "Percentage change" },
      { type: "p", text: "When a question asks “by what percent did it change?”, divide the change by the original value — not by the new one." },
      { type: "formula", text: "change % = (new − old) / old × 100" },
      { type: "p", text: "A price going from 80 to 100 is a 25% increase. Going back from 100 to 80 is only a 20% decrease. Same change of 20, different base." },
      { type: "h", text: "Ratios and proportions" },
      { type: "p", text: "A ratio compares parts. 3 : 5 means 3 parts to 5 parts, so 8 parts in total. To scale a ratio, multiply or divide both sides by the same number." },
      { type: "p", text: "A proportion says two ratios are equal. Cross-multiply to solve it: if a/b = c/d, then a·d = b·c." },
      { type: "formula", text: "a/b = c/d  ⇔  a·d = b·c" },
      { type: "tip", text: "Always ask “percent of what?”. A 50% discount on an already-discounted item is not 100% off — the second percentage is of the smaller price." }
    ]
  },
  {
    id: "g3",
    title: "Linear equations & slope",
    description: "From “solve for x” to reading a graph, with the two formulas worth keeping in your head.",
    topic: "Linear equations",
    tags: ["Slope", "Graphing", "Algebra"],
    subject: "Math",
    categories: ["algebra"],
    mediaType: "guide",
    featured: true,
    keywords: ["solve for x", "y intercept", "rise over run", "linear graphs", "systems of equations"],
    read: "8 min read",
    topics: ["Solving for x", "Slope", "Graphs"],
    content: [
      { type: "p", text: "A linear equation is a straight line in disguise. y = mx + b is the whole idea: m is how steep the line is, and b is where it crosses the y-axis." },
      { type: "h", text: "Solving: undo, in reverse" },
      { type: "p", text: "Think of the equation as a set of operations applied to x. To get x alone, undo them in reverse order — and do the same thing to both sides." },
      { type: "p", text: "3x + 5 = 20 → subtract 5 from both sides: 3x = 15 → divide both sides by 3: x = 5." },
      { type: "p", text: "Check by substituting: 3(5) + 5 = 20. Checking takes ten seconds and catches most slips." },
      { type: "h", text: "Slope is rise over run" },
      { type: "formula", text: "m = (y₂ − y₁) / (x₂ − x₁)" },
      { type: "p", text: "Positive slope climbs left to right, negative slope falls, zero is flat, and an undefined slope is a vertical line. If you can say which way the line leans, you already know the sign of m." },
      { type: "h", text: "Special cases worth knowing" },
      { type: "ul", items: [
        "Parallel lines have the same slope.",
        "Perpendicular lines have slopes that multiply to −1.",
        "A horizontal line is y = b; a vertical line is x = a."
      ] },
      { type: "tip", text: "If two points give you the same x, the slope formula divides by zero — the line is vertical, and that is the answer." }
    ]
  },
  {
    id: "g4",
    title: "Area, perimeter & volume",
    description: "A one-page reference for the shapes that show up in exams — and the unit mistake almost everyone makes.",
    topic: "Geometry",
    tags: ["Area", "Perimeter", "Volume", "Measurement"],
    subject: "Math",
    categories: ["geometry"],
    mediaType: "guide",
    featured: true,
    keywords: ["surface area", "unit conversion", "circle area", "3d shapes", "geometry formulas"],
    read: "5 min read",
    topics: ["Formulas", "Units", "3D shapes"],
    content: [
      { type: "p", text: "Perimeter is the fence, area is the paint, volume is the water. If you know which one the question is asking for, you are already halfway there." },
      { type: "h", text: "The formulas" },
      { type: "table", head: ["Shape", "Area / volume", "Notes"], rows: [
        ["Rectangle", "A = l × w", "P = 2(l + w)"],
        ["Triangle", "A = ½ × b × h", "h is the perpendicular height"],
        ["Circle", "A = πr²", "C = 2πr"],
        ["Trapezium", "A = ½(a + b)h", "a and b are the parallel sides"],
        ["Prism / cylinder", "V = area of cross-section × length", "Cylinder: V = πr²h"],
        ["Cone / pyramid", "V = ⅓ × base area × height", "Cone: V = ⅓πr²h"]
      ] },
      { type: "p", text: "Use the same unit throughout, then label your answer: cm for length, cm² for area, cm³ for volume." },
      { type: "h", text: "The scale trap" },
      { type: "p", text: "Double every side of a shape and the area becomes four times bigger, while the volume becomes eight times bigger. Area scales with the square, volume with the cube." },
      { type: "formula", text: "×2 sides → ×4 area → ×8 volume" },
      { type: "h", text: "Before you move on" },
      { type: "ul", items: [
        "Write the formula down before substituting numbers.",
        "Keep π as π until the last step.",
        "Sanity-check the size: a room measured in cm² means you missed a conversion."
      ] },
      { type: "tip", text: "Convert units first, calculate second. 1 m² is 10,000 cm², not 100 — that one catches everyone." }
    ]
  },
  {
    id: "g5",
    title: "Mental math: the 10% + 1% toolkit",
    description: "Build almost any percentage in your head by finding 10% and 1% first, then adding the pieces.",
    topic: "Mental Math",
    tags: ["Percentages", "Estimation", "Mental math"],
    subject: "Math",
    categories: ["percentages"],
    mediaType: "short",
    featured: false,
    keywords: ["percent of a number", "estimation", "shop discounts", "tips", "quick maths"],
    read: "4 min read",
    content: [
      { type: "p", text: "Most mental percentage questions are not really about percentages. They are about finding 10%, finding 1%, and combining those two pieces until you reach the number you need." },
      { type: "h", text: "The two anchors" },
      { type: "ul", items: [
        "10% is one decimal place to the left: 10% of 240 is 24.",
        "1% is two decimal places to the left: 1% of 240 is 2.4.",
        "5% is half of 10%, and 20% is double 10%."
      ] },
      { type: "h", text: "Build the percentage you need" },
      { type: "p", text: "For 35% of 80, take three 10% pieces (24) and one 5% piece (4). The answer is 28. For 17%, take 10% plus seven 1% pieces. No calculator, no long multiplication." },
      { type: "formula", text: "35% = 10% + 10% + 10% + 5%" },
      { type: "p", text: "Discounts work the same way. 30% off means you pay 70%. Find 70% directly instead of finding 30% and subtracting — one step, fewer chances to slip." },
      { type: "tip", text: "Practise with prices you actually see. A ₹1,200 jacket at 25% off is 1,200 − 300 = 900, and you can check it in about three seconds." }
    ]
  },
  {
    id: "g6",
    title: "AMC 10: counting & probability starters",
    description: "Complementary counting, casework and the multiplication principle — the three moves behind most early AMC counting problems.",
    topic: "Counting & Probability",
    tags: ["AMC 10", "Counting", "Probability", "Casework"],
    subject: "Math",
    categories: ["counting-probability"],
    mediaType: "guide",
    featured: true,
    keywords: ["complementary counting", "permutations", "combinations", "casework", "competition math"],
    read: "10 min read",
    content: [
      { type: "p", text: "Counting problems look creative, but most AMC questions are built from three moves: multiply independent choices, count the complement, and split into clean cases." },
      { type: "h", text: "The multiplication principle" },
      { type: "p", text: "If one choice can be made in m ways and a second in n ways, the pair can be made in m × n ways. This is the engine behind permutations and combinations." },
      { type: "formula", text: "independent choices: m × n" },
      { type: "p", text: "Arranging n distinct objects gives n!. Choosing r of n objects without caring about order gives C(n, r) = n! / (r!(n − r)!). If order matters, use P(n, r) instead." },
      { type: "h", text: "Complementary counting" },
      { type: "p", text: "When “at least one” appears, count the opposite. The number of outcomes with at least one head in five flips is 2⁵ minus the one outcome with no heads: 31." },
      { type: "h", text: "Casework" },
      { type: "ul", items: [
        "Split on the thing that changes the structure — the first digit, the repeated letter, the largest value.",
        "Make the cases disjoint so nothing is counted twice.",
        "Check that the cases cover every possibility before you add them."
      ] },
      { type: "tip", text: "Write the total first, then subtract the forbidden outcomes. On a timed contest, counting what you do not want is often half the work." }
    ]
  },
  {
    id: "g7",
    title: "AMC 10: number theory toolkit",
    description: "Divisibility, prime factorisation, modular arithmetic and the remainder tricks that turn long AMC problems into one line.",
    topic: "Number Theory",
    tags: ["AMC 10", "Divisibility", "Modular arithmetic", "Primes"],
    subject: "Math",
    categories: ["number-theory"],
    mediaType: "guide",
    featured: false,
    keywords: ["mod", "remainders", "gcd", "lcm", "prime factorisation", "competition math"],
    read: "9 min read",
    content: [
      { type: "p", text: "Number theory questions reward one habit: stop calculating the number and start looking at its structure. Divisibility, factors and remainders are three views of the same structure." },
      { type: "h", text: "Divisibility tests worth knowing" },
      { type: "ul", items: [
        "3 and 9: add the digits. 1,284 → 15, so it is divisible by 3 but not 9.",
        "4: look at the last two digits. 7,316 ends in 16, so it is divisible by 4.",
        "11: alternate-sum the digits. 4,917 → 4 − 9 + 1 − 7 = −11, a multiple of 11."
      ] },
      { type: "h", text: "Prime factorisation" },
      { type: "p", text: "Every integer greater than 1 has one prime factorisation. Write numbers as products of primes and most questions become bookkeeping: the GCD uses the smallest power of each prime, the LCM uses the largest." },
      { type: "formula", text: "72 = 2³ × 3²   90 = 2 × 3² × 5   gcd = 2 × 3² = 18" },
      { type: "h", text: "Modular arithmetic" },
      { type: "p", text: "“Remainder when divided by n” is the same as working modulo n. You can add, subtract and multiply remainders freely, which turns huge powers into short cycles." },
      { type: "formula", text: "a ≡ b (mod n)  ⇒  a + c ≡ b + c (mod n)" },
      { type: "tip", text: "For “last digit” questions, work modulo 10. Powers of 3 cycle 3, 9, 7, 1 — so the 2026th power ends in 9 because 2026 leaves remainder 2." }
    ]
  },
  {
    id: "g8",
    title: "AMC 10: geometry shortcuts",
    description: "Similar triangles, power of a point and coordinate geometry — the shortcuts worth memorising before a contest.",
    topic: "Geometry",
    tags: ["AMC 10", "Geometry", "Similar triangles", "Coordinates"],
    subject: "Math",
    categories: ["geometry"],
    mediaType: "video",
    featured: false,
    keywords: ["power of a point", "angle chasing", "area ratios", "competition math", "amc geometry"],
    read: "7 min",
    content: [
      { type: "p", text: "Contest geometry is rarely about a new formula. It is about noticing which known relationship the diagram is hiding, then writing one clean equation." },
      { type: "h", text: "Similar triangles" },
      { type: "p", text: "Two triangles are similar when their angles match. Corresponding sides then share one scale factor, so every length ratio in the figure is the same number." },
      { type: "formula", text: "similar: sides × k, area × k²" },
      { type: "p", text: "Look for parallel lines, shared angles and right angles. Most “find the length” problems are a similar-triangle setup in disguise." },
      { type: "h", text: "Power of a point" },
      { type: "p", text: "For two chords crossing inside a circle, the products of the segments are equal. For a tangent and a secant from the same external point, the tangent squared equals the whole secant times its outside part." },
      { type: "formula", text: "inside: a·b = c·d    outside: t² = s(s + x)" },
      { type: "h", text: "Coordinates as a fallback" },
      { type: "p", text: "If the diagram is messy, place it on the coordinate plane. Slopes prove parallel and perpendicular lines, the distance formula gives lengths, and the midpoint formula handles bisectors." },
      { type: "tip", text: "Draw the diagram twice: once to scale, once as a rough sketch with labels. The second drawing is where the relationship usually becomes obvious." }
    ]
  },
  {
    id: "g9",
    title: "Cells & cellular respiration",
    description: "What each organelle actually does, then how glucose becomes ATP — with the steps USABO questions love to ask about.",
    topic: "Cellular Respiration",
    tags: ["Cells", "Organelles", "ATP", "USABO"],
    subject: "Biology",
    categories: ["biology"],
    mediaType: "guide",
    featured: true,
    keywords: ["mitochondria", "glycolysis", "krebs cycle", "electron transport chain", "usabo", "cell biology"],
    read: "8 min read",
    content: [
      { type: "p", text: "A cell is a factory with departments. USABO questions usually ask not what an organelle is, but what would fail first if it stopped working." },
      { type: "h", text: "The organelles that matter most" },
      { type: "ul", items: [
        "Nucleus: stores DNA and runs transcription.",
        "Ribosome: builds proteins from mRNA.",
        "Rough ER: folds and ships proteins; smooth ER makes lipids and detoxifies.",
        "Golgi: sorts, modifies and packages proteins for delivery.",
        "Mitochondrion: produces ATP through cellular respiration."
      ] },
      { type: "h", text: "Glycolysis" },
      { type: "p", text: "Glucose splits into two pyruvate molecules in the cytoplasm. The net yield is 2 ATP and 2 NADH. No oxygen is required, which is why it happens first and everywhere." },
      { type: "h", text: "The Krebs cycle and electron transport" },
      { type: "p", text: "Pyruvate enters the mitochondrion and becomes acetyl-CoA. The Krebs cycle strips electrons onto NADH and FADH₂ and releases CO₂. Those electrons then drive the electron transport chain, where oxygen is the final acceptor and most of the ATP is made." },
      { type: "table", head: ["Stage", "Location", "Main yield"], rows: [
        ["Glycolysis", "Cytoplasm", "2 ATP, 2 NADH"],
        ["Krebs cycle", "Mitochondrial matrix", "2 ATP, NADH, FADH₂, CO₂"],
        ["Electron transport chain", "Inner membrane", "About 26–28 ATP, water"]
      ] },
      { type: "tip", text: "If a question says “no oxygen”, glycolysis still runs but the Krebs cycle and electron transport chain stall. That single sentence explains most anaerobic-respiration questions." }
    ]
  },
  {
    id: "g10",
    title: "DNA, genetics & heredity",
    description: "From base pairs to Punnett squares: transcription, translation and the probability rules behind inherited traits.",
    topic: "Genetics",
    tags: ["DNA", "Heredity", "Punnett squares", "USABO"],
    subject: "Biology",
    categories: ["biology"],
    mediaType: "guide",
    featured: false,
    keywords: ["transcription", "translation", "alleles", "genotype", "phenotype", "usabo", "mendelian genetics"],
    read: "9 min read",
    content: [
      { type: "p", text: "Genetics is information flow plus probability. Learn the flow once, then treat every inheritance question as a small probability problem." },
      { type: "h", text: "The central dogma" },
      { type: "p", text: "DNA is transcribed into mRNA in the nucleus, then translated into protein at the ribosome. Three bases code for one amino acid, so a change in a single base can change one amino acid or, if it shifts the reading frame, everything downstream." },
      { type: "formula", text: "DNA → mRNA → protein" },
      { type: "h", text: "Alleles and genotypes" },
      { type: "p", text: "A genotype is the pair of alleles an organism carries; a phenotype is what you observe. A dominant allele shows up in the heterozygote, a recessive allele only in the homozygote." },
      { type: "p", text: "In a monohybrid cross Aa × Aa, the offspring genotypes are 1 AA : 2 Aa : 1 aa, so the phenotype ratio is 3 : 1." },
      { type: "h", text: "Punnett squares as probability" },
      { type: "ul", items: [
        "Each parent contributes one allele per gene.",
        "Fill the grid by combining the row and column alleles.",
        "Count outcomes, then reduce the ratio — do not treat the square as a guarantee for one family."
      ] },
      { type: "tip", text: "For “probability that two children both show the recessive trait”, multiply the single-child probability by itself. Each child is an independent event." }
    ]
  },
  {
    id: "g11",
    title: "USABO: photosynthesis & plant transport",
    description: "Light reactions, the Calvin cycle and how water climbs a plant — condensed into one revision sheet.",
    topic: "Photosynthesis",
    tags: ["Plants", "Photosynthesis", "Transpiration", "USABO"],
    subject: "Biology",
    categories: ["biology"],
    mediaType: "short",
    featured: false,
    keywords: ["calvin cycle", "chlorophyll", "xylem", "phloem", "transpiration", "usabo", "plant biology"],
    read: "5 min read",
    content: [
      { type: "p", text: "Photosynthesis turns light, water and carbon dioxide into sugar. Plant transport is the logistics network that keeps the raw materials arriving and the sugar moving." },
      { type: "h", text: "The light reactions" },
      { type: "p", text: "In the thylakoid membrane, chlorophyll absorbs light and splits water. The electrons released travel down an electron transport chain, producing ATP and NADPH. Oxygen is a by-product of splitting water, not the point of the reaction." },
      { type: "h", text: "The Calvin cycle" },
      { type: "p", text: "In the stroma, ATP and NADPH power the fixation of CO₂ into a three-carbon sugar. Rubisco attaches CO₂ to RuBP, and the cycle regenerates RuBP so it can run again." },
      { type: "formula", text: "6 CO₂ + 6 H₂O + light → C₆H₁₂O₆ + 6 O₂" },
      { type: "h", text: "Moving water and sugar" },
      { type: "ul", items: [
        "Xylem carries water and minerals upward from the roots. It is dead tissue and relies on transpiration pull.",
        "Phloem carries sugars from sources to sinks. It is living tissue and uses pressure flow.",
        "Stomata let CO₂ in and water vapour out; guard cells open and close them."
      ] },
      { type: "tip", text: "On a hot, dry day a plant faces a trade-off: close stomata to save water, or keep them open to keep photosynthesising. Most USABO transport questions are really about that trade-off." }
    ]
  },
  {
    id: "g12",
    title: "How to review math without re-reading notes",
    description: "A simple weekly routine: blank-page recall, mixed practice and a mistake log that actually changes your score.",
    topic: "Study Skills",
    tags: ["Study habits", "Revision", "Practice"],
    subject: "Study skills",
    categories: ["study-skills"],
    mediaType: "video",
    featured: false,
    keywords: ["revision", "retrieval practice", "mistake log", "exam prep", "study routine"],
    read: "6 min",
    content: [
      { type: "p", text: "Re-reading notes feels productive because the material looks familiar. That familiarity is exactly the problem: it is not the same as being able to produce the idea from scratch." },
      { type: "h", text: "Blank-page recall" },
      { type: "p", text: "Once a week, close everything and write down everything you remember about a topic. Then open your notes and mark what you missed. The gaps you find are your study list for the next session." },
      { type: "h", text: "Mixed practice" },
      { type: "p", text: "Do not practise one topic for an hour. Mix three or four topics in one set so you have to decide which method to use. That decision is the part exams actually test." },
      { type: "ul", items: [
        "Ten mixed questions beat thirty identical ones.",
        "Give yourself a time limit so you practise choosing, not just computing.",
        "Mark your work immediately, while the reasoning is still fresh."
      ] },
      { type: "h", text: "A mistake log that works" },
      { type: "p", text: "For each wrong answer, write the question type, the exact step that failed, and the corrected step in one sentence. Review the log before the next practice set, not just before the exam." },
      { type: "tip", text: "If you cannot explain a method out loud without notes, you do not know it yet. Explaining is the cheapest test you have." }
    ]
  }
];

const TABS = [
  {
    id: "home",
    label: "Home",
    type: "home",
    eyebrow: "9th grader · math & science",
    name: "Siddharth Srinivasan",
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
  guideCategories: GUIDE_CATEGORIES,
  guideSubjects: GUIDE_SUBJECTS,
  tabs: TABS
};
