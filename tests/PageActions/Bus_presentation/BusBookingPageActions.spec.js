const { BusResultsPageObject } = require('../../PageObjects/Bus_presentation/BusResultsPageObject.spec.js');

/**
 * Page Actions for Bus Seat Selection, Boarding/Dropping Points,
 * Passenger Details, and Ticket Access.
 */
class BusBookingPageActions extends BusResultsPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    /**
     * Open seat layout on the first available bus card.
     */
    async openFirstBusSeatLayout() {
        await this.selectSeatsButtons.first().waitFor({ state: 'visible', timeout: 20000 });
        await this.scrollToElement(this.selectSeatsButtons.first());
        await this.selectSeatsButtons.first().click();
        await this.seatLayoutContainer.waitFor({ state: 'visible', timeout: 15000 });
    }

    /**
     * Select the first available seat in the seat layout.
     */
    async selectFirstAvailableSeat() {
        const count = await this.availableSeats.count();
        if (count === 0) {
            throw new Error('No available seats found in the opened seat layout.');
        }
        await this.availableSeats.first().click();
        await this.page.waitForTimeout(400);
    }

    /**
     * Attempt to click a booked/unavailable seat (returns whether any existed).
     *
     * @returns {Promise<boolean>}
     */
    async attemptBookedSeatClick() {
        const count = await this.bookedSeats.count();
        if (count > 0) {
            await this.bookedSeats.first().click({ force: true }).catch(() => {});
            await this.page.waitForTimeout(300);
            return true;
        }
        return false;
    }

    /**
     * Select the first boarding point option.
     *
     * @returns {Promise<string>}
     */
    async selectFirstBoardingPoint() {
        await this.boardingPointsList.first().waitFor({ state: 'visible', timeout: 10000 });
        const target = this.boardingPointsList.first();
        const label = (await target.innerText().catch(() => 'Boarding Point')).trim();
        await target.click();
        await this.page.waitForTimeout(300);
        return label;
    }

    /**
     * Select the first dropping point option.
     *
     * @returns {Promise<string>}
     */
    async selectFirstDroppingPoint() {
        await this.droppingPointsList.first().waitFor({ state: 'visible', timeout: 10000 });
        const target = this.droppingPointsList.first();
        const label = (await target.innerText().catch(() => 'Dropping Point')).trim();
        await target.click();
        await this.page.waitForTimeout(300);
        return label;
    }

    /**
     * Complete seat + boarding + dropping selection and click Proceed to reach passenger details.
     *
     * @param {string} [passengerInfoUrlRegex]
     */
    async proceedToPassengerDetails(passengerInfoUrlRegex = '\\/buses\\/passengerinfo') {
        await this.openFirstBusSeatLayout();
        await this.selectFirstAvailableSeat();
        if (await this.boardingPointsList.first().isVisible().catch(() => false)) {
            await this.selectFirstBoardingPoint();
        }
        if (await this.droppingPointsList.first().isVisible().catch(() => false)) {
            await this.selectFirstDroppingPoint();
        }
        await this.proceedButton.waitFor({ state: 'visible', timeout: 10000 });
        await this.proceedButton.click();
        await this.page.waitForURL(new RegExp(passengerInfoUrlRegex, 'i'), { timeout: 20000 });
    }

    /**
     * Fill passenger details from Excel/JSON record and click Continue to Pay.
     *
     * @param {{ mobile?: string, email?: string, name?: string, age?: string, gender?: string }} data
     */
    async fillPassengerDetailsAndContinue(data) {
        if (await this.mobileInput.isVisible().catch(() => false)) {
            await this.mobileInput.fill(data.mobile || '');
        }
        if (await this.emailInput.isVisible().catch(() => false)) {
            await this.emailInput.fill(data.email || '');
        }
        if (await this.passengerNameInput.isVisible().catch(() => false)) {
            await this.passengerNameInput.fill(data.name || '');
        }
        if (await this.passengerAgeInput.isVisible().catch(() => false)) {
            await this.passengerAgeInput.fill(data.age || '');
        }
        if (data.gender) {
            const genderOption = this.page
                .locator('button, label, input[type="radio"]')
                .filter({ hasText: new RegExp(`^\\s*${data.gender}\\s*$`, 'i') })
                .first();
            if (await genderOption.isVisible().catch(() => false)) {
                await genderOption.click();
            }
        }
        await this.scrollToElement(this.continueToPayButton);
        await this.continueToPayButton.click();
        await this.page.waitForTimeout(800);
    }
}

module.exports = { BusBookingPageActions };
