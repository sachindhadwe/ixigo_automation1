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

        this.seatAvailabilityUrl = 'https://www.ixigo.com/trains/seat-availability';
        this.originInput = this.page.locator("input[placeholder*='Origin' i], input[placeholder*='From' i], input[placeholder*='Enter origin' i]").first();
        this.destinationInput = this.page.locator("input[placeholder*='Destination' i], input[placeholder*='To' i], input[placeholder*='Enter destination' i]").first();
        this.stationSuggestionItems = this.page.locator("[role='option']:visible, [role='listitem']:visible, li:visible");
        this.checkAvailabilityButton = this.page.locator("button:has-text('Check Availability'), button:has-text('Search'), button[type='submit']").first();
        this.fareElements = this.page.locator("text=/₹\\s*\\d+/");
        this.availabilityStatus = this.page.locator("text=/AVAILABLE|AVL|WL|RAC|REGRET|NOT AVAILABLE|CNF/i").first();
        this.validationError = this.page.locator("[class*='error' i], [role='alert'], text=/Please enter|cannot be the same/i").first();
    }
}

module.exports = { SeatAvailabilityPageObject };
