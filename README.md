# Master Calculator

A small, dependency-free website for the Master Calculator channel: a home page,
lessons, shorts, study guides, and Block Theorem shorts. Plain HTML, CSS and JavaScript — no build step, no framework, no sign-up.

The look is a clean editorial sans pairing: **Plus Jakarta Sans** for headings,
**Inter** for body copy, on a deep slate-navy page (`#0B1120`) with soft
blue-white text. Generous spacing, one soft blue light source, and quiet motion
(a drawn parabola, a floating graph card, scroll reveals, small hover lifts).
Dark is the default; the sun button switches to a light version and remembers
your choice.

## Run it

Just open `index.html` in a browser. That's it.

If you prefer a local server (recommended, so links and fonts behave exactly like
on the real internet):

```bash
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## The files you edit

Almost everything lives in **`js/data.js`**. Study guides have their own small
file, **`js/guides.js`**, so adding one is a short, self-contained edit. Neither
one requires touching `index.html`.

| What | Where |
| --- | --- |
| YouTube, Instagram + email links | `js/data.js` → `SITE` |
| Opening animation tagline + skip label | `js/data.js` → `INTRO` |
| Captions for any YouTube video | `js/data.js` → `VIDEO_CAPTIONS` (keyed by video ID) |
| Home page intro (name, badge, one-paragraph bio) | `js/data.js` → first object in `TABS` |
| Lesson subjects → topics → videos | `js/data.js` → `LESSONS` |
| Short subjects → topics → videos | `js/data.js` → `SHORTS` |
| Tab order, labels and intro text | `js/data.js` → `TABS` |
| Study Guide subjects | `js/guides.js` → `GUIDE_SUBJECTS` |
| Study Guides and Google Doc links | `js/guides.js` → `GUIDES` |
| Videos added automatically from YouTube | `js/videos.generated.js` |

### Add a lesson or short

Lessons live in `LESSONS`; short-form videos live in `SHORTS`. Both use the same
shape: **subject → topics → videos**. Add a subject object, a topic inside it,
then a video inside that:

```js
const LESSONS = videoLibrary("lesson", [
  {
    subject: "Math",
    topics: [
      {
        name: "Fractions",
        videos: [
          {
            title: "Adding fractions",
            duration: "4:05",
            glyph: "½",
            tone: 1,
            link: "https://www.youtube.com/watch?v=VIDEO_ID",
            description: "A quick walkthrough of common denominators.",
            tags: ["Simplifying fractions", "Mixed numbers"],
            popular: true
          }
        ]
      }
    ]
  }
]);
```

A video only needs a `title` and `link`. Everything else is optional:

- `link` — paste the full YouTube URL. `youtu.be/...` and `/shorts/...` work too.
  Leave it empty and the preview still looks right, but the pane links to your
  channel instead of embedding.
- `description` — one or two sentences shown in the reading pane.
- `duration` — used in the sidebar and the watch-time badge.
- `glyph` / `tone` — the small symbol and colour on the thumbnail (`tone` is 1–4).
- `tags` — extra search words.
- `popular: true` — puts the video in the Home page row.
- `questions` — optional practice quiz (see below).
- `id` — optional. If omitted, one is generated from subject, topic and title.

Video descriptions (captions shown with videos) are editable in `data.js`.
Hand-written videos use their `description` field. To replace a synced video's
YouTube description, add its 11-character video ID to `VIDEO_CAPTIONS`:

```js
const VIDEO_CAPTIONS = {
  "VIDEO_ID": "Your corrected caption."
};
```

Overrides apply to hand-written and automatically synced videos, and remain in
place when the video list refreshes.

New subjects and topics appear in first-seen order, so reordering the arrays
reorders the sidebar. The `kind` value is supplied by `videoLibrary`; do not add
it by hand.

`js/videos.generated.js` is written by the sync script and merged on top of these
hand-written lists. Anything already in `LESSONS` or `SHORTS` is skipped, so you
can move a video into the hand-written lists at any time to give it a nicer
description, tags or quiz.

### Add practice questions

Videos can include an interactive multiple-choice quiz underneath the preview.
Add a `questions` array to the video object:

```js
questions: [
  {
    question: "Which fraction is equivalent to 0.5?",
    options: ["1/5", "1/2", "2/5"],
    correctIndex: 1
  }
]
```

`correctIndex` counts from `0`, so `1` means the second option. Visitors get
instant right/wrong feedback and a running score. There is no login and nothing
is saved. Every video in `data.js` has a commented template to copy.

### Add a study guide

The Study Guides tab is a two-column reader. The left sidebar lists
**subjects → topics → sections → guides**; selecting a guide renders it in the
pane on the right. For example:

```
Math
└─ Geometry
   └─ Quadrilaterals
      └─ 33 Basic Quadrilateral Theorems
```

A guide is one object in `GUIDES` at the top of **`js/guides.js`**, and only
`title` and `docUrl` are required:

```js
{
  title: "Linear equations",
  docUrl: "https://docs.google.com/document/d/DOC_ID/edit",
  subject: "Math",                 // optional, defaults to "Math"
  topic: "Algebra",                // optional, defaults to "General"
  section: "Solving equations",    // optional folder inside the topic
  description: "One sentence about the guide.",   // optional
  tags: ["Solving for x", "Slope", "Graphing"],   // optional, shown above the doc
  read: "8 min read"               // optional, defaults to "Study Guide"
}
```

That's it — the site fills in the `id`, search keywords and `mediaType`.
Everything else is optional, so a new guide is usually just a title, a link and
a couple of words for where it belongs. Both folder levels come from the guide
itself, so there is no separate registry to update:

- `topic` is the top folder (Geometry, Neutral Geometry, …)
- `section` is the folder inside it (Quadrilaterals, Axioms & Theorems, …)

Reuse an existing name to add to that folder, or type a new name and the folder
appears automatically. Leave `section` out and the guide sits directly under its
topic. Subject matching ignores case, so `"Math"` and `"math"` are the same.

`docUrl` is where the guide lives. Paste either the normal share link or the
**published-to-web** link for a Google Doc, Sheet, Slides deck or Drive file.
Published links are detected automatically:

```js
docUrl: "https://docs.google.com/document/d/e/2PACX-.../pub"
docUrl: "https://docs.google.com/document/d/DOC_ID/edit"
docUrl: "https://docs.google.com/presentation/d/DECK_ID/edit"
docUrl: "https://drive.google.com/file/d/FILE_ID/view"
```

Both link styles work — use whichever previews better for that document:

- **Share link** (`.../d/DOC_ID/edit`) → previews via Google's `/preview` view.
  The document needs "Anyone with the link can view" sharing.
- **Published link** (`.../d/e/2PACX-.../pub`) → previews via Google's embed view.

If neither preview looks right, add an optional `docEmbed` with any embeddable
URL and the site uses it directly for the preview while `docUrl` stays the
**Open in new tab** destination:

```js
docUrl: "https://docs.google.com/document/d/DOC_ID/edit",
docEmbed: "https://docs.google.com/document/d/DOC_ID/preview"
```

The reader builds a live preview and adds an **Open in new tab** button. If the
preview cannot load, a fallback link under it opens the document too. Other
links (Notion, a PDF, a website) become an external-link card instead.

The `tags` appear as an **“Inside this guide”** list above the document, so the
pane has structure even before the document loads. If `docUrl` is empty, a
designed “full guide coming soon” card fills the space until you add it.
`guideUrl` is still supported as an alias for `docUrl`.

The Study Guides tab includes a work-in-progress notice. Edit the tab label,
heading, description and notice in `STUDY_GUIDES_TAB` in `js/guides.js`.

`GUIDE_SUBJECTS` at the top of `js/guides.js` controls the top-level units in
the sidebar — currently **Math** and **Science**. To add a subject, add one line
there and use its `id` or label on a guide. Leaving `subject` blank puts a guide
under "Math".

The sidebar remembers the last guide you opened and whether you collapsed the
contents panel. On screens narrower than 980 px the sidebar becomes a slide-out
drawer opened with the **Contents** button. The pane always shows every match
while you search; clearing the search restores the full tree.

### Add a whole new tab

1. Make a new library, for example
   `const PHYSICS = videoLibrary("lesson", [ ... ])`, using the same
   subject → topics → videos shape as `LESSONS`.
2. Copy an object in `TABS`, give it a new `id` and `label`, and set
   `items: PHYSICS`.
3. Pick a `type`: `"video"`, `"guide"` or `"home"`. Video tabs get the
   two-column library automatically; add `countWord: "short"` to use "short"
   in the counts, the way the Shorts tab does.

The header tabs, footer links, sidebar tree, search bar and reader are all
generated from that list. Tab ids become the URL hash (`#physics`), so they are
shareable.

### The Home tab

The first tab uses `type: "home"` and has no `items`. Edit its `name`, `eyebrow`
and `paragraphs` right in `TABS`. The hero is deliberately minimal — badge,
headline, one short intro and two buttons — so keep `paragraphs` to a sentence
or two; the first entry is the lede. The old `tags` field is no longer used.
The "Find what you need" cards underneath are built from the other tabs
automatically, so a new tab appears there too.

The "A few videos to start with" row is built from `popular: true` flags across `LESSONS` and `SHORTS`. That keeps the three front-page picks under your control as the channel grows. Clicking one opens its tab with that video already selected.

### Search and the library layout

Every content tab gets these automatically — there is nothing to configure.

- The magnifier opens a search field for that tab. It matches titles,
  descriptions, subjects, topics, keywords, card tags and extra search tags in
  real time. Press Escape or the X to clear it. While reading, pressing `/`
  (outside a text field) opens and focuses the current tab's search.
- The search field suggests the specific tags used in that tab, so typing
  "frac" offers "Fractions" and "Simplifying fractions" — picking one searches
  for it directly.
- Lessons and Shorts share the Study Guides layout: a collapsible contents tree
  on the left built from each item's `subject` and `topic`, and the video in the
  pane on the right. Study Guides build their tree from the `subject` and
  `topic` fields on each guide, grouped under `GUIDE_SUBJECTS`.
- Selecting a video or guide opens it in the pane and expands the unit and
  chapter that contain it. Unit and chapter counters always reflect the content,
  not the current search.
- The **Contents** button opens the sidebar drawer on mobile and collapses or
  expands the sidebar on desktop. Each tab remembers what you collapsed.
- Search filters the tree in place. The visible match count and the screen-reader
  status both update, and clearing the search restores the full tree.

Every `id` in the content must be unique across all tabs — that is how a Home
popular card knows which video to select. Auto-synced IDs are prefixed with `yt-`.

## Opening animation

A short title card plays before the site on every full page load or refresh.
It uses the logo in `assets/logo.svg`, a neon calculator mark and the tagline
from `INTRO` in `js/data.js`.

- Add `?intro=0` to the URL to skip it for that load.
- It is skipped automatically when the visitor has `prefers-reduced-motion`
  turned on.
- Visitors can skip it with the button, by clicking anywhere, or with `Esc`.
- The timing and visuals live in `css/style.css` (search for “opening
  animation”) and `js/main.js` (`setupIntro`). The copy is in `INTRO`.

## Google Analytics

`index.html` includes a commented-out GA4 snippet in the `<head>`. Replace both
`G-JH3ZS60KXH` placeholders with your Measurement ID, then remove the comment
markers around the two script tags.

## Automatic YouTube sync

`scripts/fetch-videos.js` reads the channel RSS feed
(`UC7q3mq7FkHy3jIsWntT5OYg`), works out which uploads are Lessons and which are
Shorts, guesses a subject and topic, and writes `js/videos.generated.js`. The site
merges that file into `LESSONS` and `SHORTS` at load time and skips duplicates.
Uploads mentioning “Block Theorem” or Minecraft in the title or description are
automatically grouped under Block Theorem; do not add them as hand-written
examples in `js/data.js`.

Run it by hand any time:

```bash
npm run update-videos
```

To correct a guess, add the video ID to `scripts/video-overrides.json`:

```json
{
  "dQw4w9WgXcQ": {
    "subject": "Math",
    "topic": "Fractions",
    "glyph": "½",
    "tone": 2,
    "popular": false
  }
}
```

`.github/workflows/update-videos.yml` runs the script on a schedule (and on
demand from **Actions → Update videos**). When it finds a new video it commits
`js/videos.generated.js` and deploys Firebase Hosting.

## GitHub + Firebase setup

The repository lives at
<https://github.com/sidsrinivasan71910/mastercalculator-site>. The workflow needs
one repository secret, `FIREBASE_SERVICE_ACCOUNT_MASTERCALCULATOR_SITE`, so
GitHub Actions can deploy to the `mastercalculator-site` Firebase project. It is
already installed; the first workflow run completed successfully.

If you ever need to recreate the secret and let Firebase authorize GitHub
Actions again, run this single command from the project folder:

```bash
firebase init hosting:github
```

Pick the repository and accept the defaults. It signs in to GitHub, creates a
service account, uploads the secret, and writes deploy workflows. For a manual
deploy from this folder:

```bash
npm run deploy
```

## Automatic deploy on every commit

A local git hook deploys the live site after every commit, so changes appear at
<https://mastercalculator-site.web.app> without any extra step:

```bash
npm run install-deploy-hook   # one-time setup
```

- Every `git commit` triggers `firebase deploy --only hosting` in the
  background; the commit itself is never blocked or slowed.
- The automated YouTube-sync commits are skipped (that workflow deploys itself).
- Progress is logged to `.git/firebase-deploy.log`.
- Turn it off with `rm .git/hooks/post-commit`.
- A fresh clone needs the one-time setup command again (hooks live in `.git`).

## Files

```
index.html                  shell: header, tab hosts, graph template
css/style.css               all styling, dark + light + seasonal accents
js/data.js                  links, lessons, shorts, tabs and Home copy
js/guides.js                study guides (the only file to edit to add one)
js/videos.generated.js      auto-synced YouTube uploads (do not edit)
js/main.js                  tabs, search, home graph, layouts and previews
js/calc-engine.js           expression parser, formatting and calculator tools
js/calculator.js            expandable calculator, graph panel and tool tabs
scripts/fetch-videos.js     RSS → videos.generated.js
scripts/install-deploy-hook.sh  auto-deploy after every commit
scripts/video-overrides.json  optional per-video fixes
.github/workflows/update-videos.yml  scheduled sync + Firebase deploy
assets/favicon.svg          neon calculator icon
assets/apple-touch-icon.png  home-screen icon
assets/og-card.png          social share card (1200 × 630)
site.webmanifest            app name, icons and browser theme colors
```

## Nice details already included

- Tabs are generated from data, work with the keyboard (arrow keys, Home, End),
  and are deep-linkable (`#home`, `#lessons`, `#shorts`, `#study-guides`).
  Old `#videos` links open Lessons.
- Light and dark theme, remembered in `localStorage`.
- Subtle automatic seasonal accents (winter / spring / summer / autumn) based on
  the visitor's month, shown as a soft corner wash, a tinted live dot and a small
  footer label. The blue brand accent, contrast and theme toggle stay the same.
- The Home graph opens into an expanded calculator, with optional full-screen
  viewing, expression history, graphing, algebra, geometry, statistics,
  conversions and science lookup.
  Clear all resets the expression and the active calculator tool.
- Calculator results use grouped, non-breaking numeric displays, a one-click
  Copy result button with confirmation, and a Stats panel that updates as its
  data is typed, pasted or cleared.
- A thin reading-progress bar under the header tracks scroll position, the
  Home wordmark has a slow gradient drift in both themes, and a floating
  back-to-top button appears after one screen of scrolling.
- Search and in-page anchors play nicely with tabs: `/` jumps into the current
  section's search, and links like “Back to top” scroll without switching tabs.
- Open Graph and Twitter cards use the 1200 × 630 share image, and the web
  manifest gives the site a proper home-screen icon and name.
- Video previews are dark-tinted thumbnails that blend into the reader; clicking
  one swaps in the inline YouTube player. Lesson quizzes give instant feedback
  and a running score, with no login.
- Responsive from 320 px up, and it respects `prefers-reduced-motion`.
- Per-tab collapsible search and a contents tree with counters that collapses on
  desktop and slides out on mobile, plus a full reading pane with modern sans
  headings and formatted lesson content.
- A hero with no runaway spacing: the header has a fixed height, and the hero is
  sized against `100svh` minus that header. It lands exactly in one screen on
  desktop and typical phones; very narrow screens let it grow instead of clipping.
- Staggered hero entrance, a one-time parabola draw, root points that pop in, a
  slow levitation on the graph card, IntersectionObserver scroll reveals and
  smooth hover lifts — all disabled by `prefers-reduced-motion`.
- A Home-page "A few videos to start with" row driven by `popular: true` in the data file.

## About the logo

The palette, glow and favicon use the same electric-blue family. The uploaded
logo image is not in the repo — drop the file into `assets/` if you want to use
it to swap the SVG favicon or add an `og:image` social preview tag.
