# Case study playbook

The calls, the numbers to plan with, the traps, and the WordPress checks. SKILL.md has
the order of work.

## `record()` in capture.cjs

```js
await record({ name, url, out, viewport, scale, pointer, accent, allowHosts, prepare, ready, play });
```

| Option | Meaning |
|---|---|
| `name`, `out` | writes `<out>/<name>.mp4` and `<name>.jpg` (the first frame, used as the video's poster) |
| `url` | the page the scene opens |
| `viewport`, `scale` | the window in CSS px and its pixel density; the video is `viewport × scale` |
| `pointer` | `'mouse'` draws an arrow, `'touch'` a fingertip dot |
| `accent` | the click ring's colour as `"R G B"`, usually the product's brand colour |
| `crf` | how much quality the video keeps: 16 by default, 20 for a scene that scrolls a whole page (see "Quality and weight") |
| `allowHosts` | hosts the page may load from besides its own. Everything else is blocked, which keeps analytics, cookie dialogs and feedback widgets out of the picture and out of the client's reports |
| `prepare(context)` | before the page opens: storage, cookies, routes with made-up data |
| `ready(page)` | until the page is ready to film: data in, the right part scrolled into the window |
| `play(scene)` | the scene |

Inside `play`:

| Call | What happens |
|---|---|
| `scene.hold(seconds)` | the page runs for that long |
| `scene.move(target, seconds)` | the pointer glides to the target; hover states and tooltips follow it |
| `scene.click(target, seconds)` | glides there, clicks with the real pointer, a ring marks the click |
| `scene.scroll(top, seconds)` | scrolls the window to `top` px, eased |
| `scene.wait(pageFunction, arg)` | waits in real time, off camera, until the function is true in the page |
| `scene.hideCursor()` | takes the pointer out of the picture |
| `scene.page` | the Playwright page, for locators and measurements |

A target is a selector, a locator or `{ x, y }`.

### The device screens, and how large to film

Film a recording at the size its place shows it on a high-density screen, no larger. A
recording with too few pixels is soft; one with too many only weighs more. `check.cjs`
prints both numbers for every recording and names the ones to re-record.

| Screen | `viewport` | `scale` | Video | For |
|---|---|---|---|---|
| Laptop | 1440 × 900 | 4/3 | 1920 × 1200 | a laptop in a band, up to about 980 CSS px wide |
| Laptop, hero | 1440 × 900 | 1 | 1440 × 900 | the hero's laptop, about 560 to 640 CSS px |
| Phone | 390 × 800 | 1.5 | 585 × 1200 | a phone in a band, about 260 CSS px |
| Phone, hero | 390 × 800 | 1 | 390 × 800 | the hero's phone, about 140 CSS px |

The laptop frame's screen is 16:10. The phone frame draws a 50 px status bar above its
recording, so the phone is filmed 800 tall. A recording of another shape is cropped by
the frame (`object-fit: cover`).

### How the capture works

Playwright's clock stands in for the page's timers, animation frames and
`performance.now()`. The page moves 1/30 s each time a frame is taken, so a slow machine
makes a recording take longer and never makes it stutter. CSS transitions and Web
Animations follow the browser's real clock; `settle()` pauses each one and sets its
time from the page's time since it first appeared.

### Scene recipes

- **Scroll to something:** measure first, then scroll: `scene.scroll(await topOf(page, 'Heading text'), 1.5)` with `topOf` from the scenes template.
- **A dropdown or custom list:** `scene.click(button)`, `scene.hold(0.3)`, `scene.click(page.getByRole('option', { name }), 0.5)`.
- **A tooltip:** `scene.move({ x, y })` to a point inside the chart, then `scene.hold(1)`.
- **A page change:** `scene.click(link)`, then `scene.wait((ending) => location.pathname.endsWith(ending), '/next')`, then `scene.hold(...)`.
- **A page taller than the window:** scroll in `ready` so the part being filmed is inside the window before the first frame.
- **A loop that restarts cleanly:** end where the scene began (scroll back to the top, switch the option back), then hold half a second.

### Quality and weight

`record()` encodes H.264 with one keyframe for the whole loop, x264's slowest preset and
its animation tuning, and prints the result's SSIM against the frames it was made from
(1 is identical). `crf` sets how much quality is kept: 16 by default, 20 for a scene
that scrolls a whole page.

Measured on the first run (a static production build served locally, 30 frames a second):

| Scene | Size | Settings | Weight | SSIM |
|---|---|---|---|---|
| a cursor working a chart, 17 s | 1920 × 1200 | crf 20, preset slow, default keyframes | 0.75 MB | 0.9992 |
| the same frames | 1920 × 1200 | crf 16, one keyframe, veryslow, animation | 0.56 MB | 0.9997 |
| a home page scrolling, 19.7 s | 1920 × 1200 | crf 20, preset slow, default keyframes | 4.53 MB | not measured |
| the same scene | 1440 × 900 | crf 18, one keyframe | 2.15 MB | 0.9987 |
| | | crf 20, one keyframe | 1.88 MB | 0.9982 |
| | | crf 22, one keyframe | 1.63 MB | 0.9974 |
| the same page on the hero's phone, 16.6 s | 390 × 800 | crf 20, one keyframe | 1.17 MB | 0.9963 |

- One keyframe per loop was the largest saving on scenes where little moves: a third
  off the chart scene, at higher fidelity.
- Filming at the shown size was the largest saving on scrolling scenes: the hero's two
  recordings went from 7.6 MB to 3.1 MB together.
- The page's eight recordings went from 12.0 MB to 6.8 MB.
- At 2x zoom, text in the crf 16 chart scene was as sharp as in the page's own frame.
- `scene.scroll` lands each frame on a whole pixel of the video. At a scale of 4/3 that
  made a scroll 10% smaller (1.52 against 1.69 MB); at a whole scale it changed nothing.
- A 17-second laptop scene took about two minutes to record.

Chart scenes came out at 0.9993 to 0.9997 and scrolling scenes at 0.996 to 0.998. A
chart scene under 0.999 has lost detail: lower its `crf`.

### Looking at a recording

A contact sheet shows a scene at a glance, one frame every 1.5 seconds:

```bash
"$(cat ~/.cache/explainer-video/ffmpeg-path)" -loglevel error -y -i media/scene.mp4 \
  -vf "fps=1/1.5,scale=640:-1,tile=4x3:padding=6:color=white" -frames:v 1 scene-sheet.png
```

Read it for: each click having changed something, the pointer ending where the next
action starts, nothing cut off by the window, no dialog or banner over the page.

### Animated WebP, for a template that takes images only

An image slot plays an animated WebP where it cannot play a video. Half the frame rate
and 1280 px wide:

```bash
"$(cat ~/.cache/explainer-video/ffmpeg-path)" -loglevel error -y -i media/scene.mp4 \
  -vf "fps=15,scale=1280:-2" -c:v libwebp_anim -lossless 0 -q:v 80 -loop 0 -an scene.webp
```

Measured: a chart scene of 0.75 MB as MP4 became 0.63 MB; a page-scroll scene of 4.5 MB
became 6.7 MB. A WebP has no poster and no pause, and it starts loading with the page.

## page-kit.cjs

| Export | Use |
|---|---|
| `laptop(name, label)` | a laptop playing `media/<name>.mp4` |
| `phone(name, label)` | a phone playing it under a status bar |
| `loop(name, label)` | the bare looping video, for a recording that needs no device; wrap it in `<div class="plain-loop">` |
| `gap(what)` | a marked gap where someone's own words will go |
| `escape(text)` | text made safe for HTML |
| `page({ title, shellDir, css, main, mainClass, articleClass })` | the whole page in the site's shell |

Attributes the kit's script and styles act on:

- `data-reveal` on a part makes it rise into place when it scrolls into view. `data-reveal="scale"` also grows it a little. `style="--delay: 120ms"` staggers neighbours.
- `data-count="2.9"` on a figure makes it count up once, with the decimals it was written with.
- `class="float"` around a device makes it drift slowly.
- `--phone-status` on a phone's ancestor sets its status bar colour; match it to the top of the recording.

Recordings play while a third of them is on screen and pause when they leave. A visitor
who asks for reduced motion gets a still page and videos with controls. Without
scripts, everything is visible: the hiding styles apply only once the page's first
script has run.

`label` is the recording's `aria-label`: say what it shows in a sentence.

## Traps met so far

| What you see | Cause | What to do |
|---|---|---|
| `check.cjs` or the console lists `net::ERR_ABORTED` for an `.mp4` | the browser drops a video's first request when it starts reading the file in ranges | nothing; `check.cjs` leaves these out of its list |
| The site's header appears in the middle of a full-page picture | the header is sticky, and a full-page capture draws it where the window stood | judge the header in the first-window picture |
| A cookie dialog or feedback button in a recording | a third-party script loaded | leave `allowHosts` empty; add a host only when the product needs it to work |
| A welcome or help panel covers the first frames | the product treats the recording as a first visit | set the flag it stores in `prepare` |
| The chart or table is under the fold on the phone | the phone page opens at its title | scroll to it in the scene before acting on it |
| Fonts fall back in the preview | the stylesheet's font files were not saved beside it | re-run `site-shell.cjs`; the fonts belong in `preview/assets/fonts` |
| `the page's animations did not settle` | an animation restarts every frame | find it with `document.getAnimations()` and hide that element in `ready` |

Two things that were checked and are fine: Playwright's own `locator.click()` returns
normally while the clock is paused, and `scene.wait` did not need extra time after a
client-side page change in a SvelteKit app.

## Handing the copy over as a Google Doc

Once the preview is approved, the team edits the words in a Google Doc before they go
into the CMS. What worked on the first run (27 Nov 2026), with the Google Drive and
Google Docs connectors:

1. **Pictures of each media section**, from the preview: open it at 1440 px and a pixel
   density of 2, hold each recording at a second that shows what it does
   (`video.currentTime`, then `pause()`), and take an element screenshot of the section.
   Hide the site's sticky header first (`#header { display: none }`): it otherwise sits
   over every section below the first. Save them as JPEG, 1600 px wide (50 to 160 KB each).
2. **A Word file** with the copy, taken from the page script's own `CASE` object so the
   words match the preview exactly, and each picture under its section with a caption
   naming its recording. The `docx` npm package builds it (`npm install docx` in a
   scratch folder). Highlight the gaps waiting for someone's words.
3. **Upload it to Drive** with `create_file`, `contentMimeType` set to the Word type, and
   `base64Content` given as a file reference (`sha256:<hash>:<absolute path>`, a path
   without spaces) so the file never passes through the conversation. Drive converts it
   into a Google Doc with the pictures in place. Upload the MP4s the same way into a
   folder beside it, with `disableConversionToGoogleType: true`.
4. **Read it back** with `read_doc`: one `inlineObjects` entry per picture, the links,
   the headings.

Two routes that do not work: the Docs `insertInlineImage` request fetches an image from
a public address, which a local file does not have; and typing an image's base64 into a
call is far too large.

## WordPress: what to check

Three requests, none needing a sign-in, tell you how the site stores case studies.
Replace the host and the example's slug.

```bash
# 1. Is the REST API open, and does it take application passwords?
curl -s https://<site>/wp-json/ | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['name'], list((d.get('authentication') or {}).keys()))"

# 2. Which content types does the API expose?
curl -s https://<site>/wp-json/wp/v2/types | python3 -c "import json,sys; print(', '.join(json.load(sys.stdin)))"

# 3. Is the example a post? An empty list means it is another type.
curl -s "https://<site>/wp-json/wp/v2/posts?slug=<example-slug>"
```

The example's `<body>` class names its type (`single-case-study` means the type
`case-study`), and `outline.cjs` prints that class. If request 2 does not list the
type, an application password cannot create one: it needs wp-admin, or the site's
owner switching on "Show in REST API" for the type.

### infogr8.com, as read on 2026-11-27

Re-run the three requests before relying on this.

- Case studies are the type `case-study`, which the REST API does not expose, so the draft is made in wp-admin.
- The four case studies read used images only, no `<video>`.
- Five case studies. The four on the current template run 264 to 347 words, quotes included; without their quotes, about 170 to 290.
- The template's section order: hero (a small label naming the kind of product, then a short title); a lead of one or two sentences (15 to 49 words); image; Services, joined by " | "; Context (29 to 57 words: who the client is, what infogr8 were asked to do); image; Our solution; three numbered cards; "From the team" quote with portrait; a summary sentence (17 to 21 words) with a button to the live product; images; sometimes a client quote; "Let's Talk!".
- "Our solution" runs 89 to 133 words. Its parts, in three of the four: the client's situation in a sentence or two; the approach; a line such as "We co-created a microsite featuring:" over four or five bullets, each a bold lead and a few words; a result sentence; and a line that hands over to the cards ("Three primary barriers existed:").
- The cards hold a short title and one sentence of 7 to 16 words. Their colours are the project's own.
- The "From the team" band is `#9ba6a0` on every page. The button is `btn btn-lg btn-outline-dark rounded-pill px-4`, worded "Take the tool for a spin" or "Explore the <product>".
- The voice is first person plural: "We partnered with…", "infogr8 were asked to…", "We co-created…".

### The draft, step by step

Run from the skill's `wordpress/` folder, with `NODE_PATH="$(npm root -g)"`, and `<site>`
being the case study's own `wordpress/site.json`. Measured on infogr8.com on 2026-11-27.

```bash
node browser.cjs <site>               # leave running; the user signs in in the window
node signed-in.cjs <site>
node duplicate.cjs <site> <id of the case study to copy>     # writes "draft" into site.json
node inspect.cjs <site>                                      # layouts and every field
node upload.cjs <site> <folder of pictures>                  # writes <folder>/uploaded.json
node fill.cjs <site> <plan.json>
node upload.cjs <site> <folder of animated WebPs>
node animate.cjs <site> <animations.json>
node check-preview.cjs <site> <out folder> "words|of|the|copied|case|study"
```

- **Copy, then replace.** infogr8.com's case studies are a custom post type, `case-study`,
  built from one ACF flexible content field (`case_study_content`) with these layouts:
  hero, content block, large text block, responsive image, items (the coloured cards),
  from the team, testimonials, contact, related insights, horizontal rule, spacer. The
  "Duplicate This" action copies a case study as a draft with every layout and value,
  its featured image and its Yoast keyphrase; it does not copy the categories. Replace
  all of it, and read the result with `inspect.cjs`: the first run found the copied case
  study's keyphrase, synonym and portrait still in the draft.
- **Saving a draft skips ACF's required fields**, so a from-the-team block can wait for
  its quote and portrait with placeholder words.
- **The hero takes no link**: put the product's address in the lead text as a link, and
  on the large text block's button.
- **The hero picture is drawn behind the label and title**, at the bottom left, 585 px
  tall at every width and cropped to fit (`object-fit: cover`). Compose it at 2880 × 1170
  with the devices above the bottom 165 px and the phone near the middle, which is what a
  phone screen keeps.
- **Pictures over 2560 px wide** are scaled down by WordPress to a "-scaled" copy, which
  becomes the one served.
- **Yoast's keyphrase fields** are React inputs: fill them through the page
  (`#focus-keyword-input-metabox`, `#synonyms-input-metabox`).

### A moving hero

The theme draws the hero with `wp_get_attachment_image()`, so an animated file there is
served as its still copies. The theme is not ours to change. Our plugin, infogr8 Image Video (`wordpress/plugin/`),
filters that call instead: an image with a "Play as video" address (an MP4 in the media
library, set on the image's Edit Media screen or in the library's details panel) is shown
as a muted, looping `<video>` with `playsinline`, the image as its poster, the theme's
classes kept. It is hidden from screen readers when the image's alt text is empty, and it
stays on its first frame for visitors who ask for reduced motion. Images without a link
are untouched. Deactivating the plugin brings back every still.

```bash
node install-plugin.cjs <site> <infogr8-image-video.zip>   # once per site; refuses if already installed
node measure-hero.cjs <site> <preview address> '[[393,659],[390,844],[768,1024],[1440,900],[1920,1080]]' > hero-geometry.jsonl
node hero-fit.cjs <hero page> hero-geometry.jsonl '<placement>'  # until it prints "clear at every size"
node section-video.cjs <hero page> <a recording in it> <prefix>hero-video.mp4 2880
node upload.cjs <site> <folder with the MP4 and its first frame as <prefix>hero-video-poster.jpg>
node link-video.cjs <site> <poster id> <video id>
```

Then set the hero's `background_image` to the poster with a one-field plan through
`fill.cjs`, and keep the old still as the featured image: the listing pages show the
featured image, and a still belongs there. The first run's hero video: 2880 × 1170, 19.7 s,
2.3 MB at crf 20. It played in Chrome, Safari and an iPhone 15 in the draft's preview.

The poster is the video's first frame, so the start shows no jump. The hero is 65vh tall
at every width and the video covers it centred, so each screen keeps a different part:
phones only the middle 400 of the art's 1440 px, wide screens a band without its top and
bottom. The label and title sit at the bottom left. One video can't suit both shapes. On
the first run a single composition either put the title over the phone on phones, or left small
devices and empty purple on desktops, and the user rejected both.
So make two: a wide art (1440 × 585, rendered at 2880) for screens of 768 px and over,
and a narrow art (760 × 960, rendered at 2160) for phones. Link the wide still to the
narrow one with `link-narrow.cjs`; the plugin then shows only the video that fits the
screen, and the other downloads nothing. Measure the label and title at 20 sizes on the
draft's preview (`measure-hero.cjs`). Place each art's devices with `hero-fit.cjs ...
wide|narrow`, which also demands 40 px above the devices: the wide art's top is cropped on
wide, short windows ("not enough margin at the top" at 1507 × 837). The first run's wide art: phone
138 px at x 462 y 131, laptop 600 px at x 628 y 74. Narrow art: phone 190 px at x 62 y 148,
laptop 620 px at x 276 y 200, running off the right edge.

**Sections play as video too.** A responsive image block draws its picture with the same
call, lazily. The plugin gives a lazy picture's video `preload="none"` and no autoplay. Its
footer script plays each video while a quarter of it is on screen, pauses it off screen,
and makes a video that starts below the window rise into place the first time it is seen.
Upload each section's MP4 with its first frame as `<prefix><section>-video-poster.jpg`,
link them with the section's alt text (`link-video.cjs <site> <poster> <video> "alt"`), and
put the posters in responsive image blocks. The first run's five sections: 3.9 MB of MP4 against
8.5 MB of animated WebP. Where the plugin is installed, use this, not the WebP route below.
Upgrade the plugin with `install-plugin.cjs <site> <newer zip> --replace`.

### Animated sections

The template's responsive image block serves a `srcset` of smaller copies, and WordPress
makes those copies still, so an animated file put there plays only on the widest
screens. In a content block's text, a plain `<img>` of the original file has no
`srcset` (WordPress adds one only to images with a `wp-image-<id>` class), so every
screen gets the animation. `animate.cjs` does this.

Why WebP and not MP4: the content block's editor (TinyMCE) keeps a `<video>`'s
`autoplay`, `loop` and `muted` but drops `playsinline`, without which an iPhone shows only
the poster. Any later save of the post through the editor drops it again. An animated
WebP needs no attribute and survives the editor.

Make each one from the section's video (`section-video.cjs`), at 2560 px wide so
WordPress keeps the original:

```bash
"$FFMPEG" -i section.mp4 -vf "scale=2560:-2:flags=lanczos" -c:v libwebp_anim -lossless 0 \
  -q:v 75 -compression_level 6 -loop 0 -an <prefix>section-animated.webp
```

Measured (the first run, five sections, all at 1288 × ~700 on the page):

| Section | MP4 | WebP 30 fps q75 |
|---|---|---|
| a cursor working a chart (17 s) | 0.51 MB | 0.90 MB |
| an animation of letters and people (17.7 s) | 0.72 MB | 1.50 MB |
| a timeline drawing itself (18 s) | 0.52 MB | 2.35 MB |
| a phone scrolling whole pages beside a laptop (17.7 s) | 1.62 MB | 3.84 MB; 2.94 MB at 24 fps q70 |

At 2x zoom the WebP's text was as sharp as the MP4's. Large areas of colour that change
(a timeline drawing, a page scrolling) cost WebP the most. The pictures load lazily, as
the reader reaches them.
