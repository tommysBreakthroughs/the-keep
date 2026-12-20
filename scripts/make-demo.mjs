// Films the running app and cuts the demo video.
//
//   KEEP_URL=https://the-keep-museum.amplify.app/ node scripts/make-demo.mjs
//
// Every app scene is a live recording of the real app, not a mock-up. Narration
// comes from docs/demo/voice/<id>.wav. Without those files the script falls back
// to the macOS system voice and marks the result as a preview: Apple's licence
// does not allow that voice in a published video.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';

const URL_ = process.env.KEEP_URL ?? 'http://127.0.0.1:4173/';
const rehearse = Boolean(process.env.REHEARSE); // click through every scene without filming
const segments = JSON.parse(readFileSync('scripts/demo-narration.json', 'utf8'));
const out = resolve('docs/demo');
const work = resolve(out, 'work');
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
mkdirSync(resolve(out, 'audio'), { recursive: true });

const FULL = { width: 1920, height: 1080 };
const WINDOW = { x: 192, y: 36, width: 1536, height: 864 };
const VIEW = { width: 1280, height: 720 };
const FPS = 30;
const PAUSE = 0.7;

const run = (command, args) => execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const escapeHtml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dataUrl = (file) => `data:${extname(file) === '.png' ? 'image/png' : 'image/jpeg'};base64,${readFileSync(file).toString('base64')}`;
const font = (name) => readFileSync(`node_modules/@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`).toString('base64');

const css = `
  @font-face { font-family: Fraunces; src: url(data:font/woff2;base64,${font('fraunces')}) format('woff2'); font-weight: 100 900; }
  @font-face { font-family: Inter; src: url(data:font/woff2;base64,${font('inter')}) format('woff2'); font-weight: 100 900; }
  * { box-sizing: border-box; margin: 0; }
  body { width: 1920px; height: 1080px; overflow: hidden; color: #f4efe6; font-family: Inter, sans-serif; }
  .caption { position: absolute; left: 192px; width: 1536px; top: 924px; height: 130px; display: grid; place-items: center; text-align: center; font-size: 32px; line-height: 1.42; letter-spacing: -.01em; text-wrap: balance; }
  h1 { font-family: Fraunces, serif; font-weight: 360; letter-spacing: -.065em; line-height: .86; }
  .kicker { color: #e69b7d; font-size: 21px; font-weight: 600; letter-spacing: .02em; }
  .photo { position: absolute; padding: 18px; background: #f4efe6; box-shadow: 0 34px 80px rgba(0,0,0,.45); animation: settle 1.5s cubic-bezier(.2,.7,.2,1) both; }
  .photo img { display: block; width: 100%; height: 100%; object-fit: cover; }
  @keyframes settle { from { opacity: 0; transform: translateY(70px) rotate(0deg); } }
  @keyframes rise { from { opacity: 0; transform: translateY(26px); } }
  .rise { animation: rise 1.1s cubic-bezier(.2,.7,.2,1) both; }
`;
const page_ = (body, background = '#1c1916') => `<!doctype html><html><head><style>${css} body { background: ${background}; }</style></head><body>${body}</body></html>`;

// ---------------------------------------------------------------- narration
let preview = false;
const voices = segments.map(({ id, voice }) => {
  if (rehearse) return 0;
  const recorded = resolve(out, 'voice', `${id}.wav`);
  const wav = resolve(out, 'audio', `${id}.wav`);
  let source = recorded;
  if (!existsSync(recorded)) {
    preview = true;
    source = resolve(out, 'audio', `${id}.aiff`);
    run('say', ['-v', 'Samantha', '-r', '165', '-o', source, voice]);
  }
  run('ffmpeg', ['-y', '-i', source, '-ar', '48000', '-ac', '1', wav]);
  return Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', wav]).trim());
});

// ---------------------------------------------------------------- recording
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required']
});

/** A visible pointer. It is a popover, so it can sit above an open dialog. */
function installPointer() {
  const start = () => {
    const pointer = document.createElement('div');
    pointer.popover = 'manual';
    pointer.style.cssText = 'position:fixed;inset:auto;left:0;top:0;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;width:26px;height:32px;transform:translate(900px,560px)';
    pointer.innerHTML = '<svg width="26" height="32" viewBox="0 0 26 32"><path d="M2 2 L2 25 L8.2 19.4 L12.4 29 L16.6 27.2 L12.5 17.8 L21 17.4 Z" fill="#1c1916" stroke="#fbf8f2" stroke-width="1.8" stroke-linejoin="round"/></svg>';
    document.body.append(pointer);
    const raise = () => { if (pointer.matches(':popover-open')) pointer.hidePopover(); pointer.showPopover(); };
    raise();
    addEventListener('mousemove', (event) => { pointer.style.transform = `translate(${event.clientX}px,${event.clientY}px)`; }, true);
    new MutationObserver((changes) => {
      if (changes.some((change) => change.target !== pointer && change.target.nodeName === 'DIALOG')) raise();
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  };
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
}

async function actor(options = {}) {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: WINDOW.width / VIEW.width, permissions: ['microphone'], ...options });
  context.setDefaultTimeout(10_000);
  await context.addInitScript(installPointer);
  const page = await context.newPage();
  page.on('dialog', (dialog) => void dialog.accept());
  let at = { x: 900, y: 560 };
  return {
    page,
    async glide(locator, ms = 650) {
      const box = await locator.boundingBox();
      const to = { x: box.x + Math.min(box.width / 2, 140), y: box.y + box.height / 2 };
      const steps = Math.max(8, Math.round(ms / 16));
      for (let step = 1; step <= steps; step += 1) {
        const t = step / steps;
        const ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        await page.mouse.move(at.x + (to.x - at.x) * ease, at.y + (to.y - at.y) * ease);
        await sleep(12);
      }
      at = to;
    },
    async press(locator, ms) {
      await this.glide(locator, ms);
      await sleep(140);
      await page.mouse.down();
      await sleep(70);
      await page.mouse.up();
    },
    async type(locator, text, delay = 34) {
      await this.press(locator, 420);
      await page.keyboard.type(text, { delay });
    },
    /** Scrolls the page, or a panel inside it, at an even pace. */
    async scroll(distance, ms, selector = null) {
      await page.evaluate(([distance, ms, selector]) => new Promise((done) => {
        const target = selector ? document.querySelector(selector) : document.scrollingElement;
        const from = target.scrollTop;
        const begin = performance.now();
        const tick = (now) => {
          const t = Math.min(1, (now - begin) / ms);
          const ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
          target.scrollTo({ top: from + distance * ease, behavior: 'instant' });
          if (t < 1) requestAnimationFrame(tick); else done();
        };
        requestAnimationFrame(tick);
      }), [distance, ms, selector]);
    },
    /** Scrolls until the element sits a little below the top of its panel (or of the page). */
    async reveal(locator, ms, selector = null, below = 96) {
      const distance = await locator.evaluate((node, [selector, below]) => {
        const edge = selector ? document.querySelector(selector).getBoundingClientRect().top : 0;
        return node.getBoundingClientRect().top - edge - below;
      }, [selector, below]);
      await this.scroll(distance, ms, selector);
    }
  };
}

/** Records one scene in real time and returns a silent clip of exactly its length. */
async function film(id, page, seconds, action, overlay) {
  if (rehearse) {
    const start = Date.now();
    try {
      await action();
    } finally {
      await page.screenshot({ path: resolve(work, `rehearsal-${id}.png`) });
    }
    console.log(`${id}  action ${((Date.now() - start) / 1000).toFixed(1)} s`);
    return { clip: '', length: 0 };
  }
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    frames.push({ data, time: metadata.timestamp });
    void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => undefined);
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 94, maxWidth: FULL.width, maxHeight: FULL.height, everyNthFrame: 1 });
  await sleep(350);
  const begin = Date.now() / 1000;
  await action();
  const spent = Date.now() / 1000 - begin;
  if (spent < seconds) await sleep((seconds - spent) * 1000);
  const length = Math.max(seconds, spent + 0.4);
  if (spent > seconds) console.log(`  ${id}: the action needs ${spent.toFixed(1)} s, the voice ${seconds.toFixed(1)} s`);
  await sleep(400);
  await cdp.send('Page.stopScreencast');
  await cdp.detach();

  const first = Math.max(0, frames.findLastIndex((frame) => frame.time <= begin));
  const used = frames.slice(first).filter((frame, index) => index === 0 || frame.time < begin + length);
  if (!used.length) throw new Error(`${id}: nothing was recorded`);
  const list = [];
  used.forEach((frame, index) => {
    const file = resolve(work, `${id}-${String(index).padStart(5, '0')}.jpg`);
    writeFileSync(file, Buffer.from(frame.data, 'base64'));
    const from = index === 0 ? begin : frame.time;
    const to = index + 1 < used.length ? used[index + 1].time : begin + length;
    list.push(`file '${file}'`, `duration ${Math.max(0.001, to - from).toFixed(4)}`);
    if (index + 1 === used.length) list.push(`file '${file}'`);
  });
  const concat = resolve(work, `${id}.txt`);
  writeFileSync(concat, `${list.join('\n')}\n`);
  const clip = resolve(work, `${id}.mp4`);
  const input = ['-f', 'concat', '-safe', '0', '-i', concat];
  const encode = ['-t', length.toFixed(3), '-r', String(FPS), '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', clip];
  if (overlay) {
    run('ffmpeg', ['-y', ...input, '-loop', '1', '-i', overlay, '-filter_complex',
      `[0:v]fps=${FPS},scale=${WINDOW.width}:${WINDOW.height}:flags=lanczos,pad=${FULL.width}:${FULL.height}:${WINDOW.x}:${WINDOW.y}:color=0x1c1916[app];[app][1:v]overlay=shortest=1,format=yuv420p`, ...encode]);
  } else {
    run('ffmpeg', ['-y', ...input, '-vf', `fps=${FPS},scale=${FULL.width}:${FULL.height}:flags=lanczos,format=yuv420p`, ...encode]);
  }
  console.log(`${id}  ${length.toFixed(1)} s  ${used.length} frames`);
  return { clip, length };
}

// ---------------------------------------------------------------- scenes
const keeper = await actor();
const guest = await actor();
const cards = await (await browser.newContext({ viewport: FULL })).newPage();
const link = {};

async function sealInBackground(day) {
  const { page } = keeper;
  await page.locator('.seal-cta button').click();
  if (day) {
    await page.getByText('Not before a certain day').click();
    await page.getByTestId('seal-day').fill(day);
  }
  await page.getByTestId('seal-message').fill('For Anna, when the boxes are unpacked.');
  await page.getByTestId('seal-submit').click();
  await page.getByTestId('seal-link').waitFor();
  const value = await page.getByTestId('seal-link').inputValue();
  await page.getByRole('button', { name: 'Done' }).click();
  return value;
}

const isoDay = (daysAhead) => {
  const date = new Date(Date.now() + daysAhead * 86_400_000);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
};

const settle = (page) => page.evaluate(() => document.fonts.ready).then(() => sleep(300));

const scenes = {
  '01-title': {
    card: page_(`
      <div style="position:absolute;left:120px;top:196px;width:960px">
        <p class="kicker rise">AWS Amplify Your Ideas Competition · #personal-expression</p>
        <h1 class="rise" style="margin:34px 0 40px;font-size:236px;animation-delay:.15s">The Keep</h1>
        <p class="rise" style="font-family:Fraunces,serif;font-size:50px;font-style:italic;letter-spacing:-.03em;animation-delay:.3s">A private museum of small things.</p>
      </div>
      <div class="photo" style="left:1120px;top:120px;width:500px;height:400px;transform:rotate(-5deg);animation-delay:.25s;z-index:2"><img src="${dataUrl('public/samples/01-teacup.jpg')}" alt=""></div>
      <div class="photo" style="left:1430px;top:330px;width:360px;height:440px;transform:rotate(5deg);animation-delay:.45s;z-index:1"><img src="${dataUrl('public/samples/03-hands-and-thimble.jpg')}" alt=""></div>
      <div class="photo" style="left:1080px;top:520px;width:370px;height:300px;transform:rotate(2deg);animation-delay:.65s;z-index:3"><img src="${dataUrl('public/samples/06-button.jpg')}" alt=""></div>`)
  },
  '02-why': {
    actor: keeper,
    before: async ({ page }) => { await page.goto(URL_, { waitUntil: 'networkidle' }); await settle(page); },
    action: async ({ scroll }, seconds) => { await sleep(2600); await scroll(1330, 3600); await sleep(Math.max(0, seconds - 9600) ); await scroll(830, 2400); }
  },
  '03-eye': {
    actor: keeper,
    before: async ({ page }) => { await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await sleep(300); },
    action: async (me) => {
      const { page } = me;
      await me.press(page.getByRole('button', { name: /Start my own cabinet/i }).first(), 700);
      await page.locator('.dialog-card').waitFor();
      await sleep(900);
      await page.getByTestId('object-photo-input').setInputFiles('public/samples/01-teacup.jpg');
      await page.getByTestId('vision-suggestions').waitFor({ timeout: 60_000 });
      const words = await page.getByTestId('vision-suggestions').innerText();
      if (!/mixing bowl/i.test(words)) throw new Error(`The narration says "mixing bowl", the model said: ${words}`);
      await sleep(1100);
      await me.reveal(page.getByTestId('vision-suggestions'), 1100, '.form-scroll', 190);
      await me.glide(page.getByTestId('vision-suggestions').getByRole('button').first(), 800);
    }
  },
  '04-memory': {
    actor: keeper,
    action: async (me) => {
      const { page } = me;
      await me.reveal(page.getByTestId('vision-suggestions'), 500, '.form-scroll', 20);
      await me.type(page.getByTestId('object-name'), 'The cup from the first winter', 36);
      await me.reveal(page.getByTestId('object-name'), 600, '.form-scroll', 60);
      await me.type(page.getByTestId('object-story'), 'She wrapped it in a scarf and carried it across three borders.', 26);
    },
    after: async ({ page }) => {
      await page.getByTestId('object-date').fill('c. 1795');
      await page.getByTestId('object-place').fill('Prague');
    }
  },
  '05-exhibition': {
    actor: keeper,
    action: async (me) => {
      const { page } = me;
      await me.press(page.getByTestId('save-object'), 600);
      await page.locator('.dialog-card').waitFor({ state: 'detached' });
      await sleep(700);
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await sleep(900);
      await me.reveal(page.locator('.object-row').first(), 3000);
    }
  },
  '06-fragile': {
    actor: keeper,
    action: async (me) => {
      const { page } = me;
      await me.press(page.getByRole('button', { name: 'About', exact: true }), 700);
      await page.locator('.about-dialog').waitFor();
      await sleep(1400);
      await me.scroll(150, 1600, '.about-body');
    },
    after: async ({ page }) => {
      await page.keyboard.press('Escape');
      link.open = await sealInBackground();
      link.later = await sealInBackground(isoDay(56));
      await page.locator('.seal-cta').scrollIntoViewIfNeeded();
      await page.evaluate(() => document.querySelector('.seal-cta').scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForFunction(() => !document.querySelector('.toast.is-visible'));
    }
  },
  '07-seal': {
    actor: keeper,
    action: async (me) => {
      const { page } = me;
      await me.press(page.locator('.seal-cta button'), 700);
      await page.locator('.seal-dialog').waitFor();
      await sleep(900);
      await me.press(page.getByText('Not before a certain day'), 600);
      await page.getByTestId('seal-day').fill(isoDay(56));
      await sleep(400);
      await me.type(page.getByTestId('seal-message'), 'For Anna, when the boxes are unpacked.', 30);
      await me.press(page.getByTestId('seal-submit'), 600);
      await page.getByTestId('seal-done').waitFor();
    }
  },
  '08-not-yet': {
    actor: guest,
    before: async ({ page }) => { await page.goto(link.later); await page.getByRole('heading', { level: 1, name: 'Not yet.' }).waitFor(); await settle(page); },
    action: async () => undefined
  },
  '09-open': {
    actor: guest,
    before: async ({ page }) => { await page.goto('about:blank'); await page.goto(link.open); await page.getByTestId('open-box-button').waitFor(); await settle(page); },
    action: async (me) => {
      const { page } = me;
      await sleep(900);
      await me.press(page.getByTestId('open-box-button'), 900);
      await page.getByTestId('box-message').waitFor();
      await sleep(1700);
      await me.reveal(page.getByTestId('box-message'), 1800, null, 250);
      await sleep(1200);
      await me.reveal(page.locator('.object-row').first(), 1800);
    }
  },
  '10-build': { card: page_(`<img src="${dataUrl('docs/ARCHITECTURE.png')}" alt="" style="position:absolute;left:287px;top:0;width:1346px;height:913px">`) },
  '11-outro': {
    card: page_(`
      <div style="position:absolute;left:120px;top:300px;width:1500px">
        <h1 class="rise" style="font-size:206px">What would you keep?</h1>
        <p class="rise" style="margin-top:64px;font-size:34px;animation-delay:.35s">the-keep-museum.amplify.app</p>
        <p class="rise" style="margin-top:14px;color:rgba(244,239,230,.62);font-size:24px;animation-delay:.5s">AWS Amplify Gen 3 and Amazon S3 · #personal-expression</p>
      </div>`),
    seconds: 4
  }
};

const clips = [];
for (const [index, { id, voice }] of segments.entries()) {
  const scene = scenes[id];
  const seconds = Math.max(scene.seconds ?? 0, voices[index] + PAUSE);
  if (scene.card) {
    const caption = id === '11-outro' ? '' : `<div class="caption">${escapeHtml(voice)}</div>`;
    await cards.setContent('<body style="background:#1c1916"></body>');
    clips.push({ id, ...(await film(id, cards, seconds, () => cards.setContent(scene.card.replace('</body>', `${caption}</body>`), { waitUntil: 'load' }))) });
    continue;
  }
  const overlay = resolve(work, `${id}-overlay.png`);
  await cards.setContent(page_(`<div style="position:absolute;left:${WINDOW.x}px;top:${WINDOW.y}px;width:${WINDOW.width}px;height:${WINDOW.height}px;border-radius:12px;box-shadow:0 0 0 2000px #1c1916"></div><div class="caption">${escapeHtml(voice)}</div>`, 'transparent'));
  await cards.evaluate(() => document.fonts.ready);
  await cards.screenshot({ path: overlay, omitBackground: true });
  await scene.before?.(scene.actor);
  clips.push({ id, ...(await film(id, scene.actor.page, seconds, () => scene.action(scene.actor, seconds * 1000), overlay)) });
  await scene.after?.(scene.actor);
}

// Leave nothing behind: the boxes made for the film are destroyed again.
const desk = keeper.page;
await desk.getByRole('button', { name: 'Done' }).click();
await desk.locator('.seal-cta button').click();
await desk.locator('.seal-records li').first().waitFor();
for (let left = await desk.locator('.seal-records li').count(); left > 0; left -= 1) {
  await desk.getByRole('button', { name: /^Destroy the sealed copy/ }).first().click();
  await desk.waitForFunction((count) => document.querySelectorAll('.seal-records li').length === count, left - 1);
}
await browser.close();
if (rehearse) process.exit(0);

// ---------------------------------------------------------------- cut
const sounds = clips.map(({ id, length }) => {
  const padded = resolve(work, `${id}.wav`);
  run('ffmpeg', ['-y', '-i', resolve(out, 'audio', `${id}.wav`), '-af', `adelay=250,apad`, '-t', length.toFixed(3), '-ar', '48000', '-ac', '2', padded]);
  return padded;
});
writeFileSync(resolve(work, 'video.txt'), clips.map(({ clip }) => `file '${clip}'`).join('\n'));
writeFileSync(resolve(work, 'sound.txt'), sounds.map((file) => `file '${file}'`).join('\n'));
const target = resolve(out, preview ? 'the-keep-preview.mp4' : 'the-keep-walkthrough.mp4');
run('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', resolve(work, 'video.txt'), '-f', 'concat', '-safe', '0', '-i', resolve(work, 'sound.txt'),
  '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', target]);
const total = clips.reduce((sum, clip) => sum + clip.length, 0);
writeFileSync(resolve(out, 'durations.json'), `${JSON.stringify({ totalSeconds: Number(total.toFixed(2)), scenes: clips.map(({ id, length }) => ({ id, seconds: Number(length.toFixed(2)) })) }, null, 2)}\n`);
console.log(`${preview ? 'PREVIEW, do not publish (system voice)' : 'DONE'}  ${target}  ${total.toFixed(1)} s`);
