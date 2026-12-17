const { TrainDatePageObject } = require('../../PageObjects/TrainModule/TrainDatePageObject.spec.js');

/**
 * Page Actions for ixigo Trains Departure Date Selection.
 */
class TrainDatePageActions extends TrainDatePageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    /**
     * Compute formatted calendar aria-label and text for today + offsetDays.
     * @param {number} offsetDays
     * @returns {{ date: Date, ariaLabel: string, dayText: string }}
     */
    static getTargetDateInfo(offsetDays) {
        const target = new Date();
        target.setDate(target.getDate() + Number(offsetDays));
        const ariaLabel = target.toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        });
        return {
            date: target,
            ariaLabel,
            dayText: String(target.getDate()),
        };
    }

    /**
     * Click a quick date button (e.g. Tomorrow, Day After).
     * @param {string} optionLabel
     */
    async clickQuickDateButton(optionLabel) {
        const btn = optionLabel.toLowerCase().includes('tomorrow')
            ? this.tomorrowButton
            : this.dayAfterButton;
        await this.scrollToElement(btn);
        await btn.click();
        await this.page.waitForTimeout(300);
    }

    /**
     * Open the departure calendar if it is not already visible.
     */
    async openCalendar() {
        if (!(await this.calendarContainer.isVisible().catch(() => false))) {
            await this.scrollToElement(this.departureDateField);
            await this.departureDateField.click();
            await this.calendarContainer.waitFor({ state: 'visible', timeout: 10000 });
        }
    }

    /**
     * Pick a date offset (in days from today) from the calendar widget.
     * @param {number} offsetDays
     */
    async pickDateByOffsetDays(offsetDays) {
        const { ariaLabel } = TrainDatePageActions.getTargetDateInfo(offsetDays);
        await this.openCalendar();

        const dayTile = this.page.locator(`abbr[aria-label="${ariaLabel}"]`).locator('xpath=..');
        for (let i = 0; i < 6; i++) {
            if (await dayTile.isVisible().catch(() => false)) {
                await dayTile.click();
                return;
            }
            if (await this.calendarNextMonthButton.isVisible().catch(() => false)) {
                await this.calendarNextMonthButton.click();
                await this.page.waitForTimeout(200);
            }
        }
        await dayTile.click();
    }

    /**
     * Navigate to the last available booking month in the calendar.
     */
    async navigateToLastBookingMonth() {
        await this.openCalendar();
        for (let i = 0; i < 12; i++) {
            const isDisabled = await this.calendarNextMonthButton.isDisabled().catch(() => true);
            if (isDisabled) break;
            await this.calendarNextMonthButton.click();
            await this.page.waitForTimeout(200);
        }
    }

    /**
     * Search trains for an origin, destination, and quick date option.
     * @param {string} origin
     * @param {string} destination
     * @param {string} quickOption
     */
    async searchTrains(origin, destination, quickOption) {
        await this.originInput.click();
        await this.originInput.fill(String(origin));
        await this.page.waitForTimeout(400);
        const originMatch = this.stationSuggestions.filter({ hasText: new RegExp(origin, 'i') }).first();
        if (await originMatch.isVisible().catch(() => false)) {
            await originMatch.click();
        }

        await this.destinationInput.click();
        await this.destinationInput.fill(String(destination));
        await this.page.waitForTimeout(400);
        const destMatch = this.stationSuggestions.filter({ hasText: new RegExp(destination, 'i') }).first();
        if (await destMatch.isVisible().catch(() => false)) {
            await destMatch.click();
        }

        if (quickOption) {
            await this.clickQuickDateButton(quickOption);
        }
        await this.searchButton.click();
        await this.page.waitForLoadState('domcontentloaded');
    }

    /**
     * Read displayed departure date text from the departure date control.
     * @returns {Promise<string>}
     */
    async getDisplayedDepartureDateText() {
        return (await this.departureDateField.innerText()).trim();
    }
}

module.exports = { TrainDatePageActions };
