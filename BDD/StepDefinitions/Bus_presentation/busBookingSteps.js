const { Given, When, Then } = require('@cucumber/cucumber');
const { BusSearchPageActions } = require('../../../tests/PageActions/Bus_presentation/BusSearchPageActions.spec.js');
const { BusBookingPageActions } = require('../../../tests/PageActions/Bus_presentation/BusBookingPageActions.spec.js');
const { BusDataHelper } = require('../../../tests/PageActions/Bus_presentation/BusDataHelper.js');

const BUS_BOOKING_JSON = 'busBookingData.json';

function getPages(world) {
    if (!world.busSearchPage) {
        world.busSearchPage = new BusSearchPageActions(world.page, world.expect);
    }
    if (!world.busBookingPage) {
        world.busBookingPage = new BusBookingPageActions(world.page, world.expect);
    }
    if (!world.busBookingJson) {
        world.busBookingJson = BusDataHelper.loadBusJson(BUS_BOOKING_JSON);
    }
    return {
        searchPage: world.busSearchPage,
        bookingPage: world.busBookingPage,
        json: world.busBookingJson,
    };
}

Given('the user navigates to the bus results page for booking using Excel', async function (dataTable) {
    const { record, cellRef, sheetName } = await BusDataHelper.loadExcelRowFromTable(dataTable);
    this.busBookingRecord = record;
    this.dataRowIndex = `${sheetName}_${cellRef}_${record.testCaseId || 'row'}`;

    const { searchPage, json } = getPages(this);
    const sourceCity = record.sourceCity || json.route.sourceCity;
    const destinationCity = record.destinationCity || json.route.destinationCity;
    await searchPage.searchBusesAndWaitForResults(sourceCity, destinationCity, json.urls.searchResultsRegex);
});

When('the user opens the seat layout on the first bus', async function () {
    const { bookingPage } = getPages(this);
    await bookingPage.openFirstBusSeatLayout();
});

Then('the seat layout should be visible with available seats', async function () {
    const { bookingPage } = getPages(this);
    await this.expect(bookingPage.seatLayoutContainer).toBeVisible();
    const availableCount = await bookingPage.availableSeats.count();
    this.expect(availableCount).toBeGreaterThan(0);
});

When('the user opens the seat layout and selects an available seat', async function () {
    const { bookingPage } = getPages(this);
    await bookingPage.openFirstBusSeatLayout();
    await bookingPage.selectFirstAvailableSeat();
});

Then('the selected seat count should update in the drawer', async function () {
    const { bookingPage } = getPages(this);
    await this.expect(bookingPage.selectedSeatSummary).toBeVisible({ timeout: 8000 });
});

When('the user attempts to select a booked or unavailable seat', async function () {
    const { bookingPage } = getPages(this);
    await bookingPage.openFirstBusSeatLayout();
    await bookingPage.attemptBookedSeatClick();
});

Then('the booked seat should remain unselectable without showing Proceed', async function () {
    const { bookingPage } = getPages(this);
    const proceedVisible = await bookingPage.proceedButton.isVisible().catch(() => false);
    this.expect(proceedVisible).toBe(false);
});

Then('the selected seat fare and Proceed button should reflect in the booking summary', async function () {
    const { bookingPage } = getPages(this);
    await this.expect(bookingPage.selectedSeatSummary).toBeVisible({ timeout: 8000 });
    await this.expect(bookingPage.proceedButton).toBeVisible({ timeout: 8000 });
});

When('the user selects a boarding point', async function () {
    const { bookingPage } = getPages(this);
    this.selectedBoardingPoint = await bookingPage.selectFirstBoardingPoint();
});

Then('the boarding point should be selected', async function () {
    this.expect(this.selectedBoardingPoint.length).toBeGreaterThan(0);
});

When('the user selects a dropping point', async function () {
    const { bookingPage } = getPages(this);
    this.selectedDroppingPoint = await bookingPage.selectFirstDroppingPoint();
});

Then('the dropping point should be selected and Proceed enabled', async function () {
    const { bookingPage } = getPages(this);
    this.expect(this.selectedDroppingPoint.length).toBeGreaterThan(0);
    await this.expect(bookingPage.proceedButton).toBeEnabled({ timeout: 8000 });
});

When('the user proceeds to the passenger details page', async function () {
    const { bookingPage, json } = getPages(this);
    await bookingPage.proceedToPassengerDetails(json.urls.passengerInfoRegex);
});

When('the user enters passenger details using loaded Excel data and clicks Continue to Pay', async function () {
    const { bookingPage } = getPages(this);
    await bookingPage.fillPassengerDetailsAndContinue({
        mobile: this.busBookingRecord.mobile,
        email: this.busBookingRecord.email,
        name: this.busBookingRecord.name,
        age: this.busBookingRecord.age,
        gender: this.busBookingRecord.gender,
    });
});

Then('the booking flow should proceed past validation checks', async function () {
    const { bookingPage } = getPages(this);
    const invalidError = this.page.getByText(/Please enter valid|required/i).first();
    const hasError = await invalidError.isVisible().catch(() => false);
    this.expect(hasError && (await bookingPage.mobileInput.isVisible().catch(() => false))).toBe(false);
});

Then('the user should remain on the passenger details page per JSON expectations', async function () {
    const { json } = getPages(this);
    await this.expect(this.page).toHaveURL(new RegExp(json.urls.passengerInfoRegex, 'i'));
});

Then('Trip Details and Fare Details summary should be visible per JSON expectations', async function () {
    const { json } = getPages(this);
    await this.expect(this.page.getByText(json.summaryLabels.tripDetails, { exact: false }).first()).toBeVisible({ timeout: 10000 });
    await this.expect(this.page.getByText(json.summaryLabels.fareDetails, { exact: false }).first()).toBeVisible({ timeout: 10000 });
});

Given('the user loads booking test data from Excel', async function (dataTable) {
    const { record, cellRef, sheetName } = await BusDataHelper.loadExcelRowFromTable(dataTable);
    this.busBookingRecord = record;
    this.dataRowIndex = `${sheetName}_${cellRef}_${record.testCaseId || 'row'}`;
    getPages(this);
});

Given('the user opens the Ixigo bus home page from booking JSON', async function () {
    const { searchPage, json } = getPages(this);
    await searchPage.openBusSearchPage();
    await this.expect(this.page).toHaveURL(new RegExp(json.urls.busHomePath, 'i'));
});

When('the user accesses Track Ticket', async function () {
    const { searchPage } = getPages(this);
    await this.expect(searchPage.trackTicketLink).toBeVisible({ timeout: 10000 });
});

Then('the Track Ticket link should be active on the bus portal', async function () {
    const { searchPage } = getPages(this);
    await this.expect(searchPage.trackTicketLink).toBeEnabled();
});
