const { BaseClass } = require('../../BaseLibrary/BaseClass.spec.js');

class FlightTrackerPageObject extends BaseClass {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);

        this.popupIframe = this.page.locator("xpath=//iframe[@id='wiz-iframe-intent']");
        this.popupCloseButton = this.page.frameLocator('#wiz-iframe-intent').locator("xpath=//button[@id='closeButton']");

        this.searchButton = this.page.locator("button:has-text('Search')").first();
        this.visibleFormInputs = this.page.locator("main input:visible, form input:visible");
    }

    getTabLocator(tabName) {
        return this.page
            .locator(`[role="tab"]:has-text("${tabName}"), button:has-text("${tabName}"), div[class*="cursor-pointer"]:has-text("${tabName}")`)
            .first();
    }

    getTopNavVerticalLink(verticalName) {
        return this.page
            .locator(`header a:has-text("${verticalName}"), nav a:has-text("${verticalName}")`)
            .first();
    }

    getAirlineOrQuickLink(linkText) {
        return this.page.getByRole('link', { name: new RegExp(linkText, 'i') }).first();
    }
}

module.exports = { FlightTrackerPageObject };
