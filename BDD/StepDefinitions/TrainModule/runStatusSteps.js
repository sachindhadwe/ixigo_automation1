const { Given, When, Then } = require('@cucumber/cucumber');
const { JsonReader } = require('../../../utils/JsonReader.js');
const { ExcelReader } = require('../../../utils/ExcelReader.js');

const RUN_JSON = 'BDD/TestData/TrainModule/runStatusTestData.json';
const RUN_EXCEL = 'BDD/TestData/TrainModule/runStatusTestData.xlsx';

function getRunStatusData() {
    return JsonReader.readJson(RUN_JSON).runStatus;
}

Given('I am on the ixigo Running Status page', async function () {
    await this.runStatusPage.openRunningStatusPage();
});

When('I open the ixigo Trains page and click the Running Status feature tile', async function () {
    await this.runStatusPage.openFromTrainsTile();
});

Then('the Running Status page should open', async function () {
    await this.expect(this.page).toHaveURL(/running-status/i);
    await this.expect(this.runStatusPage.trainInput).toBeVisible();
});

When('I search and open live status using {string} from JSON', async function (jsonKey) {
    const trainQuery = getRunStatusData()[jsonKey];
    this.activeTrainQuery = trainQuery;
    await this.runStatusPage.searchAndOpenLiveStatus(trainQuery);
});

Then('the live running status page should load for {string}', async function (jsonKey) {
    const trainQuery = getRunStatusData()[jsonKey];
    await this.expect(this.page).toHaveURL(new RegExp(trainQuery, 'i'), { timeout: 20000 });
});

Then('a valid 5 digit train running status page should load', async function () {
    await this.expect(this.page).toHaveURL(/\d{5}/, { timeout: 20000 });
});

Then('delay banner and last updated time should be visible', async function () {
    await this.expect(this.runStatusPage.delayBanner).toBeVisible({ timeout: 20000 });
    await this.expect(this.runStatusPage.lastUpdatedText).toBeVisible({ timeout: 20000 });
});

When('I select the {string} start date pill', async function (startDate) {
    await this.runStatusPage.selectStartDatePill(startDate);
});

Then('the {string} start date pill should be selected', async function (startDate) {
    const pill = this.page
        .locator(`button:has-text("${startDate}"), [role="tab"]:has-text("${startDate}")`)
        .or(this.page.getByText(new RegExp(`\\b${startDate}\\b`, 'i')))
        .first();
    await this.expect(pill).toBeVisible({ timeout: 15000 });
});

Then('all route stations with timings should be listed', async function () {
    const count = await this.runStatusPage.routeStationsList.count();
    this.expect(count).toBeGreaterThan(0);
});

When('I click the Refresh status button', async function () {
    await this.runStatusPage.clickRefreshAndVerifyNoErrors();
});

Then('the refresh action should work without page errors', async function () {
    await this.expect(this.page).toHaveURL(/running-status/i);
});

When('I click Check Live Status with an empty train field', async function () {
    await this.runStatusPage.submitInvalidTrain('');
});

Then('the page should remain on the Running Status search page', async function () {
    await this.expect(this.page).toHaveURL(/running-status/i);
    await this.expect(this.runStatusPage.trainInput).toBeVisible();
});

When('I enter invalid train row {int} from Excel sheet {string} and click Check Live Status', async function (rowNum, sheetName) {
    const rows = await ExcelReader.readSheet(RUN_EXCEL, sheetName);
    const row = rows[rowNum - 1];
    this.expect(row).toBeDefined();
    await this.runStatusPage.submitInvalidTrain(row.value);
});

When('I check non-existent train {string} from JSON', async function (jsonKey) {
    const trainQuery = getRunStatusData()[jsonKey];
    await this.runStatusPage.submitInvalidTrain(trainQuery);
});

Then('it should redirect back to the Running Status search page', async function () {
    await this.expect(this.page).toHaveURL(/running-status/i);
});

Then('the status should load with only valid running days shown', async function () {
    const pillCount = await this.runStatusPage.startDatePills.count();
    this.expect(pillCount).toBeGreaterThan(0);
});

Then('no far future start date option should be available', async function () {
    const farFuture = this.page.locator("button:has-text('Next Week'), button:has-text('Next Month')");
    this.expect(await farFuture.count()).toBe(0);
});

When('I check live status from Excel DataTable cells', { timeout: 300000 }, async function (dataTable) {
    const entries = dataTable.hashes();
    this.runStatusDataTableResults = [];

    for (let i = 0; i < entries.length; i++) {
        const { fileName, sheetName, cell } = entries[i];
        const { record } = await ExcelReader.readRowByCellRef(fileName, sheetName, cell);
        const trainValue = record.value || record.trainValid;
        this.expect(trainValue).toBeTruthy();

        if (i > 0) {
            await this.runStatusPage.openRunningStatusPage();
        }
        await this.runStatusPage.searchAndOpenLiveStatus(trainValue);
        await this.expect(this.page).toHaveURL(/\d{5}|running-status/i);
        this.runStatusDataTableResults.push(trainValue);
    }
});

Then('live running status should load for all Excel DataTable cells', async function () {
    this.expect(this.runStatusDataTableResults?.length).toBeGreaterThan(0);
});

When('I validate invalid train inputs from Excel DataTable cells', { timeout: 300000 }, async function (dataTable) {
    const entries = dataTable.hashes();
    this.invalidRunChecksPassed = 0;

    for (let i = 0; i < entries.length; i++) {
        const { fileName, sheetName, cell } = entries[i];
        const { record } = await ExcelReader.readRowByCellRef(fileName, sheetName, cell);
        const invalidValue = record.value || record.trainInvalid;

        if (i > 0) {
            await this.runStatusPage.openRunningStatusPage();
        }
        await this.runStatusPage.submitInvalidTrain(invalidValue);
        await this.expect(this.page).toHaveURL(/running-status/i);
        this.invalidRunChecksPassed += 1;
    }
});

Then('all Excel DataTable invalid train checks should remain on search page', async function () {
    this.expect(this.invalidRunChecksPassed).toBeGreaterThan(0);
});
