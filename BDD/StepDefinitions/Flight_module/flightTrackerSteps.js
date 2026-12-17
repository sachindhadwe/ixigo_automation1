const { Given, When, Then } = require('@cucumber/cucumber');
const { FlightTrackerPageActions } = require('../../../tests/PageActions/Flight_module/FlightTrackerPageActions.spec.js');
const {
    loadFlightModuleJson,
    loadFlightModuleExcelSheet,
} = require('../../../tests/PageActions/Flight_module/FlightModuleHelpers.spec.js');

const FLIGHT_TRACKER_JSON = 'flightTrackerData.json';
const FLIGHT_TRACKER_XLSX = 'flightTrackerData.xlsx';

Given('the user is on the ixigo Flight Status page', async function () {
    this.flightTrackerData = loadFlightModuleJson(FLIGHT_TRACKER_JSON);
    this.flightTrackerPage = new FlightTrackerPageActions(this.page, this.expect);
    await this.flightTrackerPage.openFlightStatusPage(this.flightTrackerData.urls.flightStatusUrl);
});

Then('the user can navigate to each Domestic Airline listed in Excel sheet {string}', async function (sheetName) {
    const airlines = await loadFlightModuleExcelSheet(FLIGHT_TRACKER_XLSX, sheetName);
    this.expect(airlines.length).toBeGreaterThan(0);

    for (const airline of airlines) {
        const expectedRegex = new RegExp(airline.expectedUrlRegex, 'i');
        await this.flightTrackerPage.clickLinkAndVerifyUrl(
            airline.name,
            expectedRegex,
            this.flightTrackerData.urls.flightStatusUrl
        );
    }
});

When('the user clicks the top navigation vertical from JSON test data', async function () {
    const { navVertical } = this.flightTrackerData;
    this.expectedVerticalRegex = new RegExp(navVertical.expectedUrlRegex, 'i');
    await this.flightTrackerPage.clickTopNavVertical(navVertical.name);
});

Then('the user should be navigated to the expected vertical URL from JSON test data', async function () {
    await this.expect(this.page).toHaveURL(this.expectedVerticalRegex, { timeout: 20000 });
});

Then('the user can open each quick link from the parameterized data table:', async function (dataTable) {
    const links = dataTable.hashes();
    for (const row of links) {
        const expectedRegex = new RegExp(row.expectedUrlPattern, 'i');
        await this.flightTrackerPage.clickLinkAndVerifyUrl(
            row.linkText,
            expectedRegex,
            this.flightTrackerData.urls.flightStatusUrl
        );
    }
});

Then('switching to each Flight Tracker tab should display the expected input count:', async function (dataTable) {
    const tabs = dataTable.hashes();
    for (const row of tabs) {
        await this.flightTrackerPage.switchTab(row.tabName);
        const inputCount = await this.flightTrackerPage.getVisibleInputCount();
        this.expect(inputCount).toBe(Number.parseInt(row.expectedInputs, 10));
    }
});

When('the user switches to the Route tab and clicks Search with empty airports', async function () {
    await this.flightTrackerPage.switchTab('Route');
    await this.flightTrackerPage.clickSearch();
});

Then('the browser should remain on the Flight Status page with empty route inputs', async function () {
    const statusRegex = new RegExp(this.flightTrackerData.expected.flightStatusUrlRegex, 'i');
    await this.expect(this.page).toHaveURL(statusRegex);
    const values = await this.flightTrackerPage.getVisibleInputValues();
    for (const val of values) {
        this.expect(val.trim()).toBe('');
    }
});

When('the user attempts route search with invalid departure inputs from data table:', async function (dataTable) {
    const rows = dataTable.hashes();
    this.invalidRouteUrls = [];
    for (const row of rows) {
        await this.flightTrackerPage.attemptRouteSearchWithDeparture(row.invalidDeparture);
        this.invalidRouteUrls.push(this.page.url());
    }
});

Then('the browser should remain on the Flight Status page without a valid route', async function () {
    const statusRegex = new RegExp(this.flightTrackerData.expected.flightStatusUrlRegex, 'i');
    for (const url of this.invalidRouteUrls || [this.page.url()]) {
        this.expect(url).toMatch(statusRegex);
    }
    await this.expect(this.page).toHaveURL(statusRegex);
});

When('the user clicks Search with empty Airline and Flight Number', async function () {
    await this.flightTrackerPage.switchTab('Flight No.');
    await this.flightTrackerPage.clickSearch();
});

Then('the browser should remain on the Flight Status page without flight results', async function () {
    const statusRegex = new RegExp(this.flightTrackerData.expected.flightStatusUrlRegex, 'i');
    await this.expect(this.page).toHaveURL(statusRegex);
});
