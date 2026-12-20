import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test('the sample cabinet renders, is accessible, and exports itself', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'The Things We Kept' })).toBeVisible();
  await expect(page.locator('.object-row')).toHaveCount(5);
  await expect(page.getByText('Sample cabinet.', { exact: true })).toBeVisible();
  await expect(page.getByText('A sample cabinet · Art Institute of Chicago, CC0')).toBeVisible();

  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download HTML' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('the-things-we-kept.html');
  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  const html = readFileSync(filePath!, 'utf8');
  expect(html).toContain('The Things We Kept');
  expect(html).toContain('Teacup');
  expect(html).toContain('data:image/jpeg;base64,');
  expect(html).not.toContain('<script>alert');
  expect(errors).toEqual([]);
});

test('a visitor can build, record, edit and keep a cabinet locally', async ({ page }) => {
  const errors = collectErrors(page);
  const externalRequests: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (/^https?:/i.test(url) && !url.startsWith('http://127.0.0.1:4173/')) externalRequests.push(url);
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Start my own cabinet/i }).first().click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Add an object' })).toBeVisible();

  await page.getByTestId('object-photo-input').setInputFiles('public/samples/01-teacup.jpg');
  await expect(page.locator('.photo-preview')).toBeVisible();
  await expect(page.getByTestId('vision-suggestions')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('vision-suggestions')).toContainText('cup');

  await page.getByTestId('object-name').fill('The tea cup that crossed an ocean');
  await page.getByTestId('object-date').fill('c. 1795');
  await page.getByTestId('object-place').fill('Prague, Czechia');
  await page.getByTestId('object-story').fill('She wrapped it in a scarf and carried it across three borders. It arrived without a chip.');

  await page.getByTestId('record-audio').click();
  await expect(page.getByTestId('stop-audio')).toBeVisible();
  await page.waitForTimeout(1200);
  await page.getByTestId('stop-audio').click();
  await expect(page.locator('.audio-saved audio')).toBeVisible({ timeout: 15_000 });

  await page.getByTestId('save-object').click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { level: 2, name: 'The tea cup that crossed an ocean' })).toBeVisible();
  await expect(page.locator('.voice-note audio')).toBeVisible();

  // Editing an object must keep its identity and update the label in place.
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(page.getByTestId('object-name')).toHaveValue('The tea cup that crossed an ocean');
  await page.getByTestId('object-name').fill('The tea cup that crossed an ocean, twice');
  await page.getByTestId('save-object').click();
  await expect(page.getByRole('heading', { level: 2, name: 'The tea cup that crossed an ocean, twice' })).toBeVisible();

  // The cover can be renamed and the whole thing persists across reloads.
  await page.getByRole('button', { name: 'Edit cover' }).click();
  await expect(page.getByRole('heading', { name: 'Edit the cover' })).toBeVisible();
  await page.getByLabel('Museum name').fill('Things That Crossed an Ocean');
  await page.getByRole('button', { name: 'Save cover' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Things That Crossed an Ocean' })).toBeVisible();
  await expect(page.locator('.app-shell')).toHaveAttribute('data-save-state', 'saved');

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Things That Crossed an Ocean' })).toBeVisible();
  await expect(page.locator('.object-row')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 2, name: 'The tea cup that crossed an ocean, twice' })).toBeVisible();
  await expect(page.locator('.voice-note audio')).toBeVisible();
  expect(externalRequests).toEqual([]);
  expect(errors).toEqual([]);
});

test('the layout holds together on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'The Things We Kept' })).toBeVisible();
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);
});
