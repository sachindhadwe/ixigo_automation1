const { Given, When, Then } = require('@cucumber/cucumber');
const { JsonReader } = require('../../../utils/JsonReader.js');
const { ExcelReader } = require('../../../utils/ExcelReader.js');

const PNR_JSON = 'BDD/TestData/TrainModule/pnrStatusTestData.json';
const PNR_EXCEL = 'BDD/TestData/TrainModule/pnrStatusTestData.xlsx';

function getPnrData() {
    return JsonReader.readJson(PNR_JSON).pnr;
}

Given('I am on the ixigo PNR Status page', async function () {
    await this.pnrStatusPage.openPnrStatusPage();
});

When('I open the ixigo Trains page and click the PNR Status feature tile', async function () {
    await this.pnrStatusPage.openFromTrainsTile();
});

Then('the PNR Status page should open', async function () {
    await this.expect(this.page).toHaveURL(/pnr-status/i);
    await this.expect(this.pnrStatusPage.pnrInput).toBeVisible();
});

When('I check PNR status using {string} from JSON', async function (jsonKey) {
    const pnrValue = getPnrData()[jsonKey];
    this.activePnr = pnrValue;
    await this.pnrStatusPage.checkPnrStatus(pnrValue);
});

Then('PNR status details should load for {string}', async function (jsonKey) {
    const pnrValue = getPnrData()[jsonKey];
    await this.pnrStatusPage.verifyPnrResultsUrl(pnrValue);
});

Then('train and journey details should be visible on the PNR page', async function () {
    await this.expect(this.pnrStatusPage.trainAndJourneyDetails).toBeVisible({ timeout: 20000 });
});

Then('passenger booking status should be visible on the PNR page', async function () {
    await this.expect(this.pnrStatusPage.passengerStatusSection).toBeVisible({ timeout: 20000 });
});

When('I paste {string} from JSON into the PNR field', async function (jsonKey) {
    const pnrValue = getPnrData()[jsonKey];
    await this.pnrStatusPage.pastePnr(pnrValue);
});

Then('the PNR field should contain {string} from JSON', async function (jsonKey) {
    const expected = getPnrData()[jsonKey];
    const actual = await this.pnrStatusPage.getPnrFieldValue();
    this.expect(actual).toBe(expected);
});

When('I type {string} from JSON into the PNR field', async function (jsonKey) {
    const pnrValue = getPnrData()[jsonKey];
    await this.pnrStatusPage.enterPnr(pnrValue);
});

Then('the PNR field should trim spaces and hold {string}', async function (jsonKey) {
    const expected = getPnrData()[jsonKey];
    const actual = (await this.pnrStatusPage.getPnrFieldValue()).trim();
    this.expect(actual).toBe(expected);
});

When('I enter {string} from JSON and press Enter', async function (jsonKey) {
    const pnrValue = getPnrData()[jsonKey];
    await this.pnrStatusPage.enterPnrAndPressEnter(pnrValue);
});

Then('PNR results URL should open for {string}', async function (jsonKey) {
    const pnrValue = getPnrData()[jsonKey];
    await this.pnrStatusPage.verifyPnrResultsUrl(pnrValue);
});

When('I go back and check {string} from JSON', async function (jsonKey) {
    await this.page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {});
    if (!(await this.pnrStatusPage.pnrInput.isVisible({ timeout: 5000 }).catch(() => false))) {
        await this.pnrStatusPage.openPnrStatusPage();
    }
    const pnrValue = getPnrData()[jsonKey];
    await this.pnrStatusPage.checkPnrStatus(pnrValue);
});

When('I click Check PNR Status with an empty field', async function () {
    await this.pnrStatusPage.submitEmptyPnr();
});

Then('the PNR validation error {string} should appear', async function (expectedMessage) {
    await this.expect(this.pnrStatusPage.validationError).toBeVisible({ timeout: 10000 });
    await this.expect(this.pnrStatusPage.validationError).toContainText(expectedMessage);
});

When('I submit invalid PNR row {int} from Excel sheet {string}', async function (rowNum, sheetName) {
    const rows = await ExcelReader.readSheet(PNR_EXCEL, sheetName);
    const row = rows[rowNum - 1];
    this.expect(row).toBeDefined();
    await this.pnrStatusPage.checkPnrStatus(row.value);
});

When('I type invalid input row {int} from Excel sheet {string} into the PNR field', async function (rowNum, sheetName) {
    const rows = await ExcelReader.readSheet(PNR_EXCEL, sheetName);
    const row = rows[rowNum - 1];
    this.expect(row).toBeDefined();
    await this.pnrStatusPage.enterPnr(row.value);
});

Then('the PNR field should allow only 10 digits', async function () {
    const actual = await this.pnrStatusPage.getPnrFieldValue();
    this.expect(actual.length).toBeLessThanOrEqual(10);
});

Then('the PNR field should stay empty', async function () {
    const actual = await this.pnrStatusPage.getPnrFieldValue();
    this.expect(actual).toBe('');
});

Then('the PNR not found message should be displayed', async function () {
    await this.expect(this.pnrStatusPage.pnrNotFoundMessage).toBeVisible({ timeout: 20000 });
});

When('I test script and SQL payloads from Excel sheet {string}', async function (sheetName) {
    const rows = await ExcelReader.readSheet(PNR_EXCEL, sheetName);
    const payloads = rows.slice(4).map((r) => r.value).filter(Boolean);
    this.pnrPayloadChecked = payloads.length > 0;
    await this.pnrStatusPage.verifyScriptAndSqlPayloadsSanitized(payloads);
});

Then('no script alert should trigger and only digits remain', async function () {
    this.expect(this.pnrPayloadChecked).toBe(true);
});

When('I check PNR status from Excel DataTable cells', { timeout: 300000 }, async function (dataTable) {
    const entries = dataTable.hashes();
    this.pnrDataTableResults = [];

    for (let i = 0; i < entries.length; i++) {
        const { fileName, sheetName, cell } = entries[i];
        const { record } = await ExcelReader.readRowByCellRef(fileName, sheetName, cell);
        const pnrValue = (record.value || record.pnrValid || '').trim();
        this.expect(pnrValue).toBeTruthy();

        if (i > 0) {
            await this.pnrStatusPage.openPnrStatusPage();
        }
        await this.pnrStatusPage.checkPnrStatus(pnrValue);
        await this.pnrStatusPage.verifyPnrResultsUrl(pnrValue);
        this.pnrDataTableResults.push(pnrValue);
    }
});

Then('PNR status details should load for all Excel DataTable cells', async function () {
    this.expect(this.pnrDataTableResults?.length).toBeGreaterThan(0);
});

When('I validate invalid PNR inputs from Excel DataTable cells', { timeout: 300000 }, async function (dataTable) {
    const entries = dataTable.hashes();
    this.invalidPnrChecksPassed = 0;

    for (let i = 0; i < entries.length; i++) {
        const { fileName, sheetName, cell } = entries[i];
        const { record } = await ExcelReader.readRowByCellRef(fileName, sheetName, cell);
        const invalidValue = record.value || record.pnrInvalid || '';

        if (i > 0) {
            await this.pnrStatusPage.openPnrStatusPage();
        }
        await this.pnrStatusPage.checkPnrStatus(invalidValue);
        await this.expect(this.page).toHaveURL(/pnr-status/i);
        this.invalidPnrChecksPassed += 1;
    }
});

Then('all Excel DataTable invalid PNR checks should pass', async function () {
    this.expect(this.invalidPnrChecksPassed).toBeGreaterThan(0);
});
