const { Given, When, Then } = require('@cucumber/cucumber');
const { BusSearchPageActions } = require('../../../tests/PageActions/Bus_presentation/BusSearchPageActions.spec.js');
const { BusDiscoveryPageActions } = require('../../../tests/PageActions/Bus_presentation/BusDiscoveryPageActions.spec.js');
const { BusDataHelper } = require('../../../tests/PageActions/Bus_presentation/BusDataHelper.js');

const BUS_DISCOVERY_JSON = 'busDiscoveryData.json';

function getPages(world) {
    if (!world.busSearchPage) {
        world.busSearchPage = new BusSearchPageActions(world.page, world.expect);
    }
    if (!world.busDiscoveryPage) {
        world.busDiscoveryPage = new BusDiscoveryPageActions(world.page, world.expect);
    }
    if (!world.busDiscoveryJson) {
        world.busDiscoveryJson = BusDataHelper.loadBusJson(BUS_DISCOVERY_JSON);
    }
    return {
        searchPage: world.busSearchPage,
        discoveryPage: world.busDiscoveryPage,
        json: world.busDiscoveryJson,
    };
}

Given('the user navigates to the bus results page for discovery using Excel', async function (dataTable) {
    const { record, cellRef, sheetName } = await BusDataHelper.loadExcelRowFromTable(dataTable);
    this.busDiscoveryRecord = record;
    this.dataRowIndex = `${sheetName}_${cellRef}_${record.testCaseId || 'row'}`;

    const { searchPage, discoveryPage, json } = getPages(this);
    const sourceCity = record.sourceCity || json.route.sourceCity;
    const destinationCity = record.destinationCity || json.route.destinationCity;
    await searchPage.searchBusesAndWaitForResults(sourceCity, destinationCity, json.urls.searchResultsRegex);

    await discoveryPage.firstBusCard.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
    this.initialBusCount = await discoveryPage.busCards.count();
});

When('the user selects departure time filter using loaded Excel data', async function () {
    const { discoveryPage, json } = getPages(this);
    const tc = json.testCases?.[this.busDiscoveryRecord.testCaseId] || {};
    const slotLabel = this.busDiscoveryRecord.slotLabel || tc.slotLabel;
    await discoveryPage.selectDepartureTimeSlot(slotLabel);
});

Then('all displayed buses should depart within the time window from JSON', async function () {
    const { discoveryPage, json } = getPages(this);
    const tc = json.testCases?.[this.busDiscoveryRecord.testCaseId] || {};
    const startMinute = Number.parseInt(this.busDiscoveryRecord.startMinute || tc.startMinute || '0', 10);
    const endMinute = Number.parseInt(this.busDiscoveryRecord.endMinute || tc.endMinute || '1439', 10);

    const departures = await discoveryPage.getDisplayedDepartureMinutes();
    this.expect(departures.length).toBeGreaterThan(0);
    for (const mins of departures) {
        this.expect(mins).toBeGreaterThanOrEqual(startMinute);
        this.expect(mins).toBeLessThanOrEqual(endMinute);
    }
});

When('the user selects the popular filter tab and option using loaded Excel data', async function () {
    const { discoveryPage, json } = getPages(this);
    const tc = json.testCases?.[this.busDiscoveryRecord.testCaseId] || {};
    const tabName = this.busDiscoveryRecord.tabName || tc.tabName;
    const pillIndex = this.busDiscoveryRecord.pillIndex || tc.pillIndex || 0;
    this.selectedPopularLabel = await discoveryPage.selectPopularTabAndOption(tabName, pillIndex);
});

Then('the selected popular filter pill should be active and Clear All enabled', async function () {
    const { discoveryPage } = getPages(this);
    this.expect(this.selectedPopularLabel.length).toBeGreaterThan(0);
    await this.expect(discoveryPage.clearAllButton).toBeVisible();
});

Then('the filtered bus count should reflect the selected boarding or dropping point', async function () {
    const { discoveryPage } = getPages(this);
    const filteredCount = await discoveryPage.busCards.count();
    this.expect(filteredCount).toBeGreaterThan(0);
    this.expect(filteredCount).toBeLessThanOrEqual(this.initialBusCount);
});

When('the user opens the popular tab using loaded Excel data', async function () {
    const { discoveryPage, json } = getPages(this);
    const tc = json.testCases?.[this.busDiscoveryRecord.testCaseId] || {};
    const tabName = this.busDiscoveryRecord.tabName || tc.tabName || 'Operators';
    await discoveryPage.openPopularTab(tabName);
});

Then('available operators should be displayed under the tab', async function () {
    const { discoveryPage } = getPages(this);
    const count = await discoveryPage.operatorPills.count();
    this.expect(count).toBeGreaterThan(0);
});

When('the user selects an operator available in the current results using loaded Excel data', async function () {
    const { discoveryPage, json } = getPages(this);
    const tc = json.testCases?.[this.busDiscoveryRecord.testCaseId] || {};
    const tabName = this.busDiscoveryRecord.tabName || tc.tabName || 'Operators';
    const pillIndex = this.busDiscoveryRecord.pillIndex || tc.pillIndex || 0;
    this.selectedOperator = await discoveryPage.selectPopularTabAndOption(tabName, pillIndex);
});

Then('the displayed bus cards should match the selected operator', async function () {
    const { discoveryPage } = getPages(this);
    const texts = await discoveryPage.busCards.allInnerTexts();
    this.expect(texts.length).toBeGreaterThan(0);
    const cleanOperator = this.selectedOperator.split('\n')[0].trim();
    for (const card of texts) {
        this.expect(card.toLowerCase()).toContain(cleanOperator.toLowerCase());
    }
});

When('the user expands sidebar discovery sections using loaded Excel data', async function () {
    const { discoveryPage, json } = getPages(this);
    const tc = json.testCases?.[this.busDiscoveryRecord.testCaseId] || {};
    const first = this.busDiscoveryRecord.sectionName || tc.sectionName || 'Boarding Point';
    const second = this.busDiscoveryRecord.secondSectionName || tc.secondSectionName || 'Dropping Point';
    this.firstSectionVisible = await discoveryPage.expandSidebarSection(first);
    this.secondSectionVisible = await discoveryPage.expandSidebarSection(second);
});

Then('both sidebar discovery sections should remain visible', async function () {
    this.expect(this.firstSectionVisible).toBe(true);
    this.expect(this.secondSectionVisible).toBe(true);
});

When('the user clears all discovery filters', async function () {
    const { discoveryPage } = getPages(this);
    await discoveryPage.clearAllDiscoveryFilters();
});

Then('all discovery filters should be cleared and the initial bus count restored', async function () {
    const { discoveryPage } = getPages(this);
    const currentCount = await discoveryPage.busCards.count();
    this.expect(currentCount).toBeGreaterThanOrEqual(this.initialBusCount);
});
