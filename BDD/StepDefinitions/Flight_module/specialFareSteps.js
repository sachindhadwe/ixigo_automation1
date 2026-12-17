const { Given, When, Then } = require('@cucumber/cucumber');
const { SpecialFarePageActions } = require('../../../tests/PageActions/Flight_module/SpecialFarePageActions.spec.js');
const {
    loadFlightModuleJson,
    loadFlightModuleExcelSheet,
} = require('../../../tests/PageActions/Flight_module/FlightModuleHelpers.spec.js');

const SPECIAL_FARE_JSON = 'specialFareData.json';
const SPECIAL_FARE_XLSX = 'specialFareData.xlsx';

function getSpecialFareData(world) {
    if (!world.specialFareTestData) {
        world.specialFareTestData = loadFlightModuleJson(SPECIAL_FARE_JSON);
    }
    return world.specialFareTestData;
}

Given('the user opens the ixigo Flights search page', async function () {
    const data = getSpecialFareData(this);
    this.specialFarePage = new SpecialFarePageActions(this.page, this.expect);
    await this.specialFarePage.openFlightsSearchPage(data.urls.flightsUrl);
});

Then('the user can select and verify all special fares from Excel sheet {string}', async function (sheetName) {
    const fareRows = await loadFlightModuleExcelSheet(SPECIAL_FARE_XLSX, sheetName);
    this.expect(fareRows.length).toBeGreaterThan(0);

    for (const row of fareRows) {
        await this.specialFarePage.selectSpecialFare(row.name);
        const selected = await this.specialFarePage.isSpecialFareSelected(row.name);
        this.expect(selected).toBe(true);
    }
});

When('the user selects and deselects the initial special fare from JSON test data', async function () {
    const data = getSpecialFareData(this);
    this.initialSpecialFare = data.switchFares.initial;
    await this.specialFarePage.selectSpecialFare(this.initialSpecialFare);
    this.expect(await this.specialFarePage.isSpecialFareSelected(this.initialSpecialFare)).toBe(true);
    await this.specialFarePage.selectSpecialFare(this.initialSpecialFare);
});

Then('the initial special fare should no longer be selected', async function () {
    const selected = await this.specialFarePage.isSpecialFareSelected(this.initialSpecialFare);
    this.expect(selected).toBe(false);
});

When('the user switches from the initial special fare to the next special fare from Excel test data', async function () {
    const rules = await loadFlightModuleExcelSheet(SPECIAL_FARE_XLSX, 'FareRules');
    this.expect(rules.length).toBeGreaterThan(0);
    const { initialFare, nextFare } = rules[0];
    this.switchedFromFare = initialFare;
    this.switchedToFare = nextFare;

    await this.specialFarePage.selectSpecialFare(initialFare);
    await this.specialFarePage.selectSpecialFare(nextFare);
});

Then('only the next special fare should remain selected', async function () {
    const prevSelected = await this.specialFarePage.isSpecialFareSelected(this.switchedFromFare);
    const nextSelected = await this.specialFarePage.isSpecialFareSelected(this.switchedToFare);
    this.expect(prevSelected).toBe(false);
    this.expect(nextSelected).toBe(true);
});

Then('selecting each Cabin Class from the data table should update the summary:', async function (dataTable) {
    const rows = dataTable.hashes();
    for (const row of rows) {
        await this.specialFarePage.openTravellersAndSelectCounts({
            adults: 1,
            cabinClass: row.cabinClass,
        });
        await this.expect(this.specialFarePage.travellersDisplay).toContainText(row.expectedSummary);
    }
});

When('the user selects child passengers from JSON test data', async function () {
    const data = getSpecialFareData(this);
    const childCount = Number.parseInt(data.childRestriction.childCount, 10);
    await this.specialFarePage.openTravellersAndSelectCounts({
        adults: 1,
        children: childCount,
    });
});

Then('the following special fares from the data table should be disabled and unselectable:', async function (dataTable) {
    const rows = dataTable.hashes();
    for (const row of rows) {
        const disabled = await this.specialFarePage.isSpecialFareDisabled(row.fareName);
        this.expect(disabled).toBe(true);
    }
});

When('the user opens the Travellers & Class selector with default 1 Adult', async function () {
    await this.specialFarePage.openTravellersAndClass();
});

Then('the following Infants options from the data table should be disabled:', async function (dataTable) {
    const rows = dataTable.hashes();
    for (const row of rows) {
        const infantButton = this.specialFarePage.getInfantOptionButton(row.infantCount);
        await this.expect(infantButton).toBeDisabled();
    }
});
