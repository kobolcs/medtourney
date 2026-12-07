import { expect, test } from '@playwright/test';
import { stubTournaments, type TournamentFixture } from './_fixtures';

const fixtures: TournamentFixture[] = [
    { name: 'Same Month Open', location: 'Barcelona, ESP', coast: 'med' as const, date: '2026-10-03', dateTo: '2026-10-10' },
    { name: 'Cross Month Open', location: 'Vienna, AUT', date: '2026-10-30', dateTo: '2026-11-02' },
    { name: 'Cross Year Open', location: 'Barcelona, ESP', coast: 'med' as const, date: '2026-12-30', dateTo: '2027-01-03' },
    { name: 'Next Year Open', location: 'Vienna, AUT', category: 'Open, Classical, S50+', date: '2027-01-07' },
].map((event, index) => ({
    category: 'Open, Classical',
    description: '',
    timeControl: '90+30',
    url: `https://chess-results.com/tnr${index + 200}.aspx`,
    ...event,
}));

test.use({ colorScheme: 'light' });

test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-09-01T12:00:00Z'));
    await stubTournaments(page, fixtures);
    await page.goto('/?from=2026-10-01&to=2027-01-15');
});

test('same-month dates share a line and cross-month/year dates remain unambiguous', async ({ page }) => {
    const badge = (name: string) => page.getByRole('article', { name }).locator('.tournament-date-badge');
    const same = badge('Same Month Open');
    await expect(same.locator('.tournament-date-badge-start')).toHaveText('3–10 Oct', { useInnerText: false });
    await expect(same.locator('.tournament-date-badge-end')).toHaveCount(0);
    await expect(same.locator('.sr-only')).toHaveText('3–10 Oct 2026');
    const inline = await same.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        const day = el.querySelector('.tournament-date-badge-day')!.getBoundingClientRect();
        const month = el.querySelector('.tournament-date-badge-month')!.getBoundingClientRect();
        return day.top === month.top && day.left >= rect.left && month.right <= rect.right;
    });
    expect(inline).toBe(true);

    const crossMonth = badge('Cross Month Open');
    await expect(crossMonth.locator('.tournament-date-badge-start')).toHaveText('30 Oct');
    await expect(crossMonth.locator('.tournament-date-badge-end')).toHaveText('– 2 Nov');
    const crossYear = badge('Cross Year Open');
    await expect(crossYear.locator('.tournament-date-badge-end')).toHaveText('– 3 Jan');
    await expect(crossYear.locator('.tournament-date-badge-year')).toHaveText('2026–2027');
    await expect(crossYear.locator('.sr-only')).toHaveText('30 Dec 2026–3 Jan 2027');
    await expect(badge('Next Year Open').locator('.tournament-date-badge-year')).toHaveText('2027');
});

test('warm, cool and plain date badge text clears 4.5:1 contrast in light and dark themes', async ({ page }) => {
    const badges = page.locator('.tournament-date-badge');
    await expect(badges).toHaveCount(4);
    await expect(page.locator('.tournament-card--mediterranean .tournament-date-badge')).toHaveCount(2);
    await expect(page.locator('.tournament-card--senior .tournament-date-badge')).toHaveCount(1);
    await expect(page.locator('.tournament-card--mediterranean .tournament-date-badge-year')).toHaveCount(1);
    await expect(page.locator('.tournament-card--senior .tournament-date-badge-year')).toHaveCount(1);
    for (const theme of ['light', 'dark']) {
        await expect(page.locator('body')).toHaveClass(theme === 'dark' ? /dark-theme/ : /^(?!.*dark-theme)/);
        const ratios = await badges.evaluateAll((elements) => {
            const channels = (color: string): number[] => color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
            const luminance = (rgb: number[]): number => rgb.map(value => {
                const s = value / 255;
                return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
            }).reduce((total, value, i) => total + value * [.2126, .7152, .0722][i]!, 0);
            return elements.flatMap((badge) => {
                const background = channels(getComputedStyle(badge).backgroundColor);
                return [...badge.querySelectorAll('.tournament-date-badge-start, .tournament-date-badge-end, .tournament-date-badge-year')]
                    .map((label) => {
                        const style = getComputedStyle(label);
                        const opacity = Number(style.opacity);
                        const effectiveFg = channels(style.color).map((value, i) =>
                            value * opacity + background[i]! * (1 - opacity));
                        const a = luminance(effectiveFg);
                        const b = luminance(background);
                        return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
                    });
            });
        });
        expect(Math.min(...ratios), `${theme} theme minimum contrast`).toBeGreaterThanOrEqual(4.5);
        if (theme === 'light') await page.getByRole('button', { name: /switch to dark mode/i }).click();
    }
});
