const { Given, When, Then } = require('@cucumber/cucumber');
const { OffersPageActions } = require('../../../tests/PageActions/OffersPageActions.spec.js');
const {
    loadFlightModuleJson,
    loadFlightModuleExcelSheet,
    loadFlightModuleExcelConfig,
} = require('../../../tests/PageActions/Flight_module/FlightModuleHelpers.spec.js');

const OFFERS_JSON = 'offersData.json';
const OFFERS_XLSX = 'offersData.xlsx';

function getOffersData(world) {
    if (!world.offersTestData) {
        world.offersTestData = loadFlightModuleJson(OFFERS_JSON);
    }
    return world.offersTestData;
}

Given('the user is on the ixigo Offers page', async function () {
    const data = getOffersData(this);
    this.offersPage = new OffersPageActions(this.page, this.expect);
    await this.offersPage.openOffersPage(data.urls.offersUrl);
});

Then('the Offers page title should match the expected title from Excel test data', async function () {
    const config = await loadFlightModuleExcelConfig(OFFERS_XLSX, 'Config');
    await this.expect(this.page).toHaveTitle(config.offersTitle);
});

When('the user clicks the Home breadcrumb on the Offers page', async function () {
    await this.offersPage.clickBreadcrumbHome();
});

Then('the browser should return to the ixigo home page', async function () {
    const data = getOffersData(this);
    await this.expect(this.page).toHaveURL(new RegExp(data.expected.homeUrlRegex, 'i'));
});

Then('clicking each offer category tab from Excel sheet {string} should update the URL', async function (sheetName) {
    const tabs = await loadFlightModuleExcelSheet(OFFERS_XLSX, sheetName);
    this.expect(tabs.length).toBeGreaterThan(0);

    for (const tab of tabs) {
        await this.offersPage.selectCategoryTab(tab.tabName);
        await this.expect(this.page).toHaveURL(new RegExp(tab.expectedUrlRegex, 'i'));
    }
});

Then('the following Offers filters from the data table should be visible:', async function (dataTable) {
    const rows = dataTable.hashes();
    for (const row of rows) {
        const name = row.filterName;
        let locator;
        if (name === 'Domestic') {
            locator = this.offersPage.domesticFilterButton;
        } else if (name === 'International') {
            locator = this.offersPage.internationalFilterButton;
        } else {
            locator = this.page
                .locator(`input[id="${name}"], label:has-text("${name}"), div[role="button"]:has-text("${name}")`)
                .first();
        }
        await this.offersPage.scrollToElement(locator);
        await this.expect(locator).toBeVisible();
    }
});

When('the user clicks the Flight Booking footer link on the Offers page', async function () {
    const footerLink = this.page
        .locator("footer a[href*='/flights'], a[href='/flights']:has-text('Flight Booking'), a:has-text('Flight Booking')")
        .first();
    await this.offersPage.scrollToElement(footerLink);
    await footerLink.click();
    await this.page.waitForURL(/\/flights/i, { waitUntil: 'domcontentloaded', timeout: 30000 });
});

Then('the browser should navigate to the ixigo Flights page', async function () {
    const data = getOffersData(this);
    await this.expect(this.page).toHaveURL(new RegExp(data.expected.flightsUrlRegex, 'i'));
});

When('the user opens invalid offer slugs from the data table:', async function (dataTable) {
    const data = getOffersData(this);
    const rows = dataTable.hashes();
    this.invalidOfferResults = [];

    for (const row of rows) {
        const targetUrl = `${data.urls.offersUrl}/${row.invalidSlug}`;
        const response = await this.page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
        await this.page.waitForTimeout(800);
        const status = response ? response.status() : 200;
        const currentUrl = this.page.url();
        const bodyText = (await this.page.locator('body').innerText()).trim();

        this.invalidOfferResults.push({
            invalidSlug: row.invalidSlug,
            status,
            currentUrl,
            bodyLength: bodyText.length,
        });
    }
});

Then('each invalid offer URL should redirect safely to Offers with rendered content', async function () {
    const data = getOffersData(this);
    const offersRegex = new RegExp(data.expected.offersUrlRegex, 'i');
    this.expect(this.invalidOfferResults.length).toBeGreaterThan(0);

    for (const res of this.invalidOfferResults) {
        this.expect(res.status).toBeLessThan(500);
        this.expect(res.currentUrl).toMatch(offersRegex);
        this.expect(res.bodyLength).toBeGreaterThan(0);
    }
});
