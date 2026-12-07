import { test, expect } from '@playwright/test';
import { openFilters, stubTournaments } from './_fixtures';

test('time control is visible with results and date, country and eligibility have mobile shortcuts', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await stubTournaments(page);
    await page.goto('/');

    await expect(page.getByRole('group', { name: 'Time control' })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Rapid', exact: true })).toBeInViewport();
    await expect(page.locator('.tournament-card').first()).toBeVisible();

    await openFilters(page);
    const shortcuts = page.getByRole('navigation', { name: 'Find a filter' });
    await expect(shortcuts.getByRole('link', { name: 'Dates' })).toBeInViewport();
    await shortcuts.getByRole('link', { name: 'Dates' }).click();
    await expect(page.getByRole('button', { name: '12 Months' })).toBeInViewport();
    await shortcuts.getByRole('link', { name: 'Country' }).click();
    await expect(page.locator('#countrySearch')).toBeInViewport();
    await shortcuts.getByRole('link', { name: 'Who can play' }).click();
    await expect(page.locator('#advancedFilters > summary')).toBeInViewport();
    await expect(page.getByRole('checkbox', { name: "Women's Tournaments" })).toBeVisible();
    await expect(page.locator('#ratingCategory option[value^="min:"]')).toHaveCount(0);
});

test('coastal regions refine Seaside mode rather than appearing as a general filter', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await stubTournaments(page);
    await page.goto('/');
    const coasts = page.locator('#seaPicker');

    await expect(coasts).toBeHidden();
    await page.getByRole('button', { name: /Seaside$/ }).click();
    await expect(page.getByRole('group', { name: 'Coastal regions' })).toBeVisible();
    await expect(coasts.getByRole('checkbox', { name: 'Atlantic' })).toBeVisible();
    await page.getByRole('button', { name: 'All Europe' }).click();
    await expect(coasts).toBeHidden();
});
