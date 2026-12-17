const { Given, When, Then } = require('@cucumber/cucumber');
const { BusSearchPageActions } = require('../../../tests/PageActions/Bus_presentation/BusSearchPageActions.spec.js');
const { BusDataHelper } = require('../../../tests/PageActions/Bus_presentation/BusDataHelper.js');

const BUS_SEARCH_JSON = 'busSearchData.json';

function getBusSearchPage(world) {
    if (!world.busSearchPage) {
        world.busSearchPage = new BusSearchPageActions(world.page, world.expect);
    }
    return world.busSearchPage;
}

function getBusSearchJson(world) {
    if (!world.busSearchJson) {
        world.busSearchJson = BusDataHelper.loadBusJson(BUS_SEARCH_JSON);
    }
    return world.busSearchJson;
}

Given('the user is on the Ixigo bus search page', async function () {
    const busPage = getBusSearchPage(this);
    await busPage.openBusSearchPage();
});

Given('the user loads bus search test data from Excel', async function (dataTable) {
    const { record, cellRef, sheetName } = await BusDataHelper.loadExcelRowFromTable(dataTable);
    this.busRecord = record;
    this.dataRowIndex = `${sheetName}_${cellRef}_${record.testCaseId || 'row'}`;
    getBusSearchJson(this);
});

When('the user searches for buses using loaded Excel data', async function () {
    const busPage = getBusSearchPage(this);
    const json = getBusSearchJson(this);
    const sourceCity = this.busRecord.sourceCity || json.cities.defaultSource;
    const destinationCity = this.busRecord.destinationCity || json.cities.defaultDestination;
    await busPage.selectRouteCities(sourceCity, destinationCity);
    await busPage.clickSearch();
});

When('the user searches for buses using JSON test case {string}', async function (testCaseId) {
    this.dataRowIndex = testCaseId;
    const busPage = getBusSearchPage(this);
    const json = getBusSearchJson(this);
    const tc = json.testCases?.[testCaseId];
    this.expect(tc).toBeTruthy();
    this.busRecord = {
        testCaseId,
        sourceCity: tc.sourceCity || json.cities.defaultSource,
        destinationCity: tc.destinationCity || json.cities.defaultDestination,
        expectedOutcome: 'results_displayed',
    };
    await busPage.selectRouteCities(this.busRecord.sourceCity, this.busRecord.destinationCity);
    await busPage.clickSearch();
});

Then('the bus search results page should be displayed per JSON expectations', async function () {
    const json = getBusSearchJson(this);
    const resultsRegex = new RegExp(json.urls.searchResultsRegex, 'i');
    await this.expect(this.page).toHaveURL(resultsRegex, { timeout: 30000 });
});

When('the user selects single city using loaded Excel data', async function () {
    const busPage = getBusSearchPage(this);
    const { sourceCity, destinationCity } = this.busRecord;
    if (sourceCity) {
        await busPage.selectCity('source', sourceCity);
    } else if (destinationCity) {
        await busPage.selectCity('destination', destinationCity);
    }
});

When('the user clicks the search button', async function () {
    const busPage = getBusSearchPage(this);
    await busPage.clickSearch();
});

Then('the user should remain on the bus search page', async function () {
    const json = getBusSearchJson(this);
    const busHomeRegex = new RegExp(json.urls.busSearchRegex, 'i');
    await this.expect(this.page).toHaveURL(busHomeRegex);
});

Then('the expected city error message from JSON should be displayed', async function () {
    const json = getBusSearchJson(this);
    const outcome = this.busRecord?.expectedOutcome || '';
    let expectedMsg = json.validationMessages.destination;
    if (outcome.includes('origin')) {
        expectedMsg = json.validationMessages.origin;
    } else if (this.busRecord?.testCaseId && json.testCases?.[this.busRecord.testCaseId]?.errorKey) {
        const key = json.testCases[this.busRecord.testCaseId].errorKey;
        expectedMsg = json.validationMessages[key] || expectedMsg;
    }
    const errLocator = this.page.getByText(expectedMsg, { exact: false }).first();
    await this.expect(errLocator).toBeVisible({ timeout: 8000 });
});

When('the user enters identical source and destination cities using loaded Excel data', async function () {
    const busPage = getBusSearchPage(this);
    const city = this.busRecord.sourceCity || this.busRecord.destinationCity;
    await busPage.selectCity('source', city);
    await busPage.typeCitySearchText('destination', city);
});

Then('the exact main city suggestion from loaded Excel data should not be shown', async function () {
    const busPage = getBusSearchPage(this);
    const city = (this.busRecord.destinationCity || this.busRecord.sourceCity || '').trim().toLowerCase();
    const suggestions = await busPage.getVisibleSuggestionTexts();
    const hasExact = suggestions.some((s) => s.trim().toLowerCase() === city);
    this.expect(hasExact).toBe(false);
});

When('the user types city search text using loaded Excel data', async function () {
    const busPage = getBusSearchPage(this);
    const field = (this.busRecord.field || 'source').toLowerCase() === 'destination' ? 'destination' : 'source';
    await busPage.typeCitySearchText(field, this.busRecord.searchText);
});

Then('the city suggestions dropdown should show matching results from loaded Excel data', async function () {
    const busPage = getBusSearchPage(this);
    const suggestions = await busPage.getVisibleSuggestionTexts();
    this.expect(suggestions.length).toBeGreaterThan(0);
});

Given('the user selects source and destination cities using loaded Excel data', async function () {
    const busPage = getBusSearchPage(this);
    await busPage.selectRouteCities(this.busRecord.sourceCity, this.busRecord.destinationCity);
    this.initialCities = await busPage.getCityValues();
});

When('the user clicks the swap cities control', async function () {
    const busPage = getBusSearchPage(this);
    await busPage.clickSwapCities();
});

Then('the source and destination cities should be exchanged', async function () {
    const busPage = getBusSearchPage(this);
    const swapped = await busPage.getCityValues();
    this.expect(swapped.source.toLowerCase()).toContain(this.busRecord.destinationCity.toLowerCase());
    this.expect(swapped.destination.toLowerCase()).toContain(this.busRecord.sourceCity.toLowerCase());
});

When('the user clicks the quick date option using loaded Excel data', async function () {
    const busPage = getBusSearchPage(this);
    const json = getBusSearchJson(this);
    const tc = json.testCases?.[this.busRecord.testCaseId] || {};
    const dateOption = this.busRecord.dateOption || tc.dateOption || 'Today';
    await busPage.selectQuickDate(dateOption);
});

Then('the journey date input should match the offset from JSON', async function () {
    const busPage = getBusSearchPage(this);
    const json = getBusSearchJson(this);
    const tc = json.testCases?.[this.busRecord.testCaseId] || {};
    const offsetDays = Number.parseInt(this.busRecord.offsetDays || tc.offsetDays || '0', 10);
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + offsetDays);
    const expectedDay = String(targetDate.getDate());
    const dateVal = await busPage.getJourneyDateValue();
    this.expect(dateVal).toContain(expectedDay);
});

When('the user opens the journey calendar and clicks a past date', async function () {
    const busPage = getBusSearchPage(this);
    this.pastDateCheck = await busPage.inspectAndClickPastDate();
});

Then('the past date cell should be disabled per JSON styles and the journey date should remain unchanged', async function () {
    const busPage = getBusSearchPage(this);
    const currentDate = await busPage.getJourneyDateValue();
    this.expect(this.pastDateCheck.disabledCellCount).toBeGreaterThan(0);
    this.expect(this.pastDateCheck.hasDisabledStyles).toBe(true);
    this.expect(currentDate).toBe(this.pastDateCheck.initialDate);
});
