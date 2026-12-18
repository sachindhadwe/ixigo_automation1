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

        this.trainByNameUrl = 'https://www.ixigo.com/trains/name-number';
        this.trainSearchInput = this.page.locator("input[placeholder*='name or number' i], input[placeholder*='Train' i], input[data-testid='autocompleter-input']").first();
        this.suggestionItems = this.page.locator("[class*='seoAutocomplete' i] .pt-10 > div:visible, [class*='seoAutocomplete' i] .pt-10:visible, div.py-10.px-20:visible, [role='option']:visible, div.group[role='listitem']:visible").filter({ hasText: /\b\d{4,5}\b/ });
        this.routeScheduleSection = this.page.locator("[class*='schedule' i], [class*='route' i], table").or(this.page.getByText(/Train Route|Train Schedule|Stops/i)).first();
        this.stationTimings = this.page.getByText(/\b\d{1,2}:\d{2}\b/).first();
        this.runningDaysSection = this.page.getByText(/Runs on\s*:?\s*SMTWTFS|SMTWTFS|Running Days/i).first();
    }
}

module.exports = { TrainByNamePageObject };
