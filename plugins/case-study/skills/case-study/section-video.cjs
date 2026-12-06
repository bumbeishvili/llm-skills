// Renders one section of the case study preview as a video: its device frames, background and the recordings
// playing inside, frame by frame. Each recording's frames are drawn into the page in place of its <video>, so the
// result is the page itself at every moment, at the width the case study page shows it.
//   NODE_PATH="$(npm root -g)" node section-video.cjs <preview/index.html> <a recording in the section> <out.mp4> [width]
// width: the width the case study page shows the section at, on a high-density screen (default 2576: 1288 x 2).
// Then, for a page that can only take pictures, an animated WebP of it (playbook.md, "Animated sections").
// A section with two recordings plays for the longer one's length; the shorter holds its last frame, which is
// where it started, so the loop stays seamless. Parts marked data-pose are moved for each frame by the page's own
// window.casePose (page-kit.cjs), at that frame's time, so the video moves as the page does.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const [file, anchor, out, width = '2576'] = process.argv.slice(2);
const FFMPEG = process.env.FFMPEG ?? fs.readFileSync(path.join(os.homedir(), '.cache/explainer-video/ffmpeg-path'), 'utf8').trim();
const ffmpeg = (args) => execFileSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
const FPS = 30;
const PAGE_WIDTH = 1440;
const media = path.join(path.dirname(file), 'media');
const work = fs.mkdtempSync(path.join(os.tmpdir(), `composite-${anchor}-`));

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: PAGE_WIDTH, height: 900 }, deviceScaleFactor: Number(width) / PAGE_WIDTH });
  await page.goto(`file://${file}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((part) => part.classList.add('is-in')));
  await page.addStyleTag({ content: '.js .cs [data-reveal] { transition: none !important; } #header { display: none !important; } .cs .float { animation: none !important; }' });
  // The section itself, held on to: the locator that finds it by its <video> stops matching once the video is swapped.
  const section = await page.locator(`video:has(source[src="media/${anchor}.mp4"])`).first().locator('xpath=ancestor::section[1]').elementHandle();
  await section.scrollIntoViewIfNeeded();
  // The recordings in this section, each swapped for an <img> of the same size and fit.
  // Each recording once, though two crops may show the same one.
  const names = [...new Set(await section.evaluate((el) => [...el.querySelectorAll('video source')].map((source) => source.getAttribute('src').replace(/^media\/|\.mp4$/g, ''))))];
  const counts = {};
  for (const name of names) {
    fs.mkdirSync(path.join(work, name));
    ffmpeg(['-i', path.join(media, `${name}.mp4`), '-q:v', '2', path.join(work, name, '%05d.jpg')]);
    counts[name] = fs.readdirSync(path.join(work, name)).length;
  }
  const total = Math.max(...Object.values(counts));
  await section.evaluate((el) => {
    // The page plays and poses the section while frames are extracted: stop it, and take each video's size from
    // layout, which a pose's scale does not change (a zoomed camera measured on screen made every frame too big).
    [...el.querySelectorAll('video')].map((video) => video.pause());
    [...el.querySelectorAll('video')].map((video) => {
      const box = { width: video.offsetWidth, height: video.offsetHeight };
      const img = document.createElement('img');
      img.dataset.recording = video.querySelector('source').getAttribute('src').replace(/^media\/|\.mp4$/g, '');
      img.style.cssText = `display:block;width:${box.width}px;height:${box.height}px;object-fit:cover;background:#fff`;
      video.replaceWith(img);
    });
  });
  fs.mkdirSync(path.join(work, 'out'));
  for (let index = 1; index <= total; index++) {
    await section.evaluate(async (el, { work, index, counts }) => {
      await Promise.all([...el.querySelectorAll('img[data-recording]')].map((img) => {
        const name = img.dataset.recording;
        img.src = `file://${work}/${name}/${String(Math.min(index, counts[name])).padStart(5, '0')}.jpg`;
        return img.decode();
      }));
    }, { work, index, counts });
    await section.evaluate((el, { t, length }) => {
      const posed = [el, ...el.querySelectorAll('[data-pose]')].filter((part) => part.dataset.pose);
      posed.map((part) => window.casePose?.(part, t, length));
    }, { t: (index - 1) / FPS, length: total / FPS });
    await section.screenshot({ path: path.join(work, 'out', `${String(index).padStart(5, '0')}.png`) });
  }
  await browser.close();
  ffmpeg([
    '-framerate', String(FPS), '-i', path.join(work, 'out', '%05d.png'),
    '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'animation', '-crf', process.env.CRF ?? '18', '-profile:v', 'high',
    '-x264-params', `keyint=${total}:min-keyint=${total}:scenecut=0`,
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-movflags', '+faststart', '-an', out
  ]);
  ffmpeg(['-i', path.join(work, 'out', '00001.png'), '-frames:v', '1', '-q:v', '3', out.replace(/\.mp4$/, '.jpg')]);
  fs.rmSync(work, { recursive: true, force: true });
  console.log(`${path.basename(out)}: ${total} frames (${Object.entries(counts).map(([name, count]) => `${name} ${count}`).join(', ')}), ${(fs.statSync(out).size / 1e6).toFixed(2)} MB`);
})().catch((error) => { console.error(error); process.exit(1); });
