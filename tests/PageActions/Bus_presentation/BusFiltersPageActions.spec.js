const { BusResultsPageObject } = require('../../PageObjects/Bus_presentation/BusResultsPageObject.spec.js');
const { BusDataHelper } = require('./BusDataHelper.js');

/**
 * Page Actions for Bus Type and Fare Filters on Ixigo Bus Results.
 */
class BusFiltersPageActions extends BusResultsPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    /**
     * Locate a bus type filter control by label (e.g., AC, Non AC, Seater, Sleeper).
     *
     * @param {string} busType
     */
    getBusTypeControl(busType) {
        const escaped = String(busType || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return this.page
            .locator('button, label, div[role="button"], span')
            .filter({ hasText: new RegExp(`^\\s*${escaped}\\s*$`, 'i') })
            .first();
    }

    /**
     * Apply a single bus type filter.
     *
     * @param {string} busType
     */
    async applyBusTypeFilter(busType) {
        if (!busType) return;
        const control = this.getBusTypeControl(busType);
        await this.scrollToElement(control);
        await control.click();
        await this.page.waitForTimeout(500);
    }

    /**
     * Check whether a bus type filter button/chip looks highlighted per JSON style rules.
     *
     * @param {string} busType
     * @param {{ activeClassRegex?: string, primaryClassRegex?: string, activeBorderColor?: string }} highlightStyles
     * @returns {Promise<boolean>}
     */
    async isBusTypeHighlighted(busType, highlightStyles = {}) {
        const control = this.getBusTypeControl(busType);
        const activeRe = new RegExp(highlightStyles.activeClassRegex || '\\bactive\\b', 'i');
        const primaryRe = new RegExp(highlightStyles.primaryClassRegex || '\\bprimary\\b', 'i');
        const expectedBorder = highlightStyles.activeBorderColor || 'rgb(252, 121, 13)';

        return control.evaluate((el, cfg) => {
            const cls = el.className || '';
            const style = window.getComputedStyle(el);
            const ariaPressed = el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-selected') === 'true';
            return (
                new RegExp(cfg.activeSrc, 'i').test(cls) ||
                new RegExp(cfg.primarySrc, 'i').test(cls) ||
                style.borderColor === cfg.expectedBorder ||
                ariaPressed
            );
        }, { activeSrc: activeRe.source, primarySrc: primaryRe.source, expectedBorder });
    }

    /**
     * Adjust a fare slider ('min' or 'max') by a given number of keyboard steps.
     *
     * @param {'min' | 'max'} sliderType
     * @param {number} steps
     * @returns {Promise<{ before: string, after: string }>}
     */
    async adjustFareSlider(sliderType, steps) {
        const isMax = String(sliderType || '').toLowerCase() === 'max';
        const slider = isMax ? this.maxFareSlider : this.minFareSlider;
        await this.scrollToElement(slider);

        const readVal = async () => (
            (await slider.getAttribute('aria-valuenow')) ||
            (await slider.inputValue().catch(() => '')) ||
            (await slider.getAttribute('value')) ||
            ''
        );

        const before = await readVal();
        await slider.focus();
        const key = isMax ? 'ArrowLeft' : 'ArrowRight';
        const stepCount = Math.max(1, Number.parseInt(steps, 10) || 1);
        for (let i = 0; i < stepCount; i++) {
            await this.page.keyboard.press(key);
        }
        await this.page.waitForTimeout(400);
        const after = await readVal();
        return { before, after };
    }

    /**
     * Return all visible bus card texts.
     *
     * @returns {Promise<string[]>}
     */
    async getBusCardTexts() {
        await this.firstBusCard.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
        const texts = await this.busCards.allInnerTexts().catch(() => []);
        return texts.map((t) => t.trim()).filter(Boolean);
    }

    /**
     * Extract numeric fares from currently visible bus cards.
     *
     * @returns {Promise<number[]>}
     */
    async getDisplayedBusFares() {
        const texts = await this.getBusCardTexts();
        return texts
            .map((t) => {
                const m = t.replace(/,/g, '').match(/₹\s*(\d{2,6})/);
                return m ? Number.parseInt(m[1], 10) : BusDataHelper.parseFareAmount(t);
            })
            .filter((n) => Number.isFinite(n));
    }

    /**
     * Click Clear All to reset active filters.
     */
    async clearAllFilters() {
        await this.scrollToElement(this.clearAllButton);
        await this.clearAllButton.click();
        await this.page.waitForTimeout(600);
    }
}

module.exports = { BusFiltersPageActions };
