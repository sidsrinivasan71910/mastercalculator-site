/* ============================================================
   MASTER CALCULATOR — STUDY GUIDES

   To add a study guide, copy one block below, change the text,
   and paste your Google Doc link into docUrl. This is the only
   file you need to edit.

   Only title and docUrl are required. Everything else is optional:
   - subject  "Math" (default) or "Science"
   - topic    top folder in the sidebar (default "General")
   - section  optional folder inside the topic
   - tags     topics shown under "Inside this guide"
   - read     short time label, e.g. "8 min read"

   docUrl works with either Google Docs link:
   - Share link:     https://docs.google.com/document/d/DOC_ID/edit
   - Published link: https://docs.google.com/document/d/e/2PACX-.../pub
   ============================================================ */

const GUIDE_SUBJECTS = [
  { id: "math", label: "Math" },
  { id: "science", label: "Science" }
];

function guideSlug(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function guideLibrary(list) {
  return list.map(function (entry) {
    var title = String(entry.title || "Untitled guide").trim();
    var subject = String(entry.subject || "Math").trim();
    var topic = String(entry.topic || "General").trim();
    var section = String(entry.section || "").trim();
    var tags = (entry.tags || []).filter(Boolean);
    var keywords = [subject, topic, section, title]
      .concat(entry.keywords || [], tags)
      .filter(Boolean)
      .filter(function (value, index, all) { return all.indexOf(value) === index; });

    return {
      id: entry.id || guideSlug(subject + "-" + topic + "-" + title),
      subject: subject,
      topic: topic,
      section: section,
      title: title,
      description: entry.description || "Free study notes on " + title + ".",
      tags: tags,
      mediaType: "guide",
      keywords: keywords,
      read: entry.read || "Study Guide",
      docUrl: entry.docUrl || entry.guideUrl || "",
      docEmbed: entry.docEmbed || ""
    };
  });
}

const GUIDES = guideLibrary([
  {
    id: "neutralgeometry-axioms",
    title: "Axioms of Neutral Geometry",
    subject: "Math",
    topic: "Neutral Geometry",
    section: "Axioms & Theorems",
    read: "9 min read",
    description: "The basic axioms, or rules, we use to prove other theorems in neutral geometry.",
    tags: ["Neutral Geometry", "Axioms", "Euclidean"],
    docUrl: "https://docs.google.com/document/d/e/2PACX-1vS4OT1LPiBGB34HimFezA7Bl_6bnbTbrmJ7noAv4_SD3yigKp1qzXbAK4v9-1D1MvZffVpunsRPR72u/pub"
  },
  {
    id: "geometry-trianglecong",
    title: "Triangle Congruence",
    subject: "Math",
    topic: "Geometry",
    section: "Triangles",
    read: "2 min read",
    description: "The four main triangle congruence rules: SAS, SSS, ASA and AAS.",
    tags: ["Geometry", "Triangle", "Euclidean", "Congruence"],
    docUrl: "https://docs.google.com/document/d/1S1-a81FcJ9CaMdPDX9aKY6eoIi-bhcowXE7p7Ezco5k/edit?tab=t.0"
  },
  {
    id: "geometry-quadrilateraltheorems",
    title: "33 Basic Quadrilateral Theorems",
    subject: "Math",
    topic: "Geometry",
    section: "Quadrilaterals",
    read: "15 min read",
    description: "A reference list of 33 basic theorems for trapezoids, kites, rhombuses, parallelograms, rectangles and squares.",
    tags: ["Geometry", "Quadrilateral", "Euclidean", "Theorem"],
    docUrl: "https://docs.google.com/document/d/e/2PACX-1vSo7SDCP8E5UShl2feM7p0ODRfH5es_CuFK0UKsRaEZwg35jNdwent6vMxhbDfcfd7ZC2J1ZYIQQnSm/pub"
  },
  {
    id: "Biochem-ElementsofLife",
    title: "Elements of Life",
    subject: "Science",
    topic: "Biology",
    section: "Chemistry of Life",
    read: "3 min read",
    description: "A small table that shows which macromolecules contain which molecules.",
    tags: ["Biology", "Chemistry", "Elements", "CHNOPS"],
    docUrl: "https://docs.google.com/document/d/1j2UFvH6nIrU6mDsrz4FQaOdC_ORrxtjFr7MOLMVdg-g/edit?tab=t.0"
  },
  {
    id: "Biochem-Macromolecules",
    title: "Macromolecules",
    subject: "Science",
    topic: "Biology",
    section: "Chemistry of Life",
    read: "15 min read",
    description: "A reference to all 4 basic macromolecules and their basic details.",
    tags: ["Biology", "Chemistry", "Carbohydrates", "Lipids", "Proteins", "Nucleic Acids", "Monomers", "Polymers"],
    docUrl: "https://docs.google.com/document/d/1ofHxb5785rwDUSBVclJRHDhXoWfY7eKXvk4wVciTExg/edit?tab=t.0"
  }
]);

const STUDY_GUIDES_TAB = {
  id: "study-guides",
  label: "Study Guides",
  statLabel: "Study Guides",
  type: "guide",
  kicker: "03 — Study Guides",
  heading: "Free notes for exam prep",
  description: "Study guides I made for my own classes, written the way I'd explain it to a friend before an exam. Open one on the left to read it here or in a new tab.",
  notice: "Work in progress — more study guides are coming soon.",
  items: GUIDES
};
