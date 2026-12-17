const { FlightTrackerPageObject } = require('../../PageObjects/Flight_module/FlightTrackerPageObject.spec.js');

class FlightTrackerPageActions extends FlightTrackerPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    async registerPopupHandler() {
        await this.page.addLocatorHandler(this.popupIframe, async () => {
            if (await this.popupCloseButton.isVisible().catch(() => false)) {
                await this.popupCloseButton.click().catch(() => {});
            }
        });
    }

    async openFlightStatusPage(url = 'https://www.ixigo.com/flight-status') {
        await this.registerPopupHandler();
        await this.launchBrowserAndGotoURL(url);
        await this.searchButton.waitFor({ state: 'visible', timeout: 25000 });
    }

    async switchTab(tabName) {
        const tab = this.getTabLocator(tabName);
        await this.scrollToElement(tab);
        await tab.click();
        await this.page.waitForTimeout(400);
    }

    async getVisibleInputCount() {
        return await this.visibleFormInputs.count();
    }

    async getVisibleInputValues() {
        const count = await this.visibleFormInputs.count();
        const values = [];
        for (let i = 0; i < count; i++) {
            values.push(await this.visibleFormInputs.nth(i).inputValue().catch(() => ''));
        }
        return values;
    }

    async clickSearch() {
        await this.scrollToElement(this.searchButton);
        await this.searchButton.click();
        await this.page.waitForTimeout(600);
    }

    async attemptRouteSearchWithDeparture(departureText) {
        await this.switchTab('Route');
        const firstInput = this.visibleFormInputs.first();
        await firstInput.waitFor({ state: 'visible', timeout: 10000 });
        await firstInput.click();
        await firstInput.fill('');
        await firstInput.fill(departureText);
        await this.clickSearch();
    }

    async clickLinkAndVerifyUrl(linkText, expectedUrlRegex, returnUrl) {
        const link = this.getAirlineOrQuickLink(linkText);
        await this.scrollToElement(link);
        const [newPage] = await Promise.all([
            this.page.context().waitForEvent('page', { timeout: 8000 }).catch(() => null),
            link.click(),
        ]);
        const targetPage = newPage || this.page;
        await targetPage.waitForLoadState('domcontentloaded').catch(() => {});
        await this.expect(targetPage).toHaveURL(expectedUrlRegex, { timeout: 20000 });

        if (newPage) {
            await newPage.close().catch(() => {});
        } else if (returnUrl) {
            await this.openFlightStatusPage(returnUrl);
        }
    }

    async clickTopNavVertical(verticalName) {
        const navLink = this.getTopNavVerticalLink(verticalName);
        await this.scrollToElement(navLink);
        await navLink.click();
        await this.page.waitForLoadState('domcontentloaded').catch(() => {});
    }
}

module.exports = { FlightTrackerPageActions };
