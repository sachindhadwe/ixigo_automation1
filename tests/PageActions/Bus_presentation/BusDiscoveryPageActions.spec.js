const { BusResultsPageObject } = require('../../PageObjects/Bus_presentation/BusResultsPageObject.spec.js');
const { BusDataHelper } = require('./BusDataHelper.js');

/**
 * Page Actions for Bus Departure Time, Boarding/Dropping Points, and Operator Discovery.
 */
class BusDiscoveryPageActions extends BusResultsPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    /**
     * Click a departure time window filter (e.g., "Before 10 AM", "10 AM - 5 PM").
     *
     * @param {string} slotLabel
     */
    async selectDepartureTimeSlot(slotLabel) {
        const escaped = String(slotLabel || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const slot = this.page
            .locator('button, label, div[role="button"], span')
            .filter({ hasText: new RegExp(escaped, 'i') })
            .first();
        await this.scrollToElement(slot);
        await slot.click();
        await this.page.waitForTimeout(500);
    }

    /**
     * Open a popular discovery tab ("Boarding Points", "Dropping Points", "Operators").
     *
     * @param {string} tabName
     */
    async openPopularTab(tabName) {
        const escaped = String(tabName || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const tab = this.page
            .locator('[role="tab"], button, div')
            .filter({ hasText: new RegExp(`^\\s*${escaped}\\s*$`, 'i') })
            .first();
        await this.scrollToElement(tab);
        await tab.click();
        await this.page.waitForTimeout(400);
    }

    /**
     * Select a pill/option inside the active popular tab by 0-based index.
     *
     * @param {string} tabName
     * @param {number} pillIndex
     * @returns {Promise<string>} selected option text
     */
    async selectPopularTabAndOption(tabName, pillIndex = 0) {
        await this.openPopularTab(tabName);
        const idx = Number.parseInt(pillIndex, 10) || 0;
        const candidates = this.page.locator("[class*='chip' i]:visible, [class*='pill' i]:visible, [class*='filter' i] button:visible");
        const count = await candidates.count();
        if (count === 0) {
            throw new Error(`No popular filter pills found under tab "${tabName}"`);
        }
        const target = candidates.nth(Math.min(idx, count - 1));
        const label = (await target.innerText()).trim();
        await target.click();
        await this.page.waitForTimeout(500);
        return label;
    }

    /**
     * Expand a sidebar discovery section (e.g., "Boarding Point", "Dropping Point").
     *
     * @param {string} sectionName
     * @returns {Promise<boolean>}
     */
    async expandSidebarSection(sectionName) {
        const escaped = String(sectionName || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const section = this.page
            .locator('button, div, h3, h4, span')
            .filter({ hasText: new RegExp(`^\\s*${escaped}`, 'i') })
            .first();
        await this.scrollToElement(section);
        await section.click().catch(() => {});
        await this.page.waitForTimeout(300);
        return section.isVisible();
    }

    /**
     * Extract departure times (in minutes from midnight) from visible bus cards.
     *
     * @returns {Promise<number[]>}
     */
    async getDisplayedDepartureMinutes() {
        const texts = await this.busCards.allInnerTexts().catch(() => []);
        const minutes = [];
        for (const cardText of texts) {
            const match = cardText.match(/\b(\d{1,2}:\d{2}(?:\s*(?:AM|PM))?)\b/i);
            if (match) {
                const parsed = BusDataHelper.parseMinutesFromTime(match[1]);
                if (parsed !== null) minutes.push(parsed);
            }
        }
        return minutes;
    }

    /**
     * Click Clear All to reset discovery filters.
     */
    async clearAllDiscoveryFilters() {
        await this.scrollToElement(this.clearAllButton);
        await this.clearAllButton.click();
        await this.page.waitForTimeout(600);
    }
}

module.exports = { BusDiscoveryPageActions };
