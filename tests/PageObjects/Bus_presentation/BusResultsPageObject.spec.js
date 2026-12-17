const { BaseClass } = require('../../BaseLibrary/BaseClass.spec.js');

/**
 * Page Object covering the Ixigo Bus Results, Filters, Discovery, Seat Layout,
 * and Passenger Details pages.
 */
class BusResultsPageObject extends BaseClass {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);

        // Bus cards & card elements
        this.busCards = this.page.locator("[data-testid*='bus-card' i], [class*='bus-card' i], [class*='BusCard' i], div:has(button:has-text('Select Seats')):has-text('₹')");
        this.firstBusCard = this.busCards.first();
        this.clearAllButton = this.page.getByRole('button', { name: /Clear All/i }).or(this.page.getByText(/^Clear All$/i)).first();

        // Fare sliders
        this.minFareSlider = this.page.locator("input[type='range'], [role='slider']").first();
        this.maxFareSlider = this.page.locator("input[type='range'], [role='slider']").last();

        // Discovery tabs & sidebar sections
        this.popularTabHeaders = this.page.locator("[role='tab'], button, div");
        this.operatorPills = this.page.locator("[class*='operator' i] button, [class*='pill' i], [class*='chip' i]");
        this.sidebarSections = this.page.locator("aside, [class*='filter' i], [class*='sidebar' i]").first();

        // Seat layout & boarding/dropping drawer
        this.selectSeatsButtons = this.page.getByRole('button', { name: /Select Seats/i });
        this.seatLayoutContainer = this.page.locator("[class*='seat-layout' i], [class*='seatLayout' i], [data-testid*='seat-layout' i], div:has([class*='seat' i]):visible").first();
        this.availableSeats = this.page.locator("[class*='seat' i]:not([class*='booked' i]):not([class*='unavailable' i]):not([disabled]):visible");
        this.bookedSeats = this.page.locator("[class*='seat' i][class*='booked' i]:visible, [class*='seat' i][class*='unavailable' i]:visible, button[class*='seat' i][disabled]:visible");
        this.selectedSeatSummary = this.page.locator("[class*='selected-seat' i], [class*='seat-summary' i], [class*='booking-summary' i], text=/Selected Seat/i").first();
        this.proceedButton = this.page.getByRole('button', { name: /Proceed/i }).first();

        this.boardingPointsList = this.page.locator("[class*='boarding' i] input[type='radio'], [class*='boarding' i] li, [class*='boarding' i] label");
        this.droppingPointsList = this.page.locator("[class*='dropping' i] input[type='radio'], [class*='dropping' i] li, [class*='dropping' i] label");

        // Passenger details page
        this.mobileInput = this.page.locator("input[name*='mobile' i], input[placeholder*='Mobile' i], input[type='tel']").first();
        this.emailInput = this.page.locator("input[name*='email' i], input[placeholder*='Email' i], input[type='email']").first();
        this.passengerNameInput = this.page.locator("input[name*='name' i], input[placeholder*='Name' i]").first();
        this.passengerAgeInput = this.page.locator("input[name*='age' i], input[placeholder*='Age' i]").first();
        this.continueToPayButton = this.page.getByRole('button', { name: /Continue to Pay/i }).first();
    }
}

module.exports = { BusResultsPageObject };
