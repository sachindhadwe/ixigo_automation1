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

        this.originInput = this.page.locator("input[placeholder*='Origin' i], input[placeholder*='From' i]").first();
        this.destinationInput = this.page.locator("input[placeholder*='Destination' i], input[placeholder*='To' i]").first();
        this.originSuggestions = this.page.locator("[data-testid='search-form-origin'] div.group[role='listitem']:visible, div.group[role='listitem']:visible, [role='option']:visible");
        this.destinationSuggestions = this.page.locator("[data-testid='search-form-destination'] div.group[role='listitem']:visible, div.group[role='listitem']:visible, [role='option']:visible");
        this.stationSuggestions = this.page.locator("div.group[role='listitem']:visible, [role='option']:visible");
        this.departureDateField = this.page.locator("[data-testid='calendar'] > span, [data-testid='calendar'] p, [data-testid*='departure' i]").first();
        this.tomorrowButton = this.page.locator("[data-testid='tomorrow'], button:has-text('Tomorrow'), [role='button']:has-text('Tomorrow')").first();
        this.dayAfterButton = this.page.locator("[data-testid='day-after-tomorrow'], button:has-text('Day After'), [role='button']:has-text('Day After')").first();
        this.calendarContainer = this.page.locator(".react-calendar").first();
        this.calendarNextMonthButton = this.page.locator(".react-calendar__navigation__next-button, button[aria-label*='Next' i]").first();
        this.disabledCalendarDates = this.page.locator(".react-calendar__tile[disabled], .react-calendar button[disabled]");
        this.bookingLimitMessage = this.page.getByText(/Booking open for travel|advance booking|booking limit/i).first();
        this.searchButton = this.page.locator("[data-testid='book-train-tickets'], button:has-text('Search')").first();
    }
}

module.exports = { TrainDatePageObject };
