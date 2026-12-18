const { SeatAvailabilityPageObject } = require('../../PageObjects/TrainModule/SeatAvailabilityPageObject.spec.js');

/**
 * Page Actions for ixigo Train Seat Availability Check.
 */
class SeatAvailabilityPageActions extends SeatAvailabilityPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    /**
     * Navigate directly to the Seat Availability page.
     */
    async openSeatAvailabilityPage() {
        await this.registerPopupHandler();
        await this.launchBrowserAndGotoURL(this.seatAvailabilityUrl);
        await this.page.waitForLoadState('load').catch(() => {});
        await this.originInput.waitFor({ state: 'visible', timeout: 25000 });
    }

    /**
     * Open ixigo Trains page and click the Seat Availability feature tile.
     */
    async openFromTrainsTile() {
        await this.openTrainsPage();
        await this.clickTileAndWaitForUrl(this.seatAvailabilityTile, /train-seat-availability|seat-availability/i);
    }

    /**
     * Enter a station code or name in Origin or Destination and pick the matching suggestion.
     * @param {import('@playwright/test').Locator} inputLocator
     * @param {string} stationText
     * @param {import('@playwright/test').Locator} [suggestionLocator]
     */
    async selectStation(inputLocator, stationText, suggestionLocator = this.stationSuggestionItems) {
        await inputLocator.waitFor({ state: 'visible', timeout: 15000 });
        for (let attempt = 0; attempt < 2; attempt++) {
            await inputLocator.click();
            await inputLocator.fill('');
            await inputLocator.pressSequentially(String(stationText), { delay: 40 });

            const match = suggestionLocator.filter({ hasText: new RegExp(stationText, 'i') }).first();
            await match.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
            if (await match.isVisible().catch(() => false)) {
                await match.click();
                await this.page.waitForTimeout(300);
            }
            const currentVal = (await inputLocator.inputValue().catch(() => '')).trim();
            if (currentVal.toLowerCase().includes(String(stationText).toLowerCase())) {
                return;
            }
            await this.page.waitForTimeout(500);
        }
    }

    /**
     * Search seat availability for an origin, destination, and optional quick date option.
     * @param {string} origin
     * @param {string} destination
     * @param {string} [quickOption]
     */
    async searchSeatAvailability(origin, destination, quickOption) {
        await this.selectStation(this.originInput, origin, this.originSuggestionItems);
        await this.selectStation(this.destinationInput, destination, this.destinationSuggestionItems);
        if (quickOption) {
            const testId = quickOption.toLowerCase().includes('tomorrow') ? 'tomorrow' : 'day-after-tomorrow';
            const optionBtn = this.page.locator(`[data-testid="${testId}"], button:has-text("${quickOption}")`).first();
            if (await optionBtn.isVisible().catch(() => false)) {
                await optionBtn.click();
            }
        }
        await this.checkAvailabilityButton.click();
        await this.page.waitForLoadState('domcontentloaded');
    }

    /**
     * Select a travel class chip/button (e.g. SL, 3A, CC, 2A).
     * @param {string} classCode
     */
    async selectTravelClass(classCode) {
        await this.page.waitForURL(/search-pwa|from\//i, { timeout: 15000 }).catch(() => {});
        await this.fareElements.first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
        const classBtn = this.page.locator(
            `button:has-text("${classCode}"), [role="tab"]:has-text("${classCode}"), span:text-is("${classCode}"), div:text-is("${classCode}")`
        ).first();
        if (!(await classBtn.isVisible().catch(() => false))) {
            await this.page.mouse.wheel(0, 600).catch(() => {});
            await this.page.waitForTimeout(500);
        }
        await classBtn.waitFor({ state: 'visible', timeout: 20000 });
        await this.scrollToElement(classBtn);
        await classBtn.click().catch(() => {});
        await this.page.waitForTimeout(500);
    }

    /**
     * Click Check Availability with empty origin and destination fields.
     */
    async submitEmptyStations() {
        await this.page.waitForLoadState('load').catch(() => {});
        await this.originInput.fill('');
        await this.destinationInput.fill('');
        await this.checkAvailabilityButton.click();
        if (!(await this.validationError.isVisible().catch(() => false))) {
            await this.page.waitForTimeout(1000);
            await this.checkAvailabilityButton.click().catch(() => {});
        }
    }
}

module.exports = { SeatAvailabilityPageActions };
