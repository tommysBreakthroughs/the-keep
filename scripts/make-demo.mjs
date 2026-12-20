import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, resolve } from 'node:path';

const root = process.cwd();
const segments = JSON.parse(readFileSync('scripts/demo-narration.json', 'utf8'));
const outDir = resolve('docs/demo');
const audioDir = resolve(outDir, 'audio');
const frameDir = resolve(outDir, 'frames');
mkdirSync(audioDir, { recursive: true });
mkdirSync(frameDir, { recursive: true });

const FONT_FRAUNCES = readFileSync('node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2').toString('base64');
const FONT_INTER = readFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2').toString('base64');

function dataUrl(file) {
  const mime = extname(file).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
  return `data:${mime};base64,${readFileSync(file).toString('base64')}`;
}

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function voiceFile(segment) {
  return resolve(audioDir, `${segment.id}.aiff`);
}

const styleBase = `
  @font-face { font-family: Fraunces; src: url(data:font/woff2;base64,${FONT_FRAUNCES}) format('woff2'); font-weight: 100 900; font-style: normal; }
  @font-face { font-family: Inter; src: url(data:font/woff2;base64,${FONT_INTER}) format('woff2'); font-weight: 100 900; font-style: normal; }
  * { box-sizing: border-box; }
  html, body { width: 1440px; height: 900px; margin: 0; padding: 0; overflow: hidden; background: #f4efe6; color: #1c1916; font-family: Inter, sans-serif; }
  .frame { position: relative; width: 1440px; height: 900px; overflow: hidden; background: #f4efe6; }
  .shot { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: top center; }
  .shot-contain { object-fit: contain; background: #f4efe6; }
  .scrim { position: absolute; left: 0; right: 0; height: 300px; pointer-events: none; }
  .scrim.bottom { bottom: 0; background: linear-gradient(180deg, rgba(18,15,12,0) 0%, rgba(18,15,12,.72) 42%, rgba(18,15,12,.96) 100%); }
  .scrim.top { top: 0; background: linear-gradient(180deg, rgba(18,15,12,.96) 0%, rgba(18,15,12,.72) 58%, rgba(18,15,12,0) 100%); }
  .caption { position: absolute; left: 56px; right: 56px; z-index: 5; color: #fbf8f2; font-size: 27px; line-height: 1.42; font-weight: 430; letter-spacing: -.01em; max-width: 1290px; }
  .caption.bottom { bottom: 36px; }
  .caption.top { top: 0; left: 0; right: 0; max-width: none; padding: 30px 56px 28px; background: #1c1916; }
  .chapter { position: absolute; top: 26px; left: 56px; z-index: 6; display: inline-flex; align-items: center; gap: 9px; padding: 8px 13px; border: 1px solid rgba(244,239,230,.32); border-radius: 999px; background: rgba(18,15,12,.42); color: rgba(251,248,242,.9); font-size: 10px; font-weight: 650; letter-spacing: .14em; text-transform: uppercase; }
  .chapter.bottom { top: auto; bottom: 26px; }
  .chapter .dot { width: 6px; height: 6px; border-radius: 50%; background: #b23a2b; }
  .kicker { color: #b23a2b; font-size: 11px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
  .arch { display: inline-grid; width: 34px; height: 43px; place-items: center; border: 1.5px solid currentColor; border-radius: 17px 17px 3px 3px; }
  .arch i { display: block; width: 8px; height: 8px; border-radius: 50%; background: #b23a2b; }
  .title-frame { background: #1c1916; color: #f4efe6; }
  .title-frame .glow { position: absolute; width: 780px; height: 780px; right: -180px; top: -260px; border-radius: 50%; background: radial-gradient(circle, rgba(178,58,43,.28), rgba(178,58,43,0) 68%); }
  .title-frame .left { position: absolute; left: 72px; top: 62px; width: 760px; }
  .title-frame .brandline { display: flex; align-items: center; gap: 12px; color: #f4efe6; font-family: Fraunces, Georgia, serif; font-size: 22px; font-weight: 500; letter-spacing: -.025em; }
  .title-frame .brandline .sub { margin-left: 12px; color: rgba(244,239,230,.5); font-family: Inter, sans-serif; font-size: 10px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; }
  .title-frame .kicker { margin-top: 100px; color: #d88368; font-size: 12px; }
  .title-frame h1 { margin: 12px 0 18px; font-family: Fraunces, Georgia, serif; font-size: 174px; font-weight: 360; letter-spacing: -.075em; line-height: .82; }
  .title-frame .tagline { margin: 0; color: rgba(244,239,230,.84); font-family: Fraunces, Georgia, serif; font-size: 42px; font-style: italic; letter-spacing: -.035em; }
  .title-frame .meta { margin-top: 38px; color: rgba(244,239,230,.55); font-size: 13px; letter-spacing: .04em; }
  .title-frame .photo { position: absolute; padding: 13px; background: #f4efe6; box-shadow: 0 28px 65px rgba(0,0,0,.35); }
  .title-frame .photo img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .title-frame .photo.p1 { width: 405px; height: 320px; left: 845px; top: 142px; transform: rotate(-5deg); z-index: 2; }
  .title-frame .photo.p2 { width: 290px; height: 355px; left: 1090px; top: 270px; transform: rotate(5deg); z-index: 1; }
  .title-frame .photo.p3 { width: 300px; height: 245px; left: 800px; top: 455px; transform: rotate(1.5deg); z-index: 3; }
  .title-frame .caption { bottom: 34px; top: auto; }
  .title-frame .meta, .title-frame .caption { z-index: 4; }
  .title-frame .rule { position: absolute; left: 72px; bottom: 208px; width: 1100px; height: 1px; background: rgba(244,239,230,.18); }
  .outro-frame { background: #1c1916; color: #f4efe6; }
  .outro-frame .halo { position: absolute; left: 900px; top: -150px; width: 620px; height: 620px; border: 1px solid rgba(178,58,43,.3); border-radius: 50%; }
  .outro-frame .halo.two { left: 1010px; top: 50px; width: 380px; height: 380px; border-color: rgba(215,196,163,.18); }
  .outro-frame .content { position: absolute; left: 72px; top: 236px; width: 1210px; }
  .outro-frame .kicker { color: #d88368; }
  .outro-frame h1 { margin: 20px 0 0; max-width: 1100px; font-family: Fraunces, Georgia, serif; font-size: 154px; font-weight: 350; line-height: .86; letter-spacing: -.07em; }
  .outro-frame .line { margin-top: 56px; color: rgba(244,239,230,.6); font-size: 14px; }
  .outro-frame .foot { position: absolute; left: 72px; bottom: 44px; color: rgba(244,239,230,.5); font-size: 11px; letter-spacing: .08em; text-transform: uppercase; }
`;

function titleFrame(segment) {
  const teacup = dataUrl('public/samples/01-teacup.jpg');
  const hands = dataUrl('public/samples/03-hands-and-thimble.jpg');
  const button = dataUrl('public/samples/06-button.jpg');
  return `<!doctype html><html><head><style>${styleBase}</style></head><body>
    <div class="frame title-frame">
      <div class="glow"></div>
      <div class="left">
        <div class="brandline"><span class="arch"><i></i></span>The Keep<span class="sub">a captioned walkthrough</span></div>
        <div class="kicker">AWS Amplify Your Ideas Competition · #personal-expression</div>
        <h1>The Keep</h1>
        <p class="tagline">A private museum of what you keep.</p>
        <p class="meta">Your objects. Your words. Your voice. Nothing leaves the browser.</p>
      </div>
      <div class="photo p1"><img src="${teacup}" alt="" /></div>
      <div class="photo p2"><img src="${hands}" alt="" /></div>
      <div class="photo p3"><img src="${button}" alt="" /></div>
      <div class="rule"></div>
      <div class="caption">${escapeHtml(segment.voice)}</div>
    </div>
  </body></html>`;
}

function imageFrame(segment) {
  const image = dataUrl(segment.image);
  const topCaption = ['03-ritual', '04-eye'].includes(segment.id);
  const position = segment.id === '08-build' ? 'shot shot-contain' : 'shot';
  const scrim = topCaption ? 'top' : 'bottom';
  const caption = topCaption ? 'top' : 'bottom';
  return `<!doctype html><html><head><style>${styleBase}</style></head><body>
    <div class="frame">
      <img class="${position}" src="${image}" alt="" />
      ${topCaption ? '' : `<div class="scrim ${scrim}"></div>`}
      <div class="caption ${caption}">${escapeHtml(segment.voice)}</div>
    </div>
  </body></html>`;
}

function outroFrame(segment) {
  return `<!doctype html><html><head><style>${styleBase}</style></head><body>
    <div class="frame outro-frame">
      <div class="halo"></div>
      <div class="halo two"></div>
      <div class="content">
        <div class="kicker">The Keep · #personal-expression</div>
        <h1>What would you keep?</h1>
        <p class="line">A captioned walkthrough for the AWS Amplify Your Ideas Competition.</p>
      </div>
      <div class="foot">Built with the AWS Amplify skill in the AWS Agent Toolkit · React + Vite · AWS Amplify Gen 3</div>
    </div>
  </body></html>`;
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

for (const segment of segments) {
  const html = segment.visual === 'title' ? titleFrame(segment) : segment.visual === 'outro' ? outroFrame(segment) : imageFrame(segment);
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(frameDir, `${segment.id}.png`) });
}

await browser.close();

const audioList = [];
const frameList = [];
const durations = [];
for (const segment of segments) {
  const aiff = voiceFile(segment);
  const wav = resolve(audioDir, `${segment.id}.wav`);
  if (!existsSync(aiff)) {
    execFileSync('say', ['-v', 'Samantha', '-r', '160', '-o', aiff, segment.voice], { stdio: 'ignore' });
  }
  execFileSync('ffmpeg', ['-y', '-i', aiff, '-af', 'apad=pad_dur=0.65', '-ar', '44100', '-ac', '2', wav], { stdio: 'ignore' });
  const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', wav], { encoding: 'utf8' }).trim());
  durations.push({ id: segment.id, duration });
  audioList.push(`file '${wav}'`);
  frameList.push(`file '${resolve(frameDir, `${segment.id}.png`)}'`, `duration ${duration.toFixed(3)}`);
}
frameList.push(`file '${resolve(frameDir, `${segments[segments.length - 1].id}.png`)}'`);
writeFileSync(resolve(audioDir, 'list.txt'), `${audioList.join('\n')}\n`);
writeFileSync(resolve(outDir, 'frames.txt'), `${frameList.join('\n')}\n`);
writeFileSync(resolve(outDir, 'durations.json'), JSON.stringify(durations, null, 2));

const fullAudio = resolve(audioDir, 'full-voice.wav');
execFileSync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', resolve(audioDir, 'list.txt'), '-c:a', 'pcm_s16le', fullAudio], { stdio: 'ignore' });

const output = resolve(outDir, 'the-keep-walkthrough.mp4');
execFileSync('ffmpeg', [
  '-y', '-f', 'concat', '-safe', '0', '-i', resolve(outDir, 'frames.txt'), '-i', fullAudio,
  '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
  '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', output
], { stdio: 'inherit' });

// A reviewable title card for the Builder Center project.
writeFileSync(resolve(outDir, 'the-keep-by-the-numbers.json'), JSON.stringify({
  segments: durations,
  totalSeconds: durations.reduce((total, item) => total + item.duration, 0)
}, null, 2));
console.log('DONE', output);
for (const item of durations) console.log(item.id, item.duration.toFixed(2));
console.log('TOTAL', durations.reduce((total, item) => total + item.duration, 0).toFixed(2));
