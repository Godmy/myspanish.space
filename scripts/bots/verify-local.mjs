import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const base = process.env.BOT_HISTORY_URL || 'http://localhost:5176';
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(base).hostname));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
	await page.goto(`${base}/admin`, { waitUntil: 'domcontentloaded' });
	await page.getByRole('heading', { name: 'Статистика ботов', exact: true }).waitFor();
	await page.getByText('Локальный просмотр', { exact: true }).first().waitFor();
	const metrics = {};
	for (const bot of ['trainer', 'phonetics', 'quiz']) {
		await page.locator('select[name=bot]').selectOption(bot);
		await Promise.all([
			page.waitForURL(url => url.searchParams.get('bot') === bot),
			page.getByRole('button', { name: 'Показать', exact: true }).click(),
		]);
		await page.locator('.metric strong').first().waitFor();
		assert.equal(await page.locator('.notice').count(), 0);
		metrics[bot] = await page.locator('.metric').allTextContents();
		assert.ok(await page.locator('tbody tr').count() > 0, `${bot} rows rendered`);
	}
	await page.locator('select[name=status]').selectOption('completed');
	await Promise.all([
		page.waitForURL(url => url.searchParams.get('status') === 'completed'),
		page.getByRole('button', { name: 'Показать', exact: true }).click(),
	]);
	assert.equal(await page.locator('.notice').count(), 0);
	await page.setViewportSize({ width: 390, height: 844 });
	const width = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: innerWidth }));
	assert.ok(width.content <= width.viewport + 1, `Mobile overflow: ${JSON.stringify(width)}`);
	const manifestPath = new URL('../../.bot-history/manifest.json', import.meta.url);
	const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
	for (const path of ['/.bot-history/manifest.json', '/.BOT-HISTORY/manifest.json',
		'/.bot-history/%6danifest.json', `/.bot-history/${manifest.filename}`,
		`/@fs/${fileURLToPath(manifestPath).replaceAll('\\', '/')}`]) {
		const response = await page.request.get(base + path);
		assert.ok([403, 404].includes(response.status()), `Private snapshot exposed: ${path}`);
	}
	await page.setViewportSize({ width: 1440, height: 1000 });
	await page.goto(base, { waitUntil: 'domcontentloaded' });
	const entry = page.getByRole('link', { name: 'Статистика ботов', exact: true });
	await entry.waitFor();
	assert.equal(await entry.getAttribute('href'), '/admin');
	await entry.click();
	await page.getByRole('heading', { name: 'Статистика ботов', exact: true }).waitFor();
	if (process.env.BOT_HISTORY_SCREENSHOT) await page.screenshot({ path: process.env.BOT_HISTORY_SCREENSHOT, fullPage: true });
	assert.deepEqual(errors, []);
	console.log(JSON.stringify({ passed: true, metrics, privateFilesBlocked: true, mobileWidth: width }));
} finally { await browser.close(); }
