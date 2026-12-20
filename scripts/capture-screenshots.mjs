import { chromium } from 'playwright';
import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const outDir = resolve('docs/screenshots');
const examplesDir = resolve('docs/examples');
mkdirSync(examplesDir, { recursive: true });
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required']
});

async function prepare(context) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  return { page, errors };
}

// 1. Desktop sample exhibition, plus above-the-fold hero.
const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['microphone'] });
const { page: home, errors: homeErrors } = await prepare(desktop);
await home.screenshot({ path: `${outDir}/01-hero.png` });
await home.screenshot({ path: `${outDir}/02-exhibition.png`, fullPage: true });

// 2. Start a cabinet and add an object with the on-device eye and a voice note.
await home.getByRole('button', { name: /Start my own cabinet/i }).first().click();
await home.getByRole('dialog').waitFor();
await home.getByTestId('object-photo-input').setInputFiles('public/samples/01-teacup.jpg');
await home.locator('.photo-preview').waitFor();
await home.getByTestId('vision-suggestions').waitFor({ timeout: 60_000 });
await home.screenshot({ path: `${outDir}/03-add-object-photo.png` });
await home.getByTestId('object-name').fill('The tea cup that crossed an ocean');
await home.getByTestId('object-date').fill('c. 1795');
await home.getByTestId('object-place').fill('Prague, Czechia');
await home.getByTestId('object-story').fill(
  'She wrapped it in a scarf and carried it across three borders. It arrived without a chip. We drank tea from it on the first night in the new flat, and every winter since.'
);
await home.getByTestId('record-audio').click();
await home.waitForTimeout(1300);
await home.getByTestId('stop-audio').click();
await home.locator('.audio-saved audio').waitFor({ timeout: 15_000 });
await home.locator('.form-scroll').evaluate((node) => { node.scrollTop = node.scrollHeight; });
await home.waitForTimeout(250);
await home.screenshot({ path: `${outDir}/04-add-object-voice.png` });
await home.getByTestId('save-object').click();
await home.getByRole('dialog').waitFor({ state: 'detached' });
await home.waitForFunction(() => !document.querySelector('.toast')?.classList.contains('is-visible'), null, { timeout: 9000 });
await home.screenshot({ path: `${outDir}/05-my-cabinet.png`, fullPage: true });

// 3. The cover editor for the user's own cabinet.
await home.getByRole('button', { name: 'Edit cover' }).click();
await home.getByRole('dialog').waitFor();
await home.getByLabel('Museum name').fill('Things That Crossed an Ocean');
await home.getByLabel('Subtitle').fill('A private museum of one journey');
await home.getByLabel('Introduction').fill('One object carried across three borders. A small museum of the things that made it here with me.');
await home.getByRole('button', { name: 'Save cover' }).click();
await home.getByRole('dialog').waitFor({ state: 'detached' });
await home.waitForTimeout(350);
await home.screenshot({ path: `${outDir}/06-edited-cover.png` });

// 4. The self-contained catalogue that a visitor downloads. Use the sample
// exhibition so the archive shows the complete five-object layout.
await home.getByRole('button', { name: 'Sample', exact: true }).click();
await home.waitForTimeout(400);
const downloadPromise = home.waitForEvent('download');
await home.getByRole('button', { name: 'Download HTML' }).click();
const download = await downloadPromise;
const downloadPath = await download.path();
const exportFile = resolve(examplesDir, 'the-things-we-kept.html');
copyFileSync(downloadPath, exportFile);
const exportPage = await desktop.newPage();
await exportPage.goto(`file://${exportFile}`);
await exportPage.waitForTimeout(500);
await exportPage.screenshot({ path: `${outDir}/07-exported-catalogue.png`, fullPage: true });
await exportPage.close();

// 5. The About / privacy dialog on the sample view.
await home.getByRole('button', { name: 'About', exact: true }).click();
await home.getByRole('dialog').waitFor();
await home.screenshot({ path: `${outDir}/08-about.png` });

// 6. Phone view of the sample exhibition.
const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ['microphone'] });
const { page: mobile } = await prepare(phone);
await mobile.screenshot({ path: `${outDir}/09-mobile-hero.png` });
await mobile.screenshot({ path: `${outDir}/10-mobile-exhibition.png`, fullPage: true });

console.log(JSON.stringify({ homeErrors, screenshots: [
  '01-hero.png','02-exhibition.png','03-add-object-photo.png','04-add-object-voice.png','05-my-cabinet.png','06-edited-cover.png','07-exported-catalogue.png','08-about.png','09-mobile-hero.png','10-mobile-exhibition.png'
] }, null, 2));
await browser.close();
