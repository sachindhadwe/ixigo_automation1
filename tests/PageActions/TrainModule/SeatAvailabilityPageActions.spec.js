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
        await this.originInput.waitFor({ state: 'visible', timeout: 25000 });
    }

    /**
     * Open ixigo Trains page and click the Seat Availability feature tile.
     */
    async openFromTrainsTile() {
        await this.openTrainsPage();
        await this.scrollToElement(this.seatAvailabilityTile);
        await this.seatAvailabilityTile.click();
        await this.page.waitForURL(/seat-availability/i, { timeout: 30000 });
    }

    /**
     * Enter a station code or name in Origin or Destination and pick the matching suggestion.
     * @param {import('@playwright/test').Locator} inputLocator
     * @param {string} stationText
     */
    async selectStation(inputLocator, stationText) {
        await inputLocator.waitFor({ state: 'visible', timeout: 15000 });
        await inputLocator.click();
        await inputLocator.fill('');
        await inputLocator.pressSequentially(String(stationText), { delay: 50 });
        await this.page.waitForTimeout(500);

        const match = this.stationSuggestionItems.filter({ hasText: new RegExp(stationText, 'i') }).first();
        if (await match.isVisible().catch(() => false)) {
            await match.click();
        }
    }

    /**
     * Search seat availability for an origin, destination, and optional quick date option.
     * @param {string} origin
     * @param {string} destination
     * @param {string} [quickOption]
     */
    async searchSeatAvailability(origin, destination, quickOption) {
        await this.selectStation(this.originInput, origin);
        await this.selectStation(this.destinationInput, destination);
        if (quickOption) {
            const optionBtn = this.page.locator(`button:has-text("${quickOption}")`).first();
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
        const classBtn = this.page.locator(`button:has-text("${classCode}"), [role="tab"]:has-text("${classCode}"), span:text-is("${classCode}")`).first();
        await this.scrollToElement(classBtn);
        await classBtn.click();
        await this.page.waitForTimeout(600);
    }

    /**
     * Click Check Availability with empty origin and destination fields.
     */
    async submitEmptyStations() {
        await this.originInput.fill('');
        await this.destinationInput.fill('');
        await this.checkAvailabilityButton.click();
    }
}

module.exports = { SeatAvailabilityPageActions };
