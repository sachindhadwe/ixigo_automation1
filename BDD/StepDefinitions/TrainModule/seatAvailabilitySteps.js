const { Given, When, Then } = require('@cucumber/cucumber');
const { JsonReader } = require('../../../utils/JsonReader.js');
const { ExcelReader } = require('../../../utils/ExcelReader.js');

const SEAT_JSON = 'BDD/TestData/TrainModule/seatAvailTestData.json';
const SEAT_EXCEL = 'BDD/TestData/TrainModule/seatAvailTestData.xlsx';

function getSeatData() {
    return JsonReader.readJson(SEAT_JSON);
}

Given('I am on the ixigo Seat Availability page', async function () {
    await this.seatAvailabilityPage.openSeatAvailabilityPage();
});

When('I open the ixigo Trains page and click the Seat Availability feature tile', async function () {
    await this.seatAvailabilityPage.openFromTrainsTile();
});

Then('the Seat Availability search page should open', async function () {
    await this.expect(this.page).toHaveURL(/seat-availability/i);
    await this.expect(this.seatAvailabilityPage.originInput).toBeVisible();
});

When('I search seat availability using route from JSON', async function () {
    const { route } = getSeatData();
    await this.seatAvailabilityPage.searchSeatAvailability(route.origin, route.destination, route.quickOption);
});

When('I select the {string} travel class from JSON', async function (classKey) {
    const classCode = getSeatData().classes[classKey];
    await this.seatAvailabilityPage.selectTravelClass(classCode);
});

Then('seat availability details should load for {string} class', async function (classKey) {
    const classCode = getSeatData().classes[classKey];
    await this.expect(this.page.locator(`text=${classCode}`).first()).toBeVisible({ timeout: 20000 });
});

When('I search seat availability using row {int} from Excel sheet {string}', async function (rowNum, sheetName) {
    const rows = await ExcelReader.readSheet(SEAT_EXCEL, sheetName);
    const row = rows[rowNum - 1];
    this.expect(row).toBeDefined();
    await this.seatAvailabilityPage.searchSeatAvailability(row.origin, row.destination, row.quickOption);
});

Then('fare should be displayed with the seat availability', async function () {
    await this.expect(this.seatAvailabilityPage.fareElements.first()).toBeVisible({ timeout: 20000 });
});

Then('availability should be displayed in a valid status format', async function () {
    await this.expect(this.seatAvailabilityPage.availabilityStatus).toBeVisible({ timeout: 20000 });
});

When('I switch travel class from {string} to {string} using JSON', async function (fromClassKey, toClassKey) {
    const { classes } = getSeatData();
    await this.seatAvailabilityPage.selectTravelClass(classes[fromClassKey]);
    await this.seatAvailabilityPage.selectTravelClass(classes[toClassKey]);
    this.selectedClassCode = classes[toClassKey];
});

Then('seat availability should update for the selected class', async function () {
    await this.expect(this.page.locator(`text=${this.selectedClassCode}`).first()).toBeVisible({ timeout: 20000 });
});

When('I click Check Availability with empty origin and destination', async function () {
    await this.seatAvailabilityPage.submitEmptyStations();
});

Then('the Seat Availability validation error {string} from JSON should appear', async function (errorKey) {
    const expected = getSeatData().negative[errorKey];
    await this.expect(this.seatAvailabilityPage.validationError).toBeVisible({ timeout: 10000 });
    await this.expect(this.seatAvailabilityPage.validationError).toContainText(expected);
});

When('I submit same origin and destination from row {int} of Excel sheet {string}', async function (rowNum, sheetName) {
    const rows = await ExcelReader.readSheet(SEAT_EXCEL, sheetName);
    const row = rows[rowNum - 1];
    this.expect(row).toBeDefined();
    await this.seatAvailabilityPage.searchSeatAvailability(row.origin, row.destination);
});

Then('the same station validation error from row {int} of Excel sheet {string} should appear', async function (rowNum, sheetName) {
    const rows = await ExcelReader.readSheet(SEAT_EXCEL, sheetName);
    const row = rows[rowNum - 1];
    await this.expect(this.seatAvailabilityPage.validationError).toBeVisible({ timeout: 10000 });
    await this.expect(this.seatAvailabilityPage.validationError).toContainText(row.expectedError);
});

When('I search seat availability from Excel DataTable cells', { timeout: 300000 }, async function (dataTable) {
    const entries = dataTable.hashes();
    this.seatDataTableFares = 0;

    for (let i = 0; i < entries.length; i++) {
        const { fileName, sheetName, cell } = entries[i];
        const { record } = await ExcelReader.readRowByCellRef(fileName, sheetName, cell);
        if (i > 0) {
            await this.seatAvailabilityPage.openSeatAvailabilityPage();
        }
        await this.seatAvailabilityPage.searchSeatAvailability(record.origin, record.destination, record.quickOption);
        await this.expect(this.seatAvailabilityPage.fareElements.first()).toBeVisible({ timeout: 20000 });
        this.seatDataTableFares += 1;
    }
});

Then('fare should be displayed for all Excel DataTable seat searches', async function () {
    this.expect(this.seatDataTableFares).toBeGreaterThan(0);
});

When('I submit same origin and destination from Excel DataTable cells', { timeout: 300000 }, async function (dataTable) {
    const entries = dataTable.hashes();
    this.seatSameStationErrors = 0;

    for (let i = 0; i < entries.length; i++) {
        const { fileName, sheetName, cell } = entries[i];
        const { record } = await ExcelReader.readRowByCellRef(fileName, sheetName, cell);
        const origin = record.origin || record.sameStation;
        const destination = record.destination || record.sameStation;
        const expectedError = record.expectedError || record.expectedSameStationError;

        if (i > 0) {
            await this.seatAvailabilityPage.openSeatAvailabilityPage();
        }
        await this.seatAvailabilityPage.searchSeatAvailability(origin, destination);
        await this.expect(this.seatAvailabilityPage.validationError).toBeVisible({ timeout: 10000 });
        await this.expect(this.seatAvailabilityPage.validationError).toContainText(expectedError);
        this.seatSameStationErrors += 1;
    }
});

Then('same station validation error should appear for all Excel DataTable cells', async function () {
    this.expect(this.seatSameStationErrors).toBeGreaterThan(0);
});
