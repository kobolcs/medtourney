import { test, expect } from '@playwright/test';
import { stubTournaments, defaultFixtures, isoInDays, setMode } from './_fixtures';

for (const width of [1440, 390]) {
  test(`seaside suggestion starts collapsed and date is in footer at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    const fixtures = [{ name: 'Barcelona Seaside Open', location: 'Barcelona, ESP', category: 'Open, Classical',
      timeControl: '90+30', coast: 'med' as const, seaM: 100, date: isoInDays(14), dateTo: isoInDays(20),
      url: 'https://chess-results.com/tnr123.aspx', description: '' }];
    await page.route('**/tournaments_data.json', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify(fixtures) }));
    await page.route('**/tournaments_data_meta.json', route => route.fulfill({ contentType: 'application/json',
      body: JSON.stringify({ generatedAt: '2026-10-04T04:54:00Z', keptRows: 1 }) }));
    await page.goto('/');
    await expect(page.locator('#headerTournamentCount')).toHaveText('1 tournament in index');
    await expect(page.locator('#resultsCount')).toHaveText('1 tournament found');
    await expect(page.locator('#headerLiveStatus')).not.toContainText(/updated|snapshot|Oct 2026/i);
    await expect(page.locator('footer #dataFreshness')).toHaveText('Data updated 4 Oct 2026');
    await expect(page.locator('.featured-suggestion')).toBeHidden();
    await setMode(page, 'seaside');
    await expect(page.locator('.featured-suggestion')).toBeVisible();
    await expect(page.locator('.featured-suggestion')).toHaveJSProperty('open', false);
    await expect(page.locator('.featured-name-btn')).toBeHidden();
    await page.locator('.featured-suggestion > summary').click();
    await expect(page.locator('.featured-name-btn')).toBeVisible();
    await expect(page.locator('.featured-external-link')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await testInfo.attach(`seaside-open-${width}`, { body: await page.screenshot(), contentType: 'image/png' });
    await page.locator('.featured-name-btn').click();
    await expect(page.locator('#tournamentDetail')).toHaveJSProperty('open', true);
    await expect(page.locator('#tournamentDetail .detail-cr-link')).toHaveText('Registration, players, pairings and results →');
  });
}

test('no suggestion means no empty accordion; unmatched metadata cannot date loaded rows', async ({ page }) => {
  await stubTournaments(page, defaultFixtures());
  await page.route('**/tournaments_data_meta.json', route => route.fulfill({ contentType: 'application/json',
    body: JSON.stringify({ generatedAt: '2020-01-01T00:00:00Z' }) }));
  await page.goto('/');
  await expect(page.locator('#headerTournamentCount')).toHaveText('24 tournaments in index');
  await expect(page.locator('#resultsCount')).toHaveText('24 tournaments found');
  await expect(page.locator('footer #dataFreshness')).toHaveText('Data updated: date unavailable');
  await expect(page.locator('.featured-suggestion')).toBeHidden();
  await expect(page.locator('#staleness-banner')).toHaveCount(0);
  await expect(page.locator('footer .data-credit')).toContainText('chess-results.com');
});

test('seaside suggestion matches the chosen coast and dates', async ({ page }) => {
  const fixtures = [
    { name: 'Barcelona Seaside Open', location: 'Barcelona, ESP', lat: 41.38, lng: 2.17, coast: 'med' as const, date: isoInDays(9), dateTo: isoInDays(15) },
    { name: 'Lisbon Seaside Open', location: 'Lisbon, POR', lat: 38.72, lng: -9.14, coast: 'atlantic' as const, date: isoInDays(12), dateTo: isoInDays(18) },
  ].map((event, index) => ({ ...event, url: `https://chess-results.com/tnr${index + 200}.aspx`,
    description: '', category: 'Open, Classical', timeControl: '90+30' }));
  await stubTournaments(page, fixtures);
  const suggestion = page.locator('.featured-suggestion');
  await page.goto('/?med=1&sea=atlantic');
  await expect(suggestion).toBeVisible();
  await suggestion.locator('summary').click();
  await expect(suggestion).toContainText('Lisbon Seaside Open');
  await expect(suggestion).not.toContainText('Barcelona Seaside Open');

  await page.goto(`/?med=1&sea=atlantic&from=${isoInDays(20)}&to=${isoInDays(25)}`);
  await expect(page.locator('#resultsCount')).toHaveText('0 tournaments found');
  await expect(suggestion).toBeHidden();
});
