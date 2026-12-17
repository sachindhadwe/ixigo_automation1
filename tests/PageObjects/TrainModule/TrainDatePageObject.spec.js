const { TrainBasePageObject } = require('./TrainBasePageObject.spec.js');

/**
 * Page Object for ixigo Trains Departure Date Selection and Search.
 */
class TrainDatePageObject extends TrainBasePageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);

        this.originInput = this.page.locator("input[placeholder*='From' i], input[placeholder*='Origin' i]").first();
        this.destinationInput = this.page.locator("input[placeholder*='To' i], input[placeholder*='Destination' i]").first();
        this.stationSuggestions = this.page.locator("[role='option']:visible, [role='listitem']:visible, li:visible");
        this.departureDateField = this.page.locator("[data-testid*='departure' i], [class*='date' i], button:has-text('Departure'), input[placeholder*='Date' i]").first();
        this.tomorrowButton = this.page.locator("button:has-text('Tomorrow'), [role='button']:has-text('Tomorrow')").first();
        this.dayAfterButton = this.page.locator("button:has-text('Day After'), [role='button']:has-text('Day After')").first();
        this.calendarContainer = this.page.locator(".react-calendar, [role='dialog']:has([class*='calendar' i]), [class*='calendar' i]").first();
        this.calendarNextMonthButton = this.page.locator("button[class*='next' i], button[aria-label*='Next' i]").first();
        this.disabledCalendarDates = this.page.locator(".react-calendar button[disabled], [class*='calendar' i] button[disabled]");
        this.bookingLimitMessage = this.page.locator("text=/advance|booking|limit|days/i").first();
        this.searchButton = this.page.locator("button:has-text('Search')").first();
    }
}

module.exports = { TrainDatePageObject };
