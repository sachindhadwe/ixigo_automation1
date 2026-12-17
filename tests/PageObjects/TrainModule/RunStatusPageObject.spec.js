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
        this.trainInput = this.page.locator("input[placeholder*='Train' i], input[placeholder*='number' i], input[data-testid='autocompleter-input']").first();
        this.trainSuggestionItems = this.page.locator("[class*='seoAutocomplete' i] .pt-10 > div:visible, [class*='seoAutocomplete' i] .pt-10:visible, [role='option']:visible, div.group[role='listitem']:visible");
        this.checkLiveStatusButton = this.page.locator("button:has-text('Check Live Status'), button:has-text('Check Status'), button[type='submit']").first();
        this.delayBanner = this.page.getByText(/delay|on time|right time|late|yet to start|departed|arrived|\bmin\b/i).first();
        this.lastUpdatedText = this.page.getByText(/updated|ago|just now|last updated/i).first();
        this.routeStationsList = this.page.locator("table tr, [class*='station' i], [class*='route' i] tr, [class*='timeline' i] li");
        this.refreshButton = this.page.locator("button:has-text('Refresh'), [aria-label*='Refresh' i], [class*='refresh' i]").or(this.page.getByText(/^Refresh/i)).first();
        this.startDatePills = this.page.locator("button:has-text('Today'), button:has-text('Yesterday'), [role='tab']").or(this.page.getByText(/\b(Today|Yesterday|Tomorrow)\b/i));
    }
}

module.exports = { RunStatusPageObject };
