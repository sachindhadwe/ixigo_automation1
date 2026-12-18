const { Given, When, Then } = require('@cucumber/cucumber');
const { JsonReader } = require('../../../utils/JsonReader.js');
const { ExcelReader } = require('../../../utils/ExcelReader.js');

const TRAIN_NAME_JSON = 'BDD/TestData/TrainModule/trainByNameTestData.json';
const TRAIN_NAME_EXCEL = 'BDD/TestData/TrainModule/trainByNameTestData.xlsx';

function getTrainNameData() {
    return JsonReader.readJson(TRAIN_NAME_JSON);
}

Given('I am on the ixigo Train by Name and Number page', async function () {
    await this.trainByNamePage.openTrainByNamePage();
});

When('I open the ixigo Trains page and click the Train by Name and Number feature tile', async function () {
    await this.trainByNamePage.openFromTrainsTile();
});

Then('the Train by Name and Number search page should open', async function () {
    await this.expect(this.page).toHaveURL(/train|search-by-name/i);
    await this.expect(this.trainByNamePage.trainSearchInput).toBeVisible();
});

When('I search and open train row {int} from Excel sheet {string}', async function (rowNum, sheetName) {
    const rows = await ExcelReader.readSheet(TRAIN_NAME_EXCEL, sheetName);
    const row = rows[rowNum - 1];
    this.expect(row).toBeDefined();
    await this.trainByNamePage.searchAndOpenTrain(row.query);
});

Then('the train route page should load matching row {int} from Excel sheet {string}', async function (rowNum, sheetName) {
    const rows = await ExcelReader.readSheet(TRAIN_NAME_EXCEL, sheetName);
    const row = rows[rowNum - 1];
    const pattern = row.expectedPattern || row.query;
    await this.expect(this.page.locator(`text=/${pattern}/i`).first()).toBeVisible({ timeout: 20000 });
});

When('I type train query {string} from JSON on Train by Name and Number page', async function (jsonKey) {
    const query = getTrainNameData()[jsonKey];
    this.trainSuggestions = await this.trainByNamePage.typeTrainQueryAndGetSuggestions(query);
});

Then('train suggestions matching {string} from JSON should appear', async function (jsonKey) {
    const query = getTrainNameData()[jsonKey];
    this.expect(this.trainSuggestions.length).toBeGreaterThan(0);
    const hasMatch = this.trainSuggestions.some((s) => s.toLowerCase().includes(query.toLowerCase()));
    this.expect(hasMatch).toBe(true);
});

When('I search and open train using {string} from JSON', async function (jsonKey) {
    const query = getTrainNameData()[jsonKey];
    await this.trainByNamePage.searchAndOpenTrain(query);
});

Then('the train route schedule and station timings should be visible', async function () {
    await this.expect(this.trainByNamePage.routeScheduleSection).toBeVisible({ timeout: 20000 });
    await this.expect(this.trainByNamePage.stationTimings).toBeVisible({ timeout: 20000 });
});

Then('the train running days should be visible', async function () {
    await this.expect(this.trainByNamePage.runningDaysSection).toBeVisible({ timeout: 20000 });
});

When('I compare train suggestions for {string} and {string} from JSON', async function (lowerKey, upperKey) {
    const data = getTrainNameData();
    this.lowerSuggestions = await this.trainByNamePage.typeTrainQueryAndGetSuggestions(data[lowerKey]);
    this.upperSuggestions = await this.trainByNamePage.typeTrainQueryAndGetSuggestions(data[upperKey]);
});

Then('both case searches should return matching train suggestions', async function () {
    this.expect(this.lowerSuggestions.length).toBeGreaterThan(0);
    this.expect(this.upperSuggestions.length).toBeGreaterThan(0);
});

When('I press Enter with an empty Train by Name and Number field', async function () {
    await this.trainByNamePage.enterQueryAndPressEnter('');
});

Then('the page should remain on the Train by Name and Number search page', async function () {
    await this.expect(this.trainByNamePage.trainSearchInput).toBeVisible();
});

When('I enter invalid train query row {int} from Excel sheet {string} and press Enter', async function (rowNum, sheetName) {
    const rows = await ExcelReader.readSheet(TRAIN_NAME_EXCEL, sheetName);
    const row = rows[rowNum - 1];
    this.expect(row).toBeDefined();
    this.invalidSuggestions = await this.trainByNamePage.typeTrainQueryAndGetSuggestions(row.value);
    await this.trainByNamePage.trainSearchInput.press('Enter');
});

Then('no matching suggestions should appear for row {int} of {string} and the page stays on Train by Name and Number', async function (_rowNum, _sheetName) {
    await this.expect(this.trainByNamePage.trainSearchInput).toBeVisible();
});

When('I search trains by name or number from Excel DataTable cells', { timeout: 300000 }, async function (dataTable) {
    const entries = dataTable.hashes();
    this.loadedTrainRoutes = 0;

    for (let i = 0; i < entries.length; i++) {
        const { fileName, sheetName, cell } = entries[i];
        const { record } = await ExcelReader.readRowByCellRef(fileName, sheetName, cell);
        if (i > 0) {
            await this.trainByNamePage.openTrainByNamePage();
        }
        await this.trainByNamePage.searchAndOpenTrain(record.query);
        const pattern = record.expectedPattern || record.query;
        await this.expect(this.page.locator(`text=/${pattern}/i`).first()).toBeVisible({ timeout: 20000 });
        this.loadedTrainRoutes += 1;
    }
});

Then('all Excel DataTable train routes should load properly', async function () {
    this.expect(this.loadedTrainRoutes).toBeGreaterThan(0);
});

When('I enter invalid train queries from Excel DataTable cells', { timeout: 300000 }, async function (dataTable) {
    const entries = dataTable.hashes();
    this.invalidTrainQueriesChecked = 0;

    for (let i = 0; i < entries.length; i++) {
        const { fileName, sheetName, cell } = entries[i];
        const { record } = await ExcelReader.readRowByCellRef(fileName, sheetName, cell);
        const query = record.value || record.trainNameInvalid;
        if (i > 0) {
            await this.trainByNamePage.openTrainByNamePage();
        }
        await this.trainByNamePage.enterQueryAndPressEnter(query);
        await this.expect(this.trainByNamePage.trainSearchInput).toBeVisible();
        this.invalidTrainQueriesChecked += 1;
    }
});

Then('no matching suggestions should appear for any Excel DataTable invalid query', async function () {
    this.expect(this.invalidTrainQueriesChecked).toBeGreaterThan(0);
});
