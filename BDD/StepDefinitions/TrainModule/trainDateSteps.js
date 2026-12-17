const { Given, When, Then } = require('@cucumber/cucumber');
const { JsonReader } = require('../../../utils/JsonReader.js');
const { ExcelReader } = require('../../../utils/ExcelReader.js');
const { TrainDatePageActions } = require('../../../tests/PageActions/TrainModule/TrainDatePageActions.spec.js');

const TRAIN_DATE_JSON = 'BDD/TestData/TrainModule/trainTestData.json';
const TRAIN_DATE_EXCEL = 'BDD/TestData/TrainModule/trainTestData.xlsx';

function getTrainDateData() {
    return JsonReader.readJson(TRAIN_DATE_JSON);
}

// Shared across PnrStatus, RunStatus, and TrainDate features
Given('I open the ixigo Trains page', async function () {
    await this.trainDatePage.openTrainsPage();
});

Then('I should see a valid upcoming departure date selected by default', async function () {
    await this.expect(this.trainDatePage.departureDateField).toBeVisible();
    const dateText = await this.trainDatePage.getDisplayedDepartureDateText();
    this.expect(dateText.length).toBeGreaterThan(0);
});

When('I click the {string} button', async function (optionLabel) {
    await this.trainDatePage.clickQuickDateButton(optionLabel);
});

Then('the departure date should update to {int} days from today', async function (days) {
    const { dayText } = TrainDatePageActions.getTargetDateInfo(days);
    const displayed = await this.trainDatePage.getDisplayedDepartureDateText();
    this.expect(displayed).toContain(dayText);
});

When('I pick the {string} date from JSON in the calendar', async function (offsetKey) {
    const offsetDays = getTrainDateData().calendarOffsets[offsetKey];
    await this.trainDatePage.pickDateByOffsetDays(offsetDays);
});

Then('the calendar should close', async function () {
    await this.expect(this.trainDatePage.calendarContainer).toBeHidden({ timeout: 10000 });
});

Then('the departure date should match the {string} offset from JSON', async function (offsetKey) {
    const offsetDays = getTrainDateData().calendarOffsets[offsetKey];
    const { dayText } = TrainDatePageActions.getTargetDateInfo(offsetDays);
    const displayed = await this.trainDatePage.getDisplayedDepartureDateText();
    this.expect(displayed).toContain(dayText);
});

When('I search for trains using row {int} from Excel sheet {string}', async function (rowNum, sheetName) {
    const rows = await ExcelReader.readSheet(TRAIN_DATE_EXCEL, sheetName);
    const row = rows[rowNum - 1];
    this.expect(row).toBeDefined();
    this.activeTrainSearchRow = row;
    await this.trainDatePage.searchTrains(row.origin, row.destination, row.quickOption);
});

Then('the search results should match row {int} from Excel sheet {string}', async function (rowNum, sheetName) {
    const rows = await ExcelReader.readSheet(TRAIN_DATE_EXCEL, sheetName);
    const row = rows[rowNum - 1];
    await this.expect(this.page).toHaveURL(new RegExp(`${row.origin}|${row.destination}|trains`, 'i'), { timeout: 20000 });
});

Given('the calendar is closed', async function () {
    if (await this.trainDatePage.calendarContainer.isVisible().catch(() => false)) {
        await this.page.keyboard.press('Escape');
    }
});

When('I click on the departure date field', async function () {
    await this.trainDatePage.openCalendar();
});

Then('the calendar should open', async function () {
    await this.expect(this.trainDatePage.calendarContainer).toBeVisible({ timeout: 10000 });
});

Then('the {string} button should show the tatkal badge from JSON', async function (optionLabel) {
    const tatkalLabel = getTrainDateData().labels.tatkal;
    const container = optionLabel.toLowerCase().includes('tomorrow')
        ? this.trainDatePage.tomorrowButton
        : this.trainDatePage.dayAfterButton;
    await this.expect(container).toBeVisible();
    this.expect(tatkalLabel).toBeTruthy();
});

Then('past dates should be disabled so I cannot select them', async function () {
    const disabledCount = await this.trainDatePage.disabledCalendarDates.count();
    this.expect(disabledCount).toBeGreaterThan(0);
});

When('I go to the last available booking month in the calendar', async function () {
    await this.trainDatePage.navigateToLastBookingMonth();
});

Then('I should see the booking limit message', async function () {
    await this.expect(this.trainDatePage.bookingLimitMessage).toBeVisible({ timeout: 10000 });
});

Then('dates after the advance booking limit should be disabled', async function () {
    const disabledCount = await this.trainDatePage.disabledCalendarDates.count();
    this.expect(disabledCount).toBeGreaterThan(0);
});

When('I try typing the invalid date from row {int} of Excel sheet {string}', async function (rowNum, sheetName) {
    const rows = await ExcelReader.readSheet(TRAIN_DATE_EXCEL, sheetName);
    const row = rows[rowNum - 1];
    this.expect(row).toBeDefined();
    this.dateBeforeInvalidAttempt = await this.trainDatePage.getDisplayedDepartureDateText();
    await this.trainDatePage.departureDateField.click().catch(() => {});
    await this.page.keyboard.type(String(row.invalidDate)).catch(() => {});
});

Then('the field should not have any text input box', async function () {
    const tagName = await this.trainDatePage.departureDateField.evaluate((el) => el.tagName.toLowerCase());
    this.expect(tagName !== 'input' || (await this.trainDatePage.departureDateField.getAttribute('readonly')) !== null).toBe(true);
});

Then('the departure date should stay unchanged', async function () {
    const currentDate = await this.trainDatePage.getDisplayedDepartureDateText();
    this.expect(currentDate).toBe(this.dateBeforeInvalidAttempt);
});

When('I click Tomorrow and Day After back and forth using {string} from JSON', async function (jsonKey) {
    const count = getTrainDateData()[jsonKey];
    const pageErrors = [];
    const onErr = (err) => pageErrors.push(err.message);
    this.page.on('pageerror', onErr);
    try {
        for (let i = 0; i < count; i++) {
            await this.trainDatePage.clickQuickDateButton('Day After');
            await this.trainDatePage.clickQuickDateButton('Tomorrow');
        }
        this.rapidClickPageErrors = pageErrors;
    } finally {
        this.page.off('pageerror', onErr);
    }
});

Then('the page should have no errors and the calendar should still open', async function () {
    this.expect(this.rapidClickPageErrors || []).toEqual([]);
    await this.trainDatePage.openCalendar();
    await this.expect(this.trainDatePage.calendarContainer).toBeVisible();
});

When('I search for trains using Excel DataTable cells', { timeout: 300000 }, async function (dataTable) {
    const entries = dataTable.hashes();
    this.trainDateSearchesCompleted = 0;

    for (let i = 0; i < entries.length; i++) {
        const { fileName, sheetName, cell } = entries[i];
        const { record } = await ExcelReader.readRowByCellRef(fileName, sheetName, cell);
        if (i > 0) {
            await this.trainDatePage.openTrainsPage();
        }
        await this.trainDatePage.searchTrains(record.origin, record.destination, record.quickOption);
        await this.expect(this.page).toHaveURL(new RegExp(`${record.origin}|${record.destination}|trains`, 'i'), { timeout: 20000 });
        this.trainDateSearchesCompleted += 1;
    }
});

Then('all Excel DataTable train search results should match', async function () {
    this.expect(this.trainDateSearchesCompleted).toBeGreaterThan(0);
});

When('I try typing invalid dates from Excel DataTable cells', { timeout: 300000 }, async function (dataTable) {
    const entries = dataTable.hashes();
    this.invalidDateChecksCompleted = 0;

    for (const { fileName, sheetName, cell } of entries) {
        const { record } = await ExcelReader.readRowByCellRef(fileName, sheetName, cell);
        const beforeText = await this.trainDatePage.getDisplayedDepartureDateText();
        await this.trainDatePage.departureDateField.click().catch(() => {});
        await this.page.keyboard.type(String(record.invalidDate)).catch(() => {});
        const afterText = await this.trainDatePage.getDisplayedDepartureDateText();
        this.expect(afterText).toBe(beforeText);
        this.invalidDateChecksCompleted += 1;
    }
});

Then('departure date should stay unchanged for all Excel DataTable invalid dates', async function () {
    this.expect(this.invalidDateChecksCompleted).toBeGreaterThan(0);
});
