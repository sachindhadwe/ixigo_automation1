const { Given, When, Then } = require('@cucumber/cucumber');
const { GroupBookingPageActions } = require('../../../tests/PageActions/GroupBookingPageActions.spec.js');
const {
    loadFlightModuleJson,
    loadFlightModuleExcelSheet,
    loadFlightModuleExcelConfig,
    checkPageIntegrity,
} = require('../../../tests/PageActions/Flight_module/FlightModuleHelpers.spec.js');

const GROUP_BOOKING_JSON = 'groupBookingData.json';
const GROUP_BOOKING_XLSX = 'groupBookingData.xlsx';
const GROUP_URL_PATTERN = /(\/support\/group|rocket\.ixigo\.com\/group)/i;

function getGroupData(world) {
    if (!world.groupBookingData) {
        world.groupBookingData = loadFlightModuleJson(GROUP_BOOKING_JSON);
    }
    return world.groupBookingData;
}

function getTargetPage(world) {
    return world.activeGroupPage && !world.activeGroupPage.isClosed()
        ? world.activeGroupPage
        : world.page;
}

async function openAndVerifyGroupSource(world, source, expectedTitle) {
    const data = getGroupData(world);
    const targetUrl = `${data.urls.groupBookingBaseUrl}?p=${encodeURIComponent(source)}`;
    const groupActions = new GroupBookingPageActions(world.page, world.expect);
    const response = await groupActions.openGroupBookingPage(targetUrl);

    if (response) {
        world.expect(response.status()).toBeLessThan(500);
    }
    await world.expect(world.page).toHaveTitle(expectedTitle);
    const bodyText = (await world.page.locator('body').innerText()).trim();
    world.expect(bodyText.length).toBeGreaterThan(0);
}

Given('the user is on the ixigo Flights page', async function () {
    const data = getGroupData(this);
    this.groupBookingPage = new GroupBookingPageActions(this.page, this.expect);
    await this.groupBookingPage.launchBrowserAndGotoURL(data.urls.flightsUrl);
    await this.groupBookingPage.waitForHomePageLoad();
});

Given('the Group Booking link is visible', async function () {
    await this.expect(this.groupBookingPage.groupBookingLink).toBeVisible();
});

Then('the Group Booking link should match the source parameter from JSON test data', async function () {
    const data = getGroupData(this);
    await this.expect(this.groupBookingPage.groupBookingLink).toBeVisible();
    const href = await this.groupBookingPage.groupBookingLink.getAttribute('href');
    this.expect(href).toContain(data.expected.sourceParam);
});

When('the user clicks on the Group Booking link', async function () {
    const { activePage, openedNewTab } = await this.groupBookingPage.clickGroupBooking();
    this.activeGroupPage = activePage;
    this.openedNewTab = openedNewTab;
});

Then('the user should be navigated to the Group Booking URL', async function () {
    const targetPage = getTargetPage(this);
    await targetPage.waitForURL(GROUP_URL_PATTERN, { timeout: 30000 });
    await this.expect(targetPage).toHaveURL(GROUP_URL_PATTERN);
});

Then('the Group Booking page title should match the expected title from Excel test data', async function () {
    const config = await loadFlightModuleExcelConfig(GROUP_BOOKING_XLSX, 'Config');
    const targetPage = getTargetPage(this);
    await targetPage.waitForLoadState('domcontentloaded').catch(() => {});
    await this.expect(targetPage).toHaveTitle(config.expectedTitle);
});

When('the user monitors page errors and clicks on the Group Booking link', async function () {
    this.pageErrors = [];
    this.page.on('pageerror', (err) => this.pageErrors.push(err.message));
    this.context.on('page', (newPage) => {
        newPage.on('pageerror', (err) => this.pageErrors.push(err.message));
    });

    const { activePage, openedNewTab } = await this.groupBookingPage.clickGroupBooking();
    this.activeGroupPage = activePage;
    this.openedNewTab = openedNewTab;
});

Then('the Group Booking page should have no broken images, no horizontal overflow, and no page errors', async function () {
    const targetPage = getTargetPage(this);
    const { brokenImages, hasHorizontalOverflow } = await checkPageIntegrity(targetPage);
    this.expect(this.pageErrors || []).toEqual([]);
    this.expect(brokenImages).toBe(0);
    this.expect(hasHorizontalOverflow).toBe(false);
});

When('the user navigates back in the browser', async function () {
    const targetPage = getTargetPage(this);
    this.backNavResult = await targetPage.goBack({ waitUntil: 'domcontentloaded' }).catch(() => null);
});

Then('the user should return to the Flights page with the Search button visible', async function () {
    const data = getGroupData(this);
    if (this.openedNewTab && this.backNavResult === null) {
        await this.page.bringToFront();
    }
    const flightsRegex = new RegExp(data.expected.flightsUrlRegex, 'i');
    await this.expect(this.page).toHaveURL(flightsRegex);
    await this.expect(this.page.locator("xpath=//button[text()='Search']").first()).toBeVisible({ timeout: 15000 });
});

When('the user clicks on the ixigo logo', async function () {
    if (!this.groupBookingPage) {
        this.groupBookingPage = new GroupBookingPageActions(this.page, this.expect);
    }
    await this.groupBookingPage.clickHeaderIxigoLogo();
});

Then('the user should be redirected to the ixigo home page', async function () {
    const data = getGroupData(this);
    await this.expect(this.page).toHaveURL(new RegExp(data.expected.homeUrlRegex, 'i'));
});

When('the user Ctrl + Clicks on the Group Booking link', async function () {
    const { activePage, openedNewTab } = await this.groupBookingPage.clickGroupBooking({
        modifiers: ['Control'],
    });
    this.activeGroupPage = activePage;
    this.openedNewTab = openedNewTab;
});

Then('the Group Booking page should open in a new tab while Flights stays open in the original tab', async function () {
    const data = getGroupData(this);
    this.expect(this.openedNewTab).toBe(true);
    await this.activeGroupPage.waitForURL(GROUP_URL_PATTERN, { timeout: 30000 });
    await this.expect(this.activeGroupPage).toHaveURL(GROUP_URL_PATTERN);
    await this.expect(this.page).toHaveURL(new RegExp(data.expected.flightsUrlRegex, 'i'));
});

Given('the user opens the ixigo Flights page using mobile viewport from JSON test data', async function () {
    const data = getGroupData(this);
    const { width, height } = data.mobileViewport;

    await this.page?.close().catch(() => {});
    await this.context?.close().catch(() => {});

    this.context = await this.browser.newContext({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
        userAgent:
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    });
    this.page = await this.context.newPage();
    this.page.setDefaultNavigationTimeout(60000);
    this.groupBookingPage = new GroupBookingPageActions(this.page, this.expect);
    this.mobileFlightsUrl = data.urls.flightsUrl;
});

When('the user taps on the Group Booking link in mobile view', async function () {
    const data = getGroupData(this);
    const { activePage, openedNewTab } = await this.groupBookingPage.openMobileFlightsAndTapGroupBooking(
        this.mobileFlightsUrl || data.urls.flightsUrl
    );
    this.activeGroupPage = activePage;
    this.openedNewTab = openedNewTab;
});

Then('the Group Booking page should have no broken images or horizontal overflow', async function () {
    const targetPage = getTargetPage(this);
    const { brokenImages, hasHorizontalOverflow } = await checkPageIntegrity(targetPage);
    this.expect(brokenImages).toBe(0);
    this.expect(hasHorizontalOverflow).toBe(false);
});

When('the user goes offline and attempts to open Group Booking', async function () {
    this.offlineNavigationFailed = false;
    await this.context.setOffline(true);
    try {
        const { activePage, openedNewTab } = await this.groupBookingPage.clickGroupBooking();
        this.activeGroupPage = activePage;
        this.openedNewTab = openedNewTab;
        const bodyText = await activePage.locator('body').innerText().catch(() => '');
        if (/ERR_INTERNET_DISCONNECTED|No internet|offline/i.test(bodyText)) {
            this.offlineNavigationFailed = true;
        }
    } catch {
        this.offlineNavigationFailed = true;
    }
});

Then('the navigation should fail while offline', async function () {
    const targetPage = getTargetPage(this);
    const bodyText = await targetPage.locator('body').innerText().catch(() => '');
    const failed =
        this.offlineNavigationFailed ||
        /ERR_INTERNET_DISCONNECTED|No internet|offline/i.test(bodyText) ||
        !GROUP_URL_PATTERN.test(targetPage.url());
    this.expect(failed).toBe(true);
});

Then(
    'when the user goes back online, reloads the Flights page, and clicks on the Group Booking link, the user should be navigated to the Group Booking URL',
    async function () {
        const data = getGroupData(this);
        await this.context.setOffline(false);
        await this.page.goto(data.urls.flightsUrl, { waitUntil: 'domcontentloaded' });
        await this.groupBookingPage.waitForHomePageLoad();
        const { activePage, openedNewTab } = await this.groupBookingPage.clickGroupBooking();
        this.activeGroupPage = activePage;
        this.openedNewTab = openedNewTab;
        await activePage.waitForURL(GROUP_URL_PATTERN, { timeout: 30000 });
        await this.expect(activePage).toHaveURL(GROUP_URL_PATTERN);
    }
);

When('the user validates all source parameters from Excel sheet {string}', async function (sheetName) {
    const rows = await loadFlightModuleExcelSheet(GROUP_BOOKING_XLSX, sheetName);
    this.expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
        await openAndVerifyGroupSource(this, row.source, row.expectedTitle);
    }
});

When('the user validates all source parameters from JSON test data', async function () {
    const data = getGroupData(this);
    this.expect(data.sourceTestCases.length).toBeGreaterThan(0);
    for (const item of data.sourceTestCases) {
        await openAndVerifyGroupSource(this, item.source, item.expectedTitle);
    }
});

Then('opening Group Booking for each source in the data table should show title {string}:', async function (expectedTitle, dataTable) {
    const rows = dataTable.hashes();
    for (const row of rows) {
        await openAndVerifyGroupSource(this, row.source, expectedTitle);
    }
});

Then('the Group Booking page should load cleanly for all mobile viewports in the data table:', async function (dataTable) {
    const data = getGroupData(this);
    const viewports = dataTable.hashes();

    for (const vp of viewports) {
        const width = Number.parseInt(vp.width, 10);
        const height = Number.parseInt(vp.height, 10);
        await this.page.setViewportSize({ width, height });
        const groupActions = new GroupBookingPageActions(this.page, this.expect);
        await groupActions.openGroupBookingPage(data.urls.groupBookingUrl);
        const { brokenImages, hasHorizontalOverflow } = await checkPageIntegrity(this.page);
        this.expect(brokenImages).toBe(0);
        this.expect(hasHorizontalOverflow).toBe(false);
    }
});

When('the user opens Group Booking with invalid source parameters from the data table:', async function (dataTable) {
    const data = getGroupData(this);
    const rows = dataTable.hashes();
    this.invalidSourceResults = [];

    for (const row of rows) {
        const targetUrl = `${data.urls.groupBookingBaseUrl}?p=${encodeURIComponent(row.invalidSource)}`;
        const response = await this.page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
        const status = response ? response.status() : 200;
        const bodyText = (await this.page.locator('body').innerText()).trim();
        this.invalidSourceResults.push({
            invalidSource: row.invalidSource,
            status,
            bodyLength: bodyText.length,
        });
    }
});

Then('every invalid source entry should still load rendered content without server errors', async function () {
    this.expect(this.invalidSourceResults.length).toBeGreaterThan(0);
    for (const result of this.invalidSourceResults) {
        this.expect(result.status).toBeLessThan(500);
        this.expect(result.bodyLength).toBeGreaterThan(0);
    }
});
