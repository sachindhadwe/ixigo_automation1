const { Given, When, Then } = require('@cucumber/cucumber');
const { BusSearchPageActions } = require('../../../tests/PageActions/Bus_presentation/BusSearchPageActions.spec.js');
const { BusResultsPageActions } = require('../../../tests/PageActions/Bus_presentation/BusResultsPageActions.spec.js');
const { BusDataHelper } = require('../../../tests/PageActions/Bus_presentation/BusDataHelper.js');

const BUS_RESULTS_JSON = 'busResultsData.json';

function getPages(world) {
    if (!world.busSearchPage) {
        world.busSearchPage = new BusSearchPageActions(world.page, world.expect);
    }
    if (!world.busResultsPage) {
        world.busResultsPage = new BusResultsPageActions(world.page, world.expect);
    }
    if (!world.busResultsJson) {
        world.busResultsJson = BusDataHelper.loadBusJson(BUS_RESULTS_JSON);
    }
    return {
        searchPage: world.busSearchPage,
        resultsPage: world.busResultsPage,
        json: world.busResultsJson,
    };
}

function isSorted(values, descending = false) {
    for (let i = 1; i < values.length; i++) {
        if (descending ? values[i] > values[i - 1] : values[i] < values[i - 1]) {
            return false;
        }
    }
    return true;
}

Given('the user navigates to the bus results page for results using Excel', async function (dataTable) {
    const { record, cellRef, sheetName } = await BusDataHelper.loadExcelRowFromTable(dataTable);
    this.busResultsRecord = record;
    this.dataRowIndex = `${sheetName}_${cellRef}_${record.testCaseId || 'row'}`;

    const { searchPage, json } = getPages(this);
    const sourceCity = record.sourceCity || json.route.sourceCity;
    const destinationCity = record.destinationCity || json.route.destinationCity;
    await searchPage.searchBusesAndWaitForResults(sourceCity, destinationCity, json.urls.searchResultsRegex);
});

When('the user sorts bus results using loaded Excel data', async function () {
    const { resultsPage, json } = getPages(this);
    const tc = json.testCases?.[this.busResultsRecord.testCaseId] || {};
    const sortLabel = this.busResultsRecord.sortLabel || tc.sortLabel;
    this.activeSortLabel = sortLabel;
    await resultsPage.clickSortOption(sortLabel);
});

Then('the sorted bus results should be ordered and highlighted from loaded Excel data', async function () {
    const { resultsPage } = getPages(this);
    const checkType = (this.busResultsRecord.checkType || '').toLowerCase();
    const highlighted = await resultsPage.isSortControlHighlighted(this.activeSortLabel);
    this.expect(highlighted).toBe(true);

    if (checkType.includes('price')) {
        const fares = await resultsPage.getBusFares();
        this.expect(fares.length).toBeGreaterThan(0);
        this.expect(isSorted(fares, false) || isSorted(fares, true)).toBe(true);
    } else if (checkType.includes('seats')) {
        const seats = await resultsPage.getBusSeatCounts();
        this.expect(seats.length).toBeGreaterThan(0);
        this.expect(isSorted(seats, true) || isSorted(seats, false)).toBe(true);
    } else if (checkType.includes('ratings')) {
        const ratings = await resultsPage.getBusRatings();
        this.expect(ratings.length).toBeGreaterThan(0);
        this.expect(isSorted(ratings, true) || isSorted(ratings, false)).toBe(true);
    } else if (checkType.includes('departure')) {
        const times = await resultsPage.getBusTimesInMinutes('departure');
        this.expect(times.length).toBeGreaterThan(0);
        this.expect(isSorted(times, false) || isSorted(times, true)).toBe(true);
    } else if (checkType.includes('arrival')) {
        const times = await resultsPage.getBusTimesInMinutes('arrival');
        this.expect(times.length).toBeGreaterThan(0);
        this.expect(isSorted(times, false) || isSorted(times, true)).toBe(true);
    }
});

When('the user toggles the sort option twice using loaded Excel data', async function () {
    const { resultsPage, json } = getPages(this);
    const tc = json.testCases?.[this.busResultsRecord.testCaseId] || {};
    const sortLabel = this.busResultsRecord.sortLabel || tc.sortLabel || 'Price';

    await resultsPage.clickSortOption(sortLabel);
    this.firstSortFares = await resultsPage.getBusFares();

    await resultsPage.clickSortOption(sortLabel);
    this.secondSortFares = await resultsPage.getBusFares();
});

Then('the bus fares should reverse between ascending and descending order', async function () {
    this.expect(this.firstSortFares.length).toBeGreaterThan(0);
    this.expect(this.secondSortFares.length).toBeGreaterThan(0);
    const firstAsc = isSorted(this.firstSortFares, false);
    const secondDesc = isSorted(this.secondSortFares, true);
    const firstDesc = isSorted(this.firstSortFares, true);
    const secondAsc = isSorted(this.secondSortFares, false);
    this.expect((firstAsc && secondDesc) || (firstDesc && secondAsc)).toBe(true);
});

Then('the bus card details should be displayed per JSON expectations', async function () {
    const { resultsPage, json } = getPages(this);
    await resultsPage.firstBusCard.waitFor({ state: 'visible', timeout: 15000 });
    const cardText = (await resultsPage.firstBusCard.innerText()).trim();
    const tc = json.testCases?.[this.busResultsRecord.testCaseId] || {};
    const fields = tc.fields || [];

    this.expect(cardText.length).toBeGreaterThan(0);
    if (fields.includes('operator') || fields.includes('busType')) {
        this.expect(cardText).toMatch(/[A-Za-z]{3,}/);
    }
    if (fields.includes('departureTime') || fields.includes('arrivalTime')) {
        this.expect(cardText).toMatch(/\b\d{1,2}:\d{2}\b/);
    }
    if (fields.includes('fare')) {
        this.expect(cardText).toMatch(/₹|\d{2,5}/);
    }
    if (fields.includes('seatInfo')) {
        this.expect(cardText).toMatch(/seat/i);
    }
});

When('the user expands Bus details on the first bus card', async function () {
    const { resultsPage } = getPages(this);
    this.expandedBusCardText = await resultsPage.expandFirstBusDetails();
});

Then('additional bus details content should be visible', async function () {
    this.expect(this.expandedBusCardText.length).toBeGreaterThan(20);
});
