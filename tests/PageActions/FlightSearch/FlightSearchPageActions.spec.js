const { FlightSearchPageObject } = require("../../PageObjects/FlightSearch/FlightSearchPageObject.spec.js");
const { CommonUtils } = require("../../../utils/CommonUtils.js");

class FlightSearchPageActions extends FlightSearchPageObject {

    /**
     *
     * @param {import ('@playwright/test').Page} page
     * @param {import ('@playwright/test').Expect} expect
     *
     */
    constructor(page, expect) {
        super(page, expect);
    }

    async waitForFlightSearchPageLoad() {
        await this.registerPopupHandler(this.popupIframe, this.popupCloseButton);
        await this.oneWayTab.waitFor({ state: 'visible', timeout: 45000 });
        await this.searchButton.waitFor({ state: 'visible', timeout: 30000 });
        await this.dismissPopupIfPresent(this.popupIframe, this.popupCloseButton);
    }

    async selectTripType(tripType) {
        await this.dismissPopupIfPresent(this.popupIframe, this.popupCloseButton);
        const tab = tripType === 'Round Trip' ? this.roundTripTab : this.oneWayTab;
        await this.scrollToElement(tab);
        await tab.click({ timeout: 15000, noWaitAfter: true });
    }

    async openCityInput(displayLocator, inputLocator, fieldLabel) {
        if (await inputLocator.isVisible().catch(() => false)) {
            return;
        }
        await this.dismissPopupIfPresent(this.popupIframe, this.popupCloseButton);

        const trigger = displayLocator.locator('xpath=self::*[not(span)] | ./span').first();

        // Wait briefly in case the page auto-switches this field (e.g. To auto-opens after selecting From)
        const deadline = Date.now() + 3000;
        while (Date.now() < deadline) {
            if (await inputLocator.isVisible().catch(() => false)) {
                return;
            }
            if (await trigger.isVisible().catch(() => false)) {
                break;
            }
            await this.page.waitForTimeout(150);
        }

        if (await inputLocator.isVisible().catch(() => false)) {
            return;
        }

        for (let clickAttempt = 0; clickAttempt < 2; clickAttempt++) {
            try {
                await trigger.scrollIntoViewIfNeeded({ timeout: 15000 });
                if (await inputLocator.isVisible().catch(() => false)) {
                    return;
                }
                await trigger.click({ timeout: 15000, noWaitAfter: true });
            } catch (err) {
                if (await inputLocator.isVisible().catch(() => false)) {
                    return;
                }
                if (clickAttempt === 1) throw err;
            }

            if (await inputLocator.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false)) {
                return;
            }
            await this.dismissPopupIfPresent(this.popupIframe, this.popupCloseButton);
        }

        await inputLocator.waitFor({ state: 'visible', timeout: 10000 });
    }

    async enterCity(displayLocator, inputLocator, fieldLabel, cityName, airportCode) {
        const suggestion = this.page
            .locator("[role='listitem']:visible")
            .filter({ has: this.page.locator(`span:text-is("${airportCode}")`) })
            .first();

        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                await this.openCityInput(displayLocator, inputLocator, fieldLabel);

                await inputLocator.click({ timeout: 15000, noWaitAfter: true });
                await inputLocator.fill('');
                await inputLocator.pressSequentially(cityName, { delay: 50 });
                await this.popularAirportsHeading.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => { });
                await this.page.waitForTimeout(250);

                if (await suggestion.waitFor({ state: 'visible', timeout: 6000 }).then(() => true).catch(() => false)) {
                    await suggestion.click({ timeout: 15000, noWaitAfter: true });
                    return;
                }
            } catch {
                await this.dismissPopupIfPresent(this.popupIframe, this.popupCloseButton);
            }
        }

        await this.openCityInput(displayLocator, inputLocator, fieldLabel);
        await inputLocator.click({ timeout: 15000, noWaitAfter: true });
        await inputLocator.fill('');
        await inputLocator.pressSequentially(cityName, { delay: 50 });
        await suggestion.waitFor({ state: 'visible', timeout: 10000 });
        await suggestion.click({ timeout: 15000, noWaitAfter: true });
    }

    async enterOriginCity(cityName, airportCode) {
        await this.enterCity(this.originDisplay, this.originInput, 'From', cityName, airportCode);
    }

    async clearOriginCity() {
        await this.dismissPopupIfPresent(this.popupIframe, this.popupCloseButton);
        // Allow geo-IP auto-fill a brief window to settle so it doesn't repopulate From after clearing
        await this.originDisplay.waitFor({ state: 'visible', timeout: 2500 }).catch(() => {});

        const originHasCity = await this.originDisplay.isVisible().catch(() => false);
        const destHasCity = await this.destinationDisplay.isVisible().catch(() => false);
        if (originHasCity && !destHasCity) {
            await this.clickSwapCitiesButton();
            await this.page.waitForTimeout(300);
            return;
        }

        await this.openCityInput(this.originDisplay, this.originInput, 'From');
        await this.originInput.click();
        await this.originInput.fill('');
        await this.page.keyboard.press('Escape').catch(() => {});
    }

    async typeInvalidOriginAndCountMatches(invalidCityText, expectedMissingCode) {
        await this.openCityInput(this.originDisplay, this.originInput, 'From');
        await this.originInput.click();
        await this.originInput.fill('');
        await this.originInput.pressSequentially(invalidCityText, { delay: 50 });
        await this.page.waitForTimeout(500);

        const matchingSuggestion = this.page
            .locator("[role='listitem']:visible")
            .filter({ has: this.page.locator(`span:text-is("${expectedMissingCode}")`) });
        return matchingSuggestion.count();
    }

    async enterDestinationCity(cityName, airportCode) {
        await this.enterCity(this.destinationDisplay, this.destinationInput, 'To', cityName, airportCode);
    }

    async clickSwapCitiesButton() {
        await this.scrollToElement(this.swapCitiesButton);
        await this.swapCitiesButton.click({ timeout: 15000, noWaitAfter: true });
    }

    async openCalendar(triggerLocator) {
        if (await this.calendarContainer.isVisible().catch(() => false)) {
            return;
        }
        await this.dismissPopupIfPresent(this.popupIframe, this.popupCloseButton);
        await this.scrollToElement(triggerLocator);
        await triggerLocator.click({ timeout: 15000, noWaitAfter: true });
        if (!(await this.calendarContainer.waitFor({ state: 'visible', timeout: 3000 }).then(() => true).catch(() => false))) {
            await triggerLocator.click({ timeout: 15000, noWaitAfter: true });
            await this.calendarContainer.waitFor({ state: 'visible', timeout: 10000 });
        }
    }

    async selectDate(triggerLocator, dateStr) {
        await this.openCalendar(triggerLocator);
        await this.calendarContainer
            .locator('button.react-calendar__tile:not(.react-calendar__month-view__days__day--neighboringMonth)')
            .first()
            .waitFor({ state: 'visible', timeout: 5000 })
            .catch(() => {});

        const ariaLabel = CommonUtils.formatCalendarAriaLabel(dateStr);
        const dateTile = this.page
            .locator(
                `.react-calendar button.react-calendar__tile:not(.react-calendar__month-view__days__day--neighboringMonth):has(abbr[aria-label="${ariaLabel}"])`
            )
            .first();

        for (let step = 0; step < 12; step++) {
            if (await dateTile.isVisible().catch(() => false)) break;
            if (!(await this.calendarNextMonthButton.isEnabled().catch(() => false))) break;
            await this.calendarNextMonthButton.click({ timeout: 15000, noWaitAfter: true });
            await this.page.waitForTimeout(200);
        }

        await dateTile.waitFor({ state: 'visible', timeout: 10000 });
        await dateTile.click({ timeout: 15000, noWaitAfter: true });
    }

    async selectDepartureDate(dateStr) {
        await this.selectDate(this.departureDateDisplay, dateStr);
    }

    async verifyPastDatesCannotBeSelected() {
        const beforeDepartureText = (await this.departureDateDisplay.innerText()).trim();
        await this.openCalendar(this.departureDateDisplay);

        await this.expect(this.calendarPrevMonthButton).toBeDisabled();
        const disabledCount = await this.disabledCalendarDates.count();
        this.expect(disabledCount).toBeGreaterThan(0);

        const pastDateTile = this.disabledCalendarDates.first();
        await this.expect(pastDateTile).toBeDisabled();
        await pastDateTile.click({ force: true });

        await this.expect(this.departureDateDisplay).toHaveText(beforeDepartureText);
    }

    async selectReturnDate(dateStr) {
        const trigger = (await this.returnDateTrigger.isVisible().catch(() => false))
            ? this.returnDateTrigger
            : this.returnDateDisplay;
        await this.selectDate(trigger, dateStr);
    }

    async selectPassengerCount(groupName, count) {
        await this.page
            .locator(`div.flex.flex-col:has(> div > p:text-is("${groupName}"))`)
            .first()
            .locator(`button[data-testid="${count}"]`)
            .click({ timeout: 15000, noWaitAfter: true });
    }

    async openTravellersAndClass() {
        if (await this.paxDoneButton.isVisible().catch(() => false)) {
            return;
        }
        await this.dismissPopupIfPresent(this.popupIframe, this.popupCloseButton);
        await this.scrollToElement(this.travellersDisplay);
        await this.travellersDisplay.click({ timeout: 15000, noWaitAfter: true });
        const opened = await this.paxDoneButton
            .waitFor({ state: 'visible', timeout: 4000 })
            .then(() => true)
            .catch(() => false);
        if (!opened) {
            await this.travellersDisplay.click({ timeout: 15000, noWaitAfter: true });
            await this.paxDoneButton.waitFor({ state: 'visible', timeout: 10000 });
        }
    }

    async getAdultsOptions() {
        await this.openTravellersAndClass();
        const rawOptions = await this.adultsOptionButtons.allInnerTexts();
        return rawOptions.map(text => text.trim()).filter(Boolean);
    }

    async selectPassengersAndClass(adults = 1, children = 0, infants = 0, cabinClass = 'Economy') {
        await this.openTravellersAndClass();

        await this.selectPassengerCount('Adults', adults);
        if (children > 0) await this.selectPassengerCount('Children', children);
        if (infants > 0) await this.selectPassengerCount('Infants', infants);

        await this.page
            .locator('div.flex.gap-10 > div')
            .filter({ hasText: new RegExp(`^${cabinClass}$`) })
            .first()
            .click({ timeout: 15000, noWaitAfter: true });
        await this.paxDoneButton.click({ timeout: 15000, noWaitAfter: true });
    }

    async clickSearchButton() {
        await this.scrollToElement(this.searchButton);
        await this.searchButton.click({ timeout: 15000, noWaitAfter: true });
    }

    async verifyFlightResults(expectedParams) {
        await this.page.waitForURL(/\/search\/result\/flight/i, {
            waitUntil: 'domcontentloaded',
            timeout: 30000,
        });

        const resultUrl = new URL(this.page.url());
        for (const [key, value] of Object.entries(expectedParams)) {
            this.expect(resultUrl.searchParams.get(key)).toBe(value);
        }

        await this.expect(this.page).toHaveTitle(/Flight Results/i, { timeout: 20000 });
        await this.expect(this.resultBookButton).toBeVisible({ timeout: 45000 });
        await this.expect(this.resultPricing).toContainText(/₹\s*[\d,]+/);
        await this.expect(this.resultTiming).toBeVisible();
    }

    async waitForSomeTime(seconds) {
        await this.page.waitForTimeout(seconds * 1000);
    }
}

module.exports = { FlightSearchPageActions };
