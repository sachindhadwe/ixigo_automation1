const { TrainBasePageObject } = require('./TrainBasePageObject.spec.js');

/**
 * Page Object for ixigo Live Train Running Status page.
 */
class RunStatusPageObject extends TrainBasePageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);

        this.runningStatusUrl = 'https://www.ixigo.com/trains/train-running-status';
        this.trainInput = this.page.locator("input[placeholder*='Train' i], input[placeholder*='number' i], input[type='text']").first();
        this.trainSuggestionItems = this.page.locator("[role='option']:visible, [role='listitem']:visible, li:visible");
        this.checkLiveStatusButton = this.page.locator("button:has-text('Check Live Status'), button:has-text('Check Status'), button[type='submit']").first();
        this.delayBanner = this.page.locator("text=/delay|on time|right time|late|min/i").first();
        this.lastUpdatedText = this.page.locator("text=/updated|ago|just now|last updated/i").first();
        this.routeStationsList = this.page.locator("[class*='station' i], [class*='route' i] tr, [class*='timeline' i] li");
        this.refreshButton = this.page.locator("button:has-text('Refresh'), [aria-label*='Refresh' i], [class*='refresh' i]").first();
        this.startDatePills = this.page.locator("button:has-text('Today'), button:has-text('Yesterday'), [role='tab']");
    }
}

module.exports = { RunStatusPageObject };
