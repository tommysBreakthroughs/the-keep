import { expect, test, type Page, type Request } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SITE = process.env.KEEP_URL?.replace(/\/$/, '') ?? 'http://127.0.0.1:4173';

type Sent = { method: string; url: string; headers: string; body: Buffer };

/** Writes down everything a page sends, so a test can search it for things that must not be there. */
function recordTraffic(page: Page): { sent: Sent[]; settle: () => Promise<unknown> } {
  const sent: Sent[] = [];
  const pending: Promise<unknown>[] = [];
  page.on('request', (request: Request) => {
    if (!/^https?:/.test(request.url())) return;
    const entry: Sent = { method: request.method(), url: request.url(), headers: '', body: request.postDataBuffer() ?? Buffer.alloc(0) };
    sent.push(entry);
    pending.push(request.allHeaders().then((headers) => { entry.headers = JSON.stringify(headers); }).catch(() => undefined));
  });
  return { sent, settle: () => Promise.all(pending) };
}

async function buildCabinet(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Start my own cabinet/i }).first().click();
  await page.getByTestId('object-photo-input').setInputFiles('public/samples/01-teacup.jpg');
  await expect(page.locator('.photo-preview')).toBeVisible();
  await page.getByTestId('object-name').fill('The cup from Brno');
  await page.getByTestId('object-story').fill('She wrapped it in a scarf.');
  await page.getByTestId('save-object').click();
  await expect(page.getByRole('heading', { level: 2, name: 'The cup from Brno' })).toBeVisible();
}

async function seal(page: Page): Promise<string> {
  await page.getByTestId('seal-submit').click();
  await expect(page.getByTestId('seal-done')).toBeVisible();
  return page.getByTestId('seal-link').inputValue();
}

const axe = async (page: Page) => (await new AxeBuilder({ page }).analyze()).violations.map((item) => `${item.id}: ${item.nodes.map((node) => node.target).join(' ')}`);

test('a sealed copy travels to another browser, and neither its words nor its key are ever sent', async ({ page, browser }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  const sender = recordTraffic(page);

  await buildCabinet(page);
  expect(sender.sent.filter((item) => item.url.includes('/api/'))).toEqual([]);

  await page.getByRole('button', { name: 'Seal a copy' }).first().click();
  await page.getByTestId('seal-message').fill('For Anna, when she is ready.');
  expect(await axe(page)).toEqual([]);
  const link = await seal(page);
  expect(await axe(page)).toEqual([]);
  const key = link.split('.').at(-1)!;
  expect(link).toMatch(/\/#box=1[\w-]{22}\.[\w-]{43}$/);

  // A different browser: no shared storage, only the link.
  const other = await browser.newContext();
  const reader = await other.newPage();
  const receiver = recordTraffic(reader);
  reader.on('pageerror', (error) => errors.push(error.message));
  await reader.goto(link);
  await expect(reader.getByRole('heading', { level: 1, name: 'This is for you.' })).toBeVisible();
  expect(await axe(reader)).toEqual([]);
  await reader.getByTestId('open-box-button').click();
  await expect(reader.getByRole('heading', { level: 2, name: 'The cup from Brno' })).toBeVisible();
  await expect(reader.getByTestId('box-message')).toHaveText('For Anna, when she is ready.');
  await expect(reader.getByRole('button', { name: 'Edit', exact: true })).toHaveCount(0);

  // Everything both browsers sent, searched for the key and for the words.
  await sender.settle();
  await receiver.settle();
  const all = [...sender.sent, ...receiver.sent];
  const writes = all.filter((item) => item.method !== 'GET');
  expect(writes.map((item) => item.method)).toEqual(['PUT']);
  expect(writes[0].body.subarray(0, 5).toString()).toBe('KEEP1');
  const rawKey = Buffer.from(key, 'base64url');
  for (const item of all) {
    expect(item.url.startsWith(`${SITE}/`)).toBe(true);
    const everything = Buffer.concat([Buffer.from(item.url), Buffer.from(item.headers), item.body]);
    for (const secret of [key, 'Brno', 'scarf', 'Anna', 'data:image']) expect(everything.includes(secret)).toBe(false);
    expect(everything.includes(rawKey)).toBe(false);
  }

  // The reader can keep it, and it survives a reload without the link.
  await reader.getByRole('button', { name: 'Keep it in this browser' }).click();
  await expect(reader).toHaveURL(`${SITE}/`);
  await expect(reader.locator('.app-shell')).toHaveAttribute('data-save-state', 'saved');
  await reader.reload();
  await expect(reader.getByRole('heading', { level: 2, name: 'The cup from Brno' })).toBeVisible();
  await expect(reader.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
  await other.close();
  expect(errors).toEqual([]);
});

test('a box with a date stays shut, also when the visitor moves the clock', async ({ page, browser, request }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Seal a copy' }).first().click();
  await page.getByText('Not before a certain day').click();
  await page.getByTestId('seal-submit').click();
  await expect(page.getByRole('alert')).toContainText('Choose a day between');
  const day = new Date(Date.now() + 20 * 86_400_000);
  const iso = [day.getFullYear(), String(day.getMonth() + 1).padStart(2, '0'), String(day.getDate()).padStart(2, '0')].join('-');
  await page.getByTestId('seal-day').fill(iso);
  const link = await seal(page);
  const ref = /#box=([^.]+)\./.exec(link)![1];

  const other = await browser.newContext();
  const reader = await other.newPage();
  await reader.clock.setFixedTime(new Date(day.getTime() + 5 * 86_400_000));
  await reader.goto(link);
  await expect(reader.getByRole('heading', { level: 1, name: 'Not yet.' })).toBeVisible();
  await expect(reader.getByTestId('open-box-button')).toHaveCount(0);
  expect(await axe(reader)).toEqual([]);
  const direct = await request.get(`/api/boxes/${ref}`);
  expect(direct.status()).toBe(423);
  expect((await direct.body()).includes('KEEP1')).toBe(false);
  await other.close();
});

test('the sender can destroy a box, and a damaged link says what is wrong', async ({ page, browser }) => {
  page.on('dialog', (dialog) => void dialog.accept());
  await page.goto('/');
  await page.getByRole('button', { name: 'Seal a copy' }).first().click();
  const link = await seal(page);
  const other = await browser.newContext();
  const reader = await other.newPage();
  await reader.goto(link.slice(0, -4));
  await expect(reader.getByRole('heading', { level: 1, name: 'This link does not open the box.' })).toBeVisible();

  await page.getByRole('button', { name: 'Destroy the box' }).click();
  await expect(page.getByText('The box was destroyed.')).toBeVisible();
  await reader.goto('about:blank');
  await reader.goto(link);
  await expect(reader.getByRole('heading', { level: 1, name: 'This box is gone.' })).toBeVisible();
  await reader.getByRole('button', { name: 'See what The Keep is' }).click();
  await expect(reader.getByRole('heading', { level: 1, name: 'The Things We Kept' })).toBeVisible();
  await other.close();
});

test('the browser itself refuses to send anything to another website', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => fetch('https://example.com/', { mode: 'no-cors' }).then(() => 'sent', () => 'refused'));
  expect(result).toBe('refused');
});

test('sealing and opening fit on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  await page.goto('/');
  expect(await fits()).toBe(true);
  await page.getByRole('button', { name: 'Seal a copy' }).first().click();
  const link = await seal(page);
  expect(await page.locator('.seal-dialog').evaluate((node) => node.scrollWidth <= window.innerWidth)).toBe(true);
  await page.goto('about:blank');
  await page.goto(link);
  await expect(page.getByTestId('open-box-button')).toBeVisible();
  expect(await fits()).toBe(true);
});
