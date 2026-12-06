# case-study

A case study page about a finished web project, for the agency's own site: the copy drafted from the repository, looping recordings of the live product inside laptop and phone frames, and a local HTML preview in the site's own look, before anything goes into WordPress.

## Install

```bash
npx degit bumbeishvili/claude-skills/plugins/case-study/skills/case-study .claude/skills/case-study
mkdir -p .agents/skills && ln -s ../../.claude/skills/case-study .agents/skills/case-study
```

Needs `npx`. The first line installs the skill for Claude Code, the second links it for Codex. Invoke with `/case-study` in Claude Code or `$case-study` in Codex, plus the address of a case study on the site that the team likes, or ask for a case study about the project.

Playwright, globally, once per machine:

```bash
npm i -g playwright && playwright install chromium
```

Node does not search npm's global directory, so run scripts with `NODE_PATH` set:

```bash
NODE_PATH="$(npm root -g)" node .claude/skills/case-study/outline.cjs <example address>
```

The recorder also needs an ffmpeg with H.264. Set `FFMPEG=<path>`, or install the explainer-video skill, whose `setup.sh` brings one.

## What it covers

The order of work: agree the page, read the site's case studies, draft the copy, record the scenes, build the preview, show it, and only then create a WordPress draft.

- `read-all.cjs` reads every case study the site already has, in full, and prints their word counts, so the new one is written to the house style.
- `outline.cjs` reads one page closely: its kind, then each section with its headings, word count, media and background.
- `site-shell.cjs` saves the site's stylesheet, fonts, header and footer, so the preview opens from a file and looks like the site. None of the site's scripts run in it.
- `capture.cjs` records a scene of the running product one exact frame at a time, with a drawn cursor or fingertip that moves with the real pointer. Only the product's own host is loaded, so analytics and cookie dialogs stay out.
- `page-kit.cjs` draws a current laptop and phone around the recordings, plays them while they are on screen, and moves the page's parts into place on scroll. Visitors who ask for reduced motion get a still page.
- `check.cjs` opens the preview at desktop and phone widths and reports fonts, sideways scroll, recordings that did not load and gaps still waiting for someone's words.
- `templates/` holds the copy draft, a scenes file and a page in the markup of infogr8.com's case study template.
- `wordpress/` makes the draft in WordPress through a signed-in browser window: copy an existing case study, upload, fill the fields from a plan, swap stills for animated pictures, and check the preview. Each case study keeps its settings and records in its own `wordpress/` folder, and the scripts refuse files or posts that are not that case study's.
- `section-video.cjs` renders a preview section, devices and all, as a video, the source of each animated picture.

Quotes are never written for their authors: the page shows a marked gap until the person supplies one.

## First run

A data hub, November 2026: a preview that passed the check at 1440 and 390 px, a Google Doc for the team, and a draft case study on infogr8.com with five animated sections.
