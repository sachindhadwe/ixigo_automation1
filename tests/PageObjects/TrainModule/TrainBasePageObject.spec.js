const { BaseClass } = require('../../BaseLibrary/BaseClass.spec.js');

/**
 * Shared base Page Object for all ixigo TrainModule pages.
 */
class TrainBasePageObject extends BaseClass {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);

        this.trainsUrl = 'https://www.ixigo.com/trains';
        this.popupIframe = this.page.locator("xpath=//iframe[@id='wiz-iframe-intent']");
        this.popupCloseButton = this.page.frameLocator('#wiz-iframe-intent').locator("xpath=//button[@id='closeButton']");
        this.genericModalCloseButton = this.page.locator("button[aria-label='Close'], button:has-text('×')").first();

        this.pnrStatusTile = this.page.locator("a[href*='pnr-status'], [role='link']:has-text('PNR Status'), div:has-text('PNR Status')").first();
        this.runningStatusTile = this.page.locator("a[href*='running-status'], [role='link']:has-text('Running Status'), div:has-text('Running Status')").first();
        this.seatAvailabilityTile = this.page.locator("a[href*='seat-availability'], [role='link']:has-text('Seat Availability'), div:has-text('Seat Availability')").first();
        this.trainByNameTile = this.page.locator("a[href*='train-by-name'], a[href*='search-by-name'], [role='link']:has-text('Train by Name'), div:has-text('Train by Name')").first();
    }

    /**
     * Register popup handler for ixigo intent iframe popups.
     */
    async registerPopupHandler() {
        await this.page.addLocatorHandler(this.popupIframe, async () => {
            if (await this.popupCloseButton.isVisible().catch(() => false)) {
                await this.popupCloseButton.click().catch(() => {});
            }
        });
    }

    /**
     * Open the ixigo Trains home page and wait for DOM ready.
     */
    async openTrainsPage() {
        await this.registerPopupHandler();
        await this.launchBrowserAndGotoURL(this.trainsUrl);
        await this.page.waitForLoadState('domcontentloaded');
    }
}

module.exports = { TrainBasePageObject };
