---
name: case-study
description: Make a case study page about a finished web project for the agency's own site (written for infogr8.com's WordPress case studies). Read every case study the site already has, draft the copy in their structure and at their length from facts in the repository, record silent looping videos of the live product (a cursor moving through the real UI on a laptop screen, a fingertip on a phone screen), and build a local HTML preview in the site's own stylesheet, fonts, header and footer, with the recordings inside current laptop and phone frames and motion as the page scrolls. The WordPress draft comes only after the preview is approved. Use when asked for a case study, a portfolio or "our work" page, or an article about a project for the company website; for animated laptop and phone mockups of a web app; or to put such a page into WordPress. Start with read-all.cjs; playbook.md has every call, the traps and the WordPress checks.
---

# Case study

A case study page is made in this order: the words, the recordings, a local preview the
team can open from a file, and only then the site's CMS. The preview is where the team
says what it does not like, so nothing is uploaded or created in WordPress before it is
approved.

| File | What it does |
|---|---|
| [`read-all.cjs`](read-all.cjs) | reads every case study the site has, in full, and prints their word counts: the house style to write to |
| [`outline.cjs`](outline.cjs) | reads one page closely: its kind, then each section with its headings, word count, media and background |
| [`site-shell.cjs`](site-shell.cjs) | saves the site's stylesheet, fonts, header and footer, so the preview looks like the site |
| [`capture.cjs`](capture.cjs) | `record()`: one silent loop of the running product, a frame at a time, with a drawn cursor or fingertip |
| [`page-kit.cjs`](page-kit.cjs) | the laptop and phone frames, looping videos, scroll motion, and the page around them |
| [`section-video.cjs`](section-video.cjs) | renders one preview section, devices and all, as a video frame by frame; the source of an animated WebP |
| [`check.cjs`](check.cjs) | the preview at desktop and phone widths: fonts, sideways scroll, each recording's size against its place, gaps left; saves pictures |
| [`wordpress/`](wordpress/) | the draft in WordPress: signed-in window, duplicate, upload, fill from a plan, animate, inspect, check the preview; the hero video plugin and its install and link scripts |
| [`templates/`](templates/) | `case-study.md` (the copy), `scenes.cjs` (the recordings), `build-page.cjs` (the page), `wordpress/` (a case study's settings and plan) |
| [`playbook.md`](playbook.md) | every call, scene recipes, sizes, the traps, and the WordPress checks |

Scripts need Playwright (`npm i -g playwright && playwright install chromium`, run with
`NODE_PATH="$(npm root -g)"`) and an ffmpeg with H.264: `FFMPEG=<path>`, or the one the
explainer-video skill installs. A project's scripts find this skill through
`CASE_STUDY_SKILL=<this folder>`, or in the project's `.claude/skills/case-study`.

## 1. Agree the page

Settle these with the user before writing:

- **The example.** The address of a case study on their site that they like. It decides
  the sections, their order and how much each one says.
- **What is new this time.** What they want that the example lacks (motion, devices,
  video). Find out who asked for it, since that person judges the preview.
- **The product's address** and whether it may be shown: a public site, or a demo with
  made-up data. Film a demo account and made-up records; real accounts and real people's
  data stay out of the recordings.
- **Whose words appear.** Quotes come from the people named, in their own words. Ask
  the user who will supply the team quote and the client quote.
- **Whether the client has agreed** to a public page about the work.

## 2. Read the site's case studies, all of them

```bash
NODE_PATH="$(npm root -g)" node <skill>/read-all.cjs <the "our work" page> <scratch>/case-studies
NODE_PATH="$(npm root -g)" node <skill>/outline.cjs <example address> <scratch>/example.png
```

`read-all.cjs` writes every case study's full text and prints the word counts. Read the
texts before drafting: one example shows a skeleton, the set shows the house style.
Note down, from what you read:

- the range of word counts, and how many words each section carries;
- what each section is made of (a "solution" section may be a situation, an approach, a
  bulleted list with bold leads, a result, and a line that hands over to the cards);
- what the three cards hold: a label, or a title with a sentence;
- how the live product is linked, and the button's wording;
- colours that repeat on every page (they belong to the site) and colours that change
  per page (they belong to the project).

`outline.cjs` then reads the example closely and saves a picture of it. Look at the
picture for what text cannot say: how images are composed, where backgrounds change.

Then find out how the page type is stored, with the three requests in playbook.md
("WordPress: what to check"). They tell you whether the case study type can be created
through the REST API or needs a wp-admin session, which decides section 7.

## 3. Draft the copy

Copy [`templates/case-study.md`](templates/case-study.md) into the project (keep it out
of the product's git history: a gitignored folder such as `_raw/<site>-case-study/`).

- **Structure and length come from section 2.** Write each section with the parts the
  site's case studies give it, and keep the total inside their range of word counts. A
  draft with the right headings and half the substance reads as unfinished.
- **Write about the work a visitor cannot see.** The recordings already show what the
  product looks like and does, so the text does not walk through its pages. It says how
  the data was checked, how the build was reviewed and by whom, what was tested and
  against what, what else was delivered. Take these from the project's records: its
  tickets, audit reports, notes and git history.
- **Say what you did; never speak for the client.** What the client wanted, needed,
  plans or found hard is theirs to say. Leave such sentences out unless the user or the
  client has supplied them, and ask the user for them when a section depends on it. The
  three "challenge" cards are such a section: without supplied challenges the page has
  no cards (`cards: null`).
- **A count says more than an adjective**: 32 page states tested, 20 chart views. Count
  in the product or its records before writing a number.
- Every statement about the product is one a visitor can check on the live site, or a
  fact in the repository. Read the code or open the page before writing it.
- **Link the live product twice**: by its visible address in the hero, and from the
  button under the summary. Use the address the user gives.
- Use the client's own words for what the product is: its headline, its definitions.
- **Write the way a colleague would describe the project across a desk**: what the
  client had, what was built, what a visitor can do, one plain sentence after another.
  Read each sentence aloud; rewrite any that sounds composed. The first run's draft was
  sent back as machine-written for these three, so write the plain version of each:
  - a tidy cause and effect ("<product> is new, so the hub has to explain it", "It
    created <product> because…"). Say the two facts as two statements and let the reader
    connect them.
  - a heading shaped like a slogan ("One dataset, many questions", "A story before the
    data"). Name the thing in two or three ordinary words ("A lot of data").
  - a short sentence placed for effect ("We led with the story."). Say what is on the
    page ("The home page opens with a short animation that…").
- Where a claim needs evidence you do not have (reach, outcomes, awards, how long it
  took), leave it out and list it under "Still needed".
- A quote is a gap until its author supplies it. Write who is asked, never the quote.
- Follow the project's writing rules (the ai-deslop skill, where installed).

## 4. Record the scenes

Copy [`templates/scenes.cjs`](templates/scenes.cjs) into the case study folder's
`tools/`. Serve the product's production build and point `SITE` at it. One entry per
recording:

- **A laptop pair and a phone pair at least**: the home page scrolling, and one screen
  doing its job, on each device. The hero uses the two home recordings.
- **One idea per scene, 12 to 20 seconds.** The cursor changes something, the page
  answers, hold long enough to read the answer (1.5 to 2.5 seconds).
- **Use `scene.click`, `scene.move` and `scene.scroll`** for everything the viewer
  should see: they move the drawn pointer and the real one together, so hover states
  and tooltips appear where the cursor is.
- **After a tap that changes the page**, call `scene.wait(...)` for the new page before
  the next frame.
- **Film each recording at the size its place shows it**, using the four screens in the
  template: a device in the hero is shown about half as large as one in a band, so its
  recording has a quarter of the pixels. `check.cjs` (section 5) names any recording
  that is soft or larger than any screen shows; re-record those at another `scale`.
- **Give a scene that scrolls a whole page `...SCROLLING`.** Scrolling changes every
  pixel, so it keeps a little less quality to stay light.

```bash
CASE_STUDY_SKILL=<skill> NODE_PATH="$(npm root -g)" node tools/scenes.cjs [filter]
```

Each recording prints its length, size, weight and its SSIM against the frames it was
made from. On the first run chart scenes came out at 0.9993 to 0.9997 and scrolling
scenes at 0.996 to 0.998. A chart scene under 0.999 has lost detail: lower its `crf`.

Then look at every recording before using it: make a contact sheet (playbook.md,
"Looking at a recording") and read it. A click that missed shows as a scene where
nothing changes.

## 5. Build the preview

```bash
node <skill>/site-shell.cjs <example address> preview tools/site-shell
CASE_STUDY_SKILL=<skill> node tools/build-page.cjs
NODE_PATH="$(npm root -g)" node <skill>/check.cjs preview/index.html <scratch>/pictures
```

`tools/build-page.cjs` starts as [`templates/build-page.cjs`](templates/build-page.cjs):
fill `CASE` from the draft, set the brand colours from the product's palette, and name
each recording where it goes. Devices stand beside each other, each one whole: a device
that covers part of another's screen hides the recording under it. Its sections are in the markup of infogr8.com's case
study template. For another site, or once that template has changed, rebuild the
section markup from the example page's own HTML.

`check.cjs` exits 1 with a list when the page scrolls sideways, a part never appears, a
recording does not load or is soft for its place, or nothing plays in the first window.
It also prints each recording's weight and the total. Read its two full-page
pictures and two first-window pictures yourself as well: the check does not judge how
the page looks.

The preview folder holds the page, `assets/` and `media/` only. It contains the site's
licensed font files, so it stays on the team's machines: hand it over as a folder or a
zip, and keep it off public hosts.

## 6. Show it, and change what they do not like

Give the user the path to `preview/index.html` and say which parts the current site
template cannot do yet (section 7). Expect a round of changes: re-record single scenes
with the filter, rebuild, re-run the check.

When the preview is approved, hand the words to the team as a Google Doc with a picture of
each section and the recordings beside it, if they edit copy there before it goes into the
CMS. playbook.md, "Handing the copy over as a Google Doc", has the steps.

## 7. WordPress, after the preview is approved

The site is production. Every step works on one draft that this case study created,
reads before it writes, and saves with "Save Draft" only. Publishing is the user's step.

**Keep each case study's WordPress work in its own folder.** The scripts in
[`wordpress/`](wordpress/) hold no site, post or file names; each takes the path of one
case study's `wordpress/site.json` (start from
[`templates/wordpress/site.json`](templates/wordpress/site.json)). That file names the
admin address, the browser's port, the post type, the ACF field the page is built from,
the case study's media prefix, and, once made, its draft. So:

- every uploaded file's name starts with the case study's prefix, and `upload.cjs`
  refuses a file that does not, or one whose name is already in the library;
- `fill.cjs`, `animate.cjs` and `check-preview.cjs` work on the draft named in that
  case study's `site.json`, and refuse any post that is not that type, or not a draft;
- `duplicate.cjs` refuses when `site.json` already names a draft;
- every record (`uploaded.json`, `plan.json`, `animations.json`) is written beside that
  `site.json`, never in the skill or a shared folder.

Before touching the site, tell the user:

- Files uploaded to the Media Library have public addresses even while the page is a
  draft. They can be deleted for good from the library at any time.
- What the template can show. infogr8.com's hero takes one picture, and WordPress serves
  smaller still copies of it. The hero moves only through the infogr8 Image Video plugin
  ([`wordpress/plugin/`](wordpress/plugin/), installed once per site with `install-plugin.cjs`),
  which shows an MP4 linked to the hero's still (playbook.md, "A moving hero"). Sections
  can animate (below).

The steps, with the calls in playbook.md ("The draft, step by step"):

1. Open the signed-in window (`browser.cjs`, ask first: it is a visible window) and let
   the user sign in; `signed-in.cjs` waits for it.
2. `duplicate.cjs` copies the newest case study with the same layout as a new draft.
3. `inspect.cjs` prints the draft's layouts and every field. Write the case study's
   `plan.json` against that: the values by layout, the layouts to remove and add, the
   title, address, featured image, and the keyphrase the copy carried over.
4. Upload the pictures (`upload.cjs`) and run `fill.cjs` with the plan.
5. Animate the sections: render each with `section-video.cjs`, make an animated WebP,
   upload it, and run `animate.cjs`, which puts each in a content block in place of its
   still.
6. `check-preview.cjs` lists every section, names any words left from the copied case
   study, and checks each animation moves, at a desktop and a phone width.

Give the user the preview link and say what is still a gap (quotes, the hero).

## 8. What stays behind

- In the project, outside git: the draft, `tools/` (scenes, page, the saved shell) and
  `preview/`.
- In the user's notes or memory: the example address, who supplies each quote, what is
  still needed, and which decisions are open.
