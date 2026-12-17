const { BusResultsPageObject } = require('../../PageObjects/Bus_presentation/BusResultsPageObject.spec.js');
const { BusDataHelper } = require('./BusDataHelper.js');

/**
 * Page Actions for Bus Result Sorting, Card Fields Verification, and Bus Details Expansion.
 */
class BusResultsPageActions extends BusResultsPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    /**
     * Locate a sort button/tab by label (Price, Seats, Ratings, Departure Time, Arrival Time).
     *
     * @param {string} sortLabel
     */
    getSortControl(sortLabel) {
        const escaped = String(sortLabel || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return this.page
            .locator('button, [role="tab"], div[role="button"], span')
            .filter({ hasText: new RegExp(`^\\s*${escaped}\\s*$`, 'i') })
            .first();
    }

    /**
     * Click a sort control.
     *
     * @param {string} sortLabel
     */
    async clickSortOption(sortLabel) {
        const ctrl = this.getSortControl(sortLabel);
        await this.scrollToElement(ctrl);
        await ctrl.click();
        await this.page.waitForTimeout(500);
    }

    /**
     * Read numeric fares across displayed bus cards.
     *
     * @returns {Promise<number[]>}
     */
    async getBusFares() {
        await this.firstBusCard.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
        const texts = await this.busCards.allInnerTexts().catch(() => []);
        return texts
            .map((t) => {
                const m = t.replace(/,/g, '').match(/₹\s*(\d{2,6})/);
                return m ? Number.parseInt(m[1], 10) : BusDataHelper.parseFareAmount(t);
            })
            .filter((n) => Number.isFinite(n));
    }

    /**
     * Read available seat counts across displayed bus cards.
     *
     * @returns {Promise<number[]>}
     */
    async getBusSeatCounts() {
        const texts = await this.busCards.allInnerTexts().catch(() => []);
        return texts
            .map((t) => {
                const m = t.match(/(\d+)\s*Seats?\s*Left/i) || t.match(/(\d+)\s*Seats?/i);
                return m ? Number.parseInt(m[1], 10) : null;
            })
            .filter((n) => Number.isFinite(n));
    }

    /**
     * Read ratings across displayed bus cards.
     *
     * @returns {Promise<number[]>}
     */
    async getBusRatings() {
        const texts = await this.busCards.allInnerTexts().catch(() => []);
        return texts
            .map((t) => {
                const m = t.match(/\b([1-5]\.\d)\b/);
                return m ? Number.parseFloat(m[1]) : null;
            })
            .filter((n) => Number.isFinite(n));
    }

    /**
     * Read departure or arrival times (in minutes from midnight) from displayed bus cards.
     *
     * @param {'departure' | 'arrival'} which
     * @returns {Promise<number[]>}
     */
    async getBusTimesInMinutes(which = 'departure') {
        const texts = await this.busCards.allInnerTexts().catch(() => []);
        const idx = which === 'arrival' ? 1 : 0;
        return texts
            .map((t) => {
                const matches = t.match(/\b\d{1,2}:\d{2}(?:\s*(?:AM|PM))?\b/gi) || [];
                const target = matches[idx] || matches[0];
                return target ? BusDataHelper.parseMinutesFromTime(target) : null;
            })
            .filter((n) => n !== null);
    }

    /**
     * Verify whether a sort control appears highlighted/active.
     *
     * @param {string} sortLabel
     * @returns {Promise<boolean>}
     */
    async isSortControlHighlighted(sortLabel) {
        const ctrl = this.getSortControl(sortLabel);
        return ctrl.evaluate((el) => {
            const cls = el.className || '';
            const style = window.getComputedStyle(el);
            return (
                /\b(active|selected|primary)\b/i.test(cls) ||
                el.getAttribute('aria-selected') === 'true' ||
                style.borderColor === 'rgb(252, 121, 13)' ||
                style.color === 'rgb(252, 121, 13)'
            );
        }).catch(() => false);
    }

    /**
     * Expand "Bus details" on the first bus card.
     *
     * @returns {Promise<string>}
     */
    async expandFirstBusDetails() {
        await this.firstBusCard.waitFor({ state: 'visible', timeout: 15000 });
        const detailsToggle = this.firstBusCard.getByText(/Bus details/i).first();
        await this.scrollToElement(detailsToggle);
        await detailsToggle.click();
        await this.page.waitForTimeout(400);
        return (await this.firstBusCard.innerText()).trim();
    }
}

module.exports = { BusResultsPageActions };
