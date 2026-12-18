const { TrainBasePageObject } = require('./TrainBasePageObject.spec.js');

/**
 * Page Object for ixigo Train Seat Availability page.
 */
class SeatAvailabilityPageObject extends TrainBasePageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);

        this.seatAvailabilityUrl = 'https://www.ixigo.com/trains/train-seat-availability';
        this.originInput = this.page.locator("input[placeholder*='Origin' i], input[placeholder*='From' i], input[placeholder*='Enter origin' i]").first();
        this.destinationInput = this.page.locator("input[placeholder*='Destination' i], input[placeholder*='To' i], input[placeholder*='Enter destination' i]").first();
        this.originSuggestionItems = this.page.locator("[data-testid='search-form-origin'] div.group[role='listitem']:visible, div.group[role='listitem']:visible, [role='option']:visible");
        this.destinationSuggestionItems = this.page.locator("[data-testid='search-form-destination'] div.group[role='listitem']:visible, div.group[role='listitem']:visible, [role='option']:visible");
        this.stationSuggestionItems = this.page.locator("div.group[role='listitem']:visible, [role='option']:visible");
        this.checkAvailabilityButton = this.page.locator("[data-testid='book-train-tickets'], button:has-text('Check Availability'), button:has-text('Search'), button[type='submit']").first();
        this.fareElements = this.page.getByText(/₹\s*\d+/);
        this.availabilityStatus = this.page.getByText(/\b(AVAILABLE|AVL|WL|RAC|REGRET|NOT AVAILABLE|CNF|Filling Fast|Few Seats)\b/i).first();
        this.validationError = this.page.getByText(/Please enter origin station|Source and destination cannot be the same|cannot be the same/i).first();
    }
}

module.exports = { SeatAvailabilityPageObject };
