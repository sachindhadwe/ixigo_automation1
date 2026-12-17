const { Given, When, Then } = require('@cucumber/cucumber');
const { BusSearchPageActions } = require('../../../tests/PageActions/Bus_presentation/BusSearchPageActions.spec.js');
const { BusFiltersPageActions } = require('../../../tests/PageActions/Bus_presentation/BusFiltersPageActions.spec.js');
const { BusDataHelper } = require('../../../tests/PageActions/Bus_presentation/BusDataHelper.js');

const BUS_FILTERS_JSON = 'busFiltersData.json';

function getPages(world) {
    if (!world.busSearchPage) {
        world.busSearchPage = new BusSearchPageActions(world.page, world.expect);
    }
    if (!world.busFiltersPage) {
        world.busFiltersPage = new BusFiltersPageActions(world.page, world.expect);
    }
    if (!world.busFiltersJson) {
        world.busFiltersJson = BusDataHelper.loadBusJson(BUS_FILTERS_JSON);
    }
    return {
        searchPage: world.busSearchPage,
        filtersPage: world.busFiltersPage,
        json: world.busFiltersJson,
    };
}

Given('the user navigates to the bus results page for filters using Excel', async function (dataTable) {
    const { record, cellRef, sheetName } = await BusDataHelper.loadExcelRowFromTable(dataTable);
    this.busFilterRecord = record;
    this.dataRowIndex = `${sheetName}_${cellRef}_${record.testCaseId || 'row'}`;

    const { searchPage, filtersPage, json } = getPages(this);
    const sourceCity = record.sourceCity || json.route.sourceCity;
    const destinationCity = record.destinationCity || json.route.destinationCity;
    await searchPage.searchBusesAndWaitForResults(sourceCity, destinationCity, json.urls.searchResultsRegex);

    const cards = await filtersPage.getBusCardTexts();
    this.initialBusCount = cards.length;
});

When('the user applies bus type filter using loaded Excel data', async function () {
    const { filtersPage, json } = getPages(this);
    const tc = json.testCases?.[this.busFilterRecord.testCaseId] || {};
    const busType = this.busFilterRecord.busType || tc.busType;
    await filtersPage.applyBusTypeFilter(busType);
});

Then('the displayed bus results should match the bus type from loaded Excel data', async function () {
    const { filtersPage, json } = getPages(this);
    const tc = json.testCases?.[this.busFilterRecord.testCaseId] || {};
    const expectedText = this.busFilterRecord.expectedText || this.busFilterRecord.busType || tc.busType;
    const regex = new RegExp(tc.expectedTypeRegex || expectedText, 'i');

    const cardTexts = await filtersPage.getBusCardTexts();
    this.expect(cardTexts.length).toBeGreaterThan(0);
    for (const text of cardTexts) {
        this.expect(text).toMatch(regex);
    }
});

When('the user applies multiple bus type filters using loaded Excel data', async function () {
    const { filtersPage, json } = getPages(this);
    const tc = json.testCases?.[this.busFilterRecord.testCaseId] || {};
    const firstType = this.busFilterRecord.busType || tc.busType;
    const secondType = this.busFilterRecord.secondBusType || tc.secondBusType;
    await filtersPage.applyBusTypeFilter(firstType);
    await filtersPage.applyBusTypeFilter(secondType);
});

Then('the bus results should be filtered by both bus types from loaded Excel data', async function () {
    const { filtersPage } = getPages(this);
    const firstType = this.busFilterRecord.busType;
    const secondType = this.busFilterRecord.secondBusType;
    const combinedRegex = new RegExp(`${firstType}|${secondType}`, 'i');

    const cardTexts = await filtersPage.getBusCardTexts();
    this.expect(cardTexts.length).toBeGreaterThan(0);
    for (const text of cardTexts) {
        this.expect(text).toMatch(combinedRegex);
    }
});

Then('the bus type filter should be visibly highlighted per JSON styles', async function () {
    const { filtersPage, json } = getPages(this);
    const busType = this.busFilterRecord.busType || json.testCases?.[this.busFilterRecord.testCaseId]?.busType;
    const highlighted = await filtersPage.isBusTypeHighlighted(busType, json.highlightStyles);
    this.expect(highlighted).toBe(true);
});

When('the user adjusts the fare slider using loaded Excel data', async function () {
    const { filtersPage, json } = getPages(this);
    const tc = json.testCases?.[this.busFilterRecord.testCaseId] || {};
    const sliderType = this.busFilterRecord.sliderType || tc.sliderType || 'min';
    const steps = this.busFilterRecord.steps || tc.steps || 5;
    this.sliderChange = await filtersPage.adjustFareSlider(sliderType, steps);
});

Then('the fare slider value should change as expected from loaded Excel data', async function () {
    this.expect(this.sliderChange.after).not.toBe(this.sliderChange.before);
});

When('the user adjusts both fare sliders using loaded Excel data', async function () {
    const { filtersPage, json } = getPages(this);
    const tc = json.testCases?.[this.busFilterRecord.testCaseId] || {};
    const minSteps = this.busFilterRecord.minSteps || tc.minSteps || 15;
    const maxSteps = this.busFilterRecord.maxSteps || tc.maxSteps || 15;
    this.minSliderState = await filtersPage.adjustFareSlider('min', minSteps);
    this.maxSliderState = await filtersPage.adjustFareSlider('max', maxSteps);
});

Then('all displayed bus fares should fall within the selected slider range', async function () {
    const { filtersPage } = getPages(this);
    const fares = await filtersPage.getDisplayedBusFares();
    this.expect(fares.length).toBeGreaterThan(0);
    const minVal = Number.parseInt(this.minSliderState.after, 10);
    const maxVal = Number.parseInt(this.maxSliderState.after, 10);
    if (Number.isFinite(minVal) && Number.isFinite(maxVal) && maxVal >= minVal) {
        for (const fare of fares) {
            this.expect(fare).toBeGreaterThanOrEqual(minVal);
            this.expect(fare).toBeLessThanOrEqual(maxVal);
        }
    }
});

When('the user resets all bus filters', async function () {
    const { filtersPage } = getPages(this);
    await filtersPage.clearAllFilters();
});

Then('all bus filters should be cleared and the initial bus count restored', async function () {
    const { filtersPage } = getPages(this);
    const currentCards = await filtersPage.getBusCardTexts();
    this.expect(currentCards.length).toBeGreaterThanOrEqual(this.initialBusCount);
});
