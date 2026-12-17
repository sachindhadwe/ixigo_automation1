const { Given, When, Then } = require('@cucumber/cucumber');
const { PlanPageActions } = require('../../../tests/PageActions/PlanPageActions.spec.js');
const {
    loadFlightModuleJson,
    loadFlightModuleExcelSheet,
    loadFlightModuleExcelConfig,
    readFlightModuleExcelCell,
} = require('../../../tests/PageActions/Flight_module/FlightModuleHelpers.spec.js');

const PLAN_TRIP_JSON = 'planTripData.json';
const PLAN_TRIP_XLSX = 'planTripData.xlsx';

function getPlanTripData(world) {
    if (!world.planTripTestData) {
        world.planTripTestData = loadFlightModuleJson(PLAN_TRIP_JSON);
    }
    return world.planTripTestData;
}

Given('the user is on the ixigo Plan page', async function () {
    getPlanTripData(this);
    this.planPage = new PlanPageActions(this.page, this.expect);
    await this.planPage.openPlanPage();
});

Then('the Plan page title should match the expected title from Excel sheet {string}', async function (sheetName) {
    const config = await loadFlightModuleExcelConfig(PLAN_TRIP_XLSX, sheetName);
    await this.expect(this.page).toHaveTitle(config.planTitle);
});

Then('the Create trip with AI and Clear All controls should be visible', async function () {
    const createTripControl = this.page.getByText(/Create trip with AI/i).first();
    await this.expect(createTripControl).toBeVisible();
    await this.expect(this.planPage.clearAllButton).toBeVisible();
});

Then('applying each filter from Excel sheet {string} should display destination cards', async function (sheetName) {
    const filters = await loadFlightModuleExcelSheet(PLAN_TRIP_XLSX, sheetName);
    this.expect(filters.length).toBeGreaterThan(0);

    for (const row of filters) {
        await this.planPage.toggleFilterChip(row.name);
        const cardsCount = await this.planPage.destinationCards.count();
        this.expect(cardsCount).toBeGreaterThan(0);
    }
});

Then('clicking Clear All should keep destination cards visible', async function () {
    await this.planPage.clickClearAllFilters();
    const cardsCount = await this.planPage.destinationCards.count();
    this.expect(cardsCount).toBeGreaterThan(0);
});

Then(
    'applying filters from Excel file {string} using sheets and cells should display destination cards:',
    async function (fileName, dataTable) {
        const rows = dataTable.hashes();
        for (const row of rows) {
            const filterName = await readFlightModuleExcelCell(fileName, row.sheetName, row.cellRef);
            await this.planPage.toggleFilterChip(filterName);
            const cardsCount = await this.planPage.destinationCards.count();
            this.expect(cardsCount).toBeGreaterThan(0);
            await this.planPage.clickClearAllFilters();
        }
    }
);

When('the user clicks the first destination card on the Plan page', async function () {
    await this.planPage.destinationCards.first().waitFor({ state: 'visible', timeout: 15000 });
    await this.planPage.destinationCards.first().click();
    await this.page.waitForURL(/\/plan\/[a-z0-9-]+/i, { waitUntil: 'domcontentloaded', timeout: 30000 });
});

Then('the user should be navigated to the destination plan URL', async function () {
    await this.expect(this.page).toHaveURL(/\/plan\/[a-z0-9-]+/i);
});

async function enterOriginInputs(world, originValues) {
    for (const value of originValues) {
        await world.planPage.scrollToElement(world.planPage.fromFieldTrigger);
        await world.planPage.fromFieldTrigger.click();
        await world.planPage.fromSearchInput.waitFor({ state: 'visible', timeout: 10000 });
        await world.planPage.fromSearchInput.fill('');
        await world.planPage.fromSearchInput.pressSequentially(value, { delay: 30 });
        await world.page.waitForTimeout(300);
        await world.expect(world.planPage.fromSearchInput).toBeVisible();
        await world.planPage.filtersHeading.click().catch(() => {});
    }
}

When('the user enters invalid origin values in the From field from the data table:', async function (dataTable) {
    const values = dataTable.hashes().map((row) => row.invalidOrigin);
    await enterOriginInputs(this, values);
});

When(
    'the user enters invalid origin values from Excel file {string} using sheets and cells:',
    async function (fileName, dataTable) {
        const rows = dataTable.hashes();
        const values = [];
        for (const row of rows) {
            values.push(await readFlightModuleExcelCell(fileName, row.sheetName, row.cellRef));
        }
        await enterOriginInputs(this, values);
    }
);

Then('the Plan page should stay open and responsive', async function () {
    const data = getPlanTripData(this);
    await this.expect(this.page).toHaveURL(new RegExp(data.expected.planUrlRegex, 'i'));
    await this.expect(this.planPage.fromFieldTrigger).toBeVisible();
});

When('the user opens invalid Plan destination slugs from the data table:', async function (dataTable) {
    const data = getPlanTripData(this);
    const rows = dataTable.hashes();
    this.invalidPlanResults = [];

    for (const row of rows) {
        const targetUrl = `${data.urls.planBaseUrl}/${row.invalidSlug}`;
        const response = await this.page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
        await this.page.waitForTimeout(800);
        const status = response ? response.status() : 200;
        const bodyText = (await this.page.locator('body').innerText()).trim();
        this.invalidPlanResults.push({
            invalidSlug: row.invalidSlug,
            status,
            bodyLength: bodyText.length,
        });
    }
});

Then('each invalid Plan URL should load rendered content without server errors', async function () {
    this.expect(this.invalidPlanResults.length).toBeGreaterThan(0);
    for (const res of this.invalidPlanResults) {
        this.expect(res.status).toBeLessThan(500);
        this.expect(res.bodyLength).toBeGreaterThan(0);
    }
});
