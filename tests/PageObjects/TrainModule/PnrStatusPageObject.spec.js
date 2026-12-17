const { TrainBasePageObject } = require('./TrainBasePageObject.spec.js');

/**
 * Page Object for ixigo PNR Status page.
 */
class PnrStatusPageObject extends TrainBasePageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);

        this.pnrStatusUrl = 'https://www.ixigo.com/trains/pnr-status';
        this.pnrInput = this.page.locator("input[placeholder*='PNR' i], input[name*='pnr' i], input[type='tel'], input[type='text']").first();
        this.checkPnrButton = this.page.locator("button:has-text('Check PNR Status'), button:has-text('Check Status'), button[type='submit']").first();
        this.validationError = this.page.getByText(/Please enter a valid PNR number|Please enter.*PNR/i).first();
        this.trainAndJourneyDetails = this.page.locator("[class*='train' i], [class*='journey' i], [data-testid*='pnr' i]").first();
        this.passengerStatusSection = this.page.locator("[class*='passenger' i], [class*='booking' i], table").or(this.page.getByText(/Passenger|Current Status|Booking Status|CNF|WL|RAC/i)).first();
        this.pnrNotFoundMessage = this.page.getByText(/not found|invalid pnr|flushed|no record|try again|unavailable|no longer available|technical issues/i).first();
    }
}

module.exports = { PnrStatusPageObject };
