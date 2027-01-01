import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const app = '/nutrition-app/';

test.beforeEach(async ({ request }) => {
  expect((await request.post('/__test/build/1')).status()).toBe(204);
});

test('reloads offline with IndexedDB and cached Rust Wasm', async ({ page, context, browser }) => {
  test.info().annotations.push({ type: 'browser', description: browser.version() });
  await page.goto(app);
  await expect(page.getByRole('status')).toHaveText('Ready for offline use.');
  await page.getByRole('button', { name: 'Save sample increment' }).click();
  await expect(page.getByText('Sample count: 1')).toBeVisible();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Sample count: 1')).toBeVisible();
  await page.getByRole('button', { name: 'Run check', exact: true }).click();
  await expect(page.getByText('Wasm result: 55.')).toBeVisible();
  await page.getByRole('button', { name: 'Run long check' }).click();
  await expect(page.getByText('Wasm workload running…')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel check' }).click();
  await expect(page.getByText('Wasm workload cancelled.')).toBeVisible();
  await page.getByRole('button', { name: 'Run check', exact: true }).click();
  await expect(page.getByText('Wasm result: 55.')).toBeVisible();
});

test('prompts for a new build and retains IndexedDB on activation', async ({ page, request }) => {
  await page.goto(app);
  await expect(page.getByText('Platform feasibility · Build 1')).toBeVisible();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.getByRole('button', { name: 'Save sample increment' }).click();
  await expect(page.getByText('Sample count: 1')).toBeVisible();

  expect((await request.post('/__test/build/2')).status()).toBe(204);
  await page.evaluate(async () => (await navigator.serviceWorker.ready).update().then(() => undefined));
  await expect(page.getByRole('button', { name: 'Apply update' })).toBeVisible();
  await expect(page.getByText('Platform feasibility · Build 1')).toBeVisible();

  await page.getByRole('button', { name: 'Apply update' }).click();
  await expect(page.getByText('Platform feasibility · Build 2')).toBeVisible();
  await expect(page.getByText('Sample count: 1')).toBeVisible();
});

test('downloads and imports JSON, rejecting invalid data without replacement', async ({ page }) => {
  await page.goto(app);
  await page.getByRole('button', { name: 'Save sample increment' }).click();
  await expect(page.getByText('Sample count: 1')).toBeVisible();
  const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download sample JSON' }).click();
  const download = await waiting;
  expect(download.suggestedFilename()).toBe('nutrition-feasibility.json');
  const path = await download.path();
  expect(JSON.parse(await readFile(path, 'utf8'))).toEqual({ format: 'nutrition-feasibility', count: 1 });
  const input = page.getByLabel('Import sample JSON');
  await input.setInputFiles({
    name: 'invalid.json', mimeType: 'application/json',
    buffer: Buffer.from('{"format":"nutrition-feasibility","count":-1}'),
  });
  await expect(page.getByText('Choose a valid feasibility sample.')).toBeVisible();
  await expect(page.getByText('Sample count: 1')).toBeVisible();
  await page.getByRole('button', { name: 'Save sample increment' }).click();
  await expect(page.getByText('Sample count: 2')).toBeVisible();
  await input.setInputFiles(path);
  await expect(page.getByText('Sample count: 1')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Sample count: 1')).toBeVisible();
});

// Code 0012345678905 encoded independently from the decoder. A
// zero-prefixed EAN-13 is optically equivalent to a UPC-A.
const barcode = '101' + '000110100110010010011011110101000110110001' +
  '01010' + '101000010001001001000111010011100101001110' + '101';

test('decodes an EAN-13 frame from a synthetic MediaStream', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'This test injects a canvas capture MediaStream in Chromium.');
  await page.addInitScript((bits) => {
    navigator.mediaDevices.getUserMedia = async () => {
      const frame = document.createElement('canvas');
      frame.width = 640;
      frame.height = 360;
      const context = frame.getContext('2d')!;
      context.fillStyle = 'white';
      context.fillRect(0, 0, frame.width, frame.height);
      const stream = frame.captureStream(10);
      context.fillStyle = 'black';
      for (const [index, bit] of [...bits].entries()) {
        if (bit === '1') context.fillRect(82 + index * 5, 90, 5, 180);
      }
      return stream;
    };
  }, barcode);
  await page.goto(app);
  await page.getByRole('button', { name: 'Start camera' }).click();
  await expect(page.getByLabel('Barcode', { exact: true })).toHaveValue('0012345678905');
  await expect(page.getByText('Barcode read.')).toBeVisible();
});

test('exposes manual barcode when camera access is rejected', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('Camera permission denied', 'NotAllowedError');
    };
  });
  await page.goto(app);
  await page.getByRole('button', { name: 'Start camera' }).click();
  await expect(page.getByText('Camera access denied. Enter the code manually.')).toBeVisible();
  await page.getByLabel('Barcode', { exact: true }).fill('036000291452');
  await expect(page.getByLabel('Barcode', { exact: true })).toHaveValue('036000291452');
});

test('writes a sample and reconnects a persisted directory handle using browser-private files', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'The desktop picker probe is only enabled in Chromium.');
  // Only the OS picker is replaced. The returned handle, file operations
  // and IndexedDB structured cloning are the browser implementations.
  await page.addInitScript(() => {
    window.showDirectoryPicker = async () => {
      const root = await navigator.storage.getDirectory();
      return root.getDirectoryHandle('nutrition-probe', { create: true });
    };
  });
  await page.goto(app);
  await page.getByRole('button', { name: 'Save sample increment' }).click();
  await expect(page.getByText('Sample count: 1')).toBeVisible();
  await page.getByRole('button', { name: 'Choose folder' }).click();
  await expect(page.getByText('Folder connected.')).toBeVisible();
  await page.getByRole('button', { name: 'Write sample to folder' }).click();
  await expect(page.getByText('Probe file saved.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Saved folder reconnected.')).toBeVisible();
  await page.getByRole('button', { name: 'Read sample from folder' }).click();
  await expect(page.getByText('Folder sample count: 1.')).toBeVisible();

  await page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    const folder = await root.getDirectoryHandle('nutrition-probe');
    const file = await folder.getFileHandle('nutrition-feasibility.json');
    const stream = await file.createWritable();
    await stream.write('{}');
    await stream.close();
  });
  await page.getByRole('button', { name: 'Write sample to folder' }).click();
  await expect(page.getByText('Choose a valid feasibility sample.')).toBeVisible();
  const preserved = await page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    const folder = await root.getDirectoryHandle('nutrition-probe');
    const file = await folder.getFileHandle('nutrition-feasibility.json');
    return (await file.getFile()).text();
  });
  expect(preserved).toBe('{}');
});

test('observes custom fetch User-Agent delivery on a local server', async ({ page, browser }) => {
  await page.goto(app);
  const result = await page.evaluate(async () => {
    const response = await fetch('/__test/user-agent', {
      headers: { 'User-Agent': 'NutritionFeasibility/0.1' },
    });
    return response.json() as Promise<{ custom: boolean }>;
  });
  expect(typeof result.custom).toBe('boolean');
  test.info().annotations.push({
    type: 'provider feasibility',
    description: `${browser.version()} sent custom header: ${result.custom}`,
  });
  console.info(`Browser ${browser.version()} sent custom fetch User-Agent: ${result.custom}`);
});
