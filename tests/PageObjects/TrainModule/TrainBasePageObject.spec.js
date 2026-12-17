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

        this.pnrStatusTile = this.page.locator("a[href='/trains/pnr-status'], a[href*='/trains/pnr-status']").first();
        this.runningStatusTile = this.page.locator("a[href='/trains/train-running-status'], a[href*='/trains/train-running-status']").first();
        this.seatAvailabilityTile = this.page.locator("a[href='/trains/train-seat-availability'], a[href*='/trains/train-seat-availability']").first();
        this.trainByNameTile = this.page.locator("a[href='/trains/name-number'], a[href*='/trains/name-number']").first();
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
     * Click a Trains feature tile with Next.js hydration retry and wait for target URL.
     * @param {import('@playwright/test').Locator} tileLocator
     * @param {RegExp} urlPattern
     */
    async clickTileAndWaitForUrl(tileLocator, urlPattern) {
        await tileLocator.waitFor({ state: 'visible', timeout: 15000 });
        await this.scrollToElement(tileLocator);
        for (let attempt = 0; attempt < 3; attempt++) {
            try {
                await Promise.all([
                    this.page.waitForURL(urlPattern, { timeout: 12000 }),
                    tileLocator.click(),
                ]);
                return;
            } catch {
                if (urlPattern.test(this.page.url())) return;
                await this.page.waitForTimeout(800);
            }
        }
        await this.page.waitForURL(urlPattern, { timeout: 15000 });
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
