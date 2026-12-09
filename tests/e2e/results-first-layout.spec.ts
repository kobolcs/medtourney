import { test, expect } from '@playwright/test';
import { stubTournaments, openFilters, openAdvancedFilters } from './_fixtures';

/**
 * Results-first layout: auto-search on load, a primary filter bar with
 * advanced controls tucked behind a "More filters" drawer, and a redesigned
 * tournament card (date badge + name link).
 */
test.describe('Results-First Layout', () => {
  test.beforeEach(async ({ page }) => {
    await stubTournaments(page);
  });

  test('auto-searches on page load without clicking Search', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.tournament-card').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#resultsCount')).toBeVisible();
  });

  test('eligibility starts expanded while primary controls stay visible', async ({ page }) => {
    await page.goto('/');

    const details = page.locator('#advancedFilters');
    await expect(details).toHaveJSProperty('open', true);
    await expect(page.getByLabel('Classical', { exact: true })).toBeVisible();
    await openFilters(page); // phones: the remaining filters live in a bottom sheet

    // Primary controls are usable without opening the drawer.
    await expect(page.locator('#startDate')).toBeVisible();
    await expect(page.locator('#endDate')).toBeVisible();
    await expect(page.locator('.mode-switch-btn[data-mode="seaside"]')).toBeVisible();
    // Duration was promoted out of the drawer to the first tier.
    await expect(page.locator('#minDays')).toBeVisible();
    // The old "Mediterranean Seaside Only" checkbox is gone from view - the
    // mode switch is its only visible control.
    await expect(page.locator('#mediterraneanOnly')).toBeHidden();

    // Advanced-only controls are not visible until the drawer opens (the
    // phone sheet expands the drawer itself when it opens).
    if (!(await page.locator('#openFiltersBtn').isVisible())) {
      await expect(page.getByLabel('Open to all', { exact: true })).toBeVisible();
    }
  });

  test('the open phone filter sheet is usable while the page behind it is inert', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await openFilters(page);

    // <main> holds the sheet, so it must not be inert itself - only what surrounds the sheet.
    await page.locator('#minDays').selectOption({ index: 1 });
    await page.getByLabel('Open to all', { exact: true }).click();
    await expect(page.locator('header')).toHaveJSProperty('inert', true);
    await expect(page.locator('#main-content')).toHaveJSProperty('inert', false);

    await page.locator('#filtersSheet .sheet-close').click();
    await expect(page.locator('header')).toHaveJSProperty('inert', false);
  });

  test('phone filter sheet owns Escape and blocks the help shortcut', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const search = page.locator('#quickSearch');
    await search.fill('Barcelona');
    await openFilters(page);
    const close = page.getByRole('button', { name: 'Close filters' });
    await expect(close).toBeFocused();
    await page.keyboard.press('F1');
    await expect(page.locator('#helpModal')).toBeHidden();
    await expect(close).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#openFiltersBtn')).toBeFocused();
    await expect(search).toHaveValue('Barcelona');
    await expect(page.locator('.tournament-card').first()).toContainText('Barcelona');
  });

  for (const width of [320, 390]) {
    test(`the first tournament name is above the filters button at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/');
      const name = page.locator('.tournament-name').first();
      await expect(name).toBeVisible();
      const bounds = (await name.boundingBox())!;
      const filters = (await page.locator('#openFiltersBtn').boundingBox())!;
      const lineHeight = await name.evaluate(el => parseFloat(getComputedStyle(el).lineHeight));
      expect(bounds.y + lineHeight).toBeLessThan(filters.y);
    });
  }

  test('clicking "More filters" opens the drawer and reveals advanced controls', async ({ page }) => {
    await page.goto('/');
    await openAdvancedFilters(page); // clicks the summary unless the phone sheet already opened it

    await expect(page.locator('#advancedFilters')).toHaveJSProperty('open', true);
    await expect(page.getByLabel('Open to all', { exact: true })).toBeVisible();
  });

  test('the filter count badge reflects active advanced filters', async ({ page }) => {
    await page.goto('/');

    const badge = page.locator('#advancedFilterCount');
    await expect(badge).toBeHidden();
    await openAdvancedFilters(page);
    // openOnly ships checked, so unchecking it counts as one active filter...
    await page.getByLabel('Open to all', { exact: true }).uncheck();
    // ...and checking S50+ counts as a second.
    await page.getByLabel(/S50\+.*Senior/i).check();

    await expect(badge).toBeVisible();
    await expect(badge).toHaveText('2');
  });

  test('a saved advanced filter preference auto-opens the drawer on reload', async ({ page }) => {
    await page.goto('/');
    await openAdvancedFilters(page);
    await page.getByLabel('Open to all', { exact: true }).uncheck();
    // Filter preferences save on change — give the write a moment to land.
    await page.waitForTimeout(300);

    await page.reload();
    await page.waitForLoadState('domcontentloaded');

    // The restored preference narrows results, so init must auto-open the
    // drawer rather than leaving it invisibly active behind a closed summary.
    await expect(page.locator('#advancedFilters')).toHaveJSProperty('open', true);
    await expect(page.locator('#advancedFilterCount')).toHaveText('1');
  });

  test('the first tournament card sits above the fold on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/');

    const firstCard = page.locator('.tournament-card').first();
    await expect(firstCard).toBeVisible({ timeout: 10000 });

    const box = await firstCard.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeLessThan(1000);
  });

  test('a tournament card carries a date badge and a name link to chess-results.com', async ({ page }) => {
    await page.goto('/');

    const firstCard = page.locator('.tournament-card').first();
    await expect(firstCard).toBeVisible({ timeout: 10000 });

    await expect(firstCard.locator('.tournament-date-badge')).toBeVisible();

    const nameLink = firstCard.locator('.tournament-name .tournament-link');
    await expect(nameLink).toBeVisible();
    await expect(nameLink).toHaveAttribute('href', /^\?t=/);
  });
});

for (const width of [1440, 390, 320]) {
  test(`time controls stay usable above results at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await stubTournaments(page);
    await page.goto('/');
    await expect(page.locator('.tournament-card').first()).toBeVisible();
    const calendar = page.locator('.calendar-export-btn').first();
    await expect(calendar).toBeVisible();
    await expect(calendar).toHaveCSS('opacity', '1');
    const tempo = page.locator('.time-control-toolbar');
    await expect(tempo).toBeVisible();
    await expect(page.locator('#filtersSheet')).not.toHaveClass(/is-open/);
    await page.locator('#rapidTime').uncheck();
    await page.locator('#blitzTime').uncheck();
    await expect(page).toHaveURL(/tc=classical/);
    await page.locator('#allTimeControls').click();
    await expect(page.locator('#rapidTime')).toBeChecked();
    await expect(page.locator('#blitzTime')).toBeChecked();
    const bounds = await tempo.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    // Location + airport context must also fit inside the card, not just the page.
    const overflows = await page.locator('.tournament-place').evaluateAll(places =>
      places.map(place => place.getBoundingClientRect().right -
        place.closest('.tournament-body')!.getBoundingClientRect().right));
    expect(overflows.length).toBeGreaterThan(0);
    expect(Math.max(...overflows)).toBeLessThanOrEqual(1);
    await testInfo.attach(`workspace-${width}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
  });
}
