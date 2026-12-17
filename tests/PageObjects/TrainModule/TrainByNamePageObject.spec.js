const { TrainBasePageObject } = require('./TrainBasePageObject.spec.js');

/**
 * Page Object for ixigo Train Search by Name or Number page.
 */
class TrainByNamePageObject extends TrainBasePageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);

        this.trainByNameUrl = 'https://www.ixigo.com/trains/search-by-name-number';
        this.trainSearchInput = this.page.locator("input[placeholder*='Train' i], input[placeholder*='Name' i], input[type='text']").first();
        this.suggestionItems = this.page.locator("[role='option']:visible, [role='listitem']:visible, li:visible");
        this.routeScheduleSection = this.page.locator("[class*='schedule' i], [class*='route' i], table").first();
        this.stationTimings = this.page.locator("text=/\\d{2}:\\d{2}/").first();
        this.runningDaysSection = this.page.locator("text=/Runs on|Running Days|M\\s*T\\s*W\\s*T\\s*F\\s*S\\s*S|Mon|Tue|Wed|Thu|Fri|Sat|Sun/i").first();
    }
}

module.exports = { TrainByNamePageObject };
