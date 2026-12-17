const { SpecialFarePageObject } = require('../../PageObjects/Flight_module/SpecialFarePageObject.spec.js');

class SpecialFarePageActions extends SpecialFarePageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    async openFlightsSearchPage(url = 'https://www.ixigo.com/flights') {
        await this.launchBrowserAndGotoURL(url);
        await this.page.addLocatorHandler(this.popupIframe, async () => {
            if (await this.popupCloseButton.isVisible().catch(() => false)) {
                await this.popupCloseButton.click().catch(() => {});
            }
        });
        await this.loginButton.waitFor({ state: 'visible', timeout: 25000 });
    }

    async selectSpecialFare(fareName) {
        const option = this.getSpecialFareOption(fareName);
        await this.scrollToElement(option);
        await option.click();
        await this.page.waitForTimeout(300);
        return option;
    }

    async isSpecialFareSelected(fareName) {
        const option = this.getSpecialFareOption(fareName);
        const ariaChecked = await option.getAttribute('aria-checked').catch(() => null);
        const ariaPressed = await option.getAttribute('aria-pressed').catch(() => null);
        const dataState = await option.getAttribute('data-state').catch(() => null);
        const classAttr = (await option.getAttribute('class').catch(() => '')) || '';
        const checkedInput = await option.locator('input:checked').count().catch(() => 0);

        return (
            ariaChecked === 'true' ||
            ariaPressed === 'true' ||
            dataState === 'checked' ||
            dataState === 'active' ||
            checkedInput > 0 ||
            /(border-subbrand|bg-subbrand|selected|active)/i.test(classAttr)
        );
    }

    async isSpecialFareDisabled(fareName) {
        const option = this.getSpecialFareOption(fareName);
        const isDisabled = await option.isDisabled().catch(() => false);
        const ariaDisabled = await option.getAttribute('aria-disabled').catch(() => null);
        const classAttr = (await option.getAttribute('class').catch(() => '')) || '';
        const disabledInput = await option.locator('input[disabled]').count().catch(() => 0);

        return (
            isDisabled ||
            ariaDisabled === 'true' ||
            disabledInput > 0 ||
            /(disabled|cursor-not-allowed|opacity-50|pointer-events-none)/i.test(classAttr)
        );
    }

    async openTravellersAndSelectCounts({ adults = 1, children = 0, infants = 0, cabinClass } = {}) {
        await this.scrollToElement(this.travellersDisplay);
        await this.travellersDisplay.click();
        await this.paxDoneButton.waitFor({ state: 'visible', timeout: 10000 });

        if (adults > 0) {
            await this.page
                .locator('div.flex.flex-col:has(> div > p:text-is("Adults"))')
                .first()
                .locator(`button[data-testid="${adults}"]`)
                .click();
        }
        if (children > 0) {
            await this.page
                .locator('div.flex.flex-col:has(> div > p:text-is("Children"))')
                .first()
                .locator(`button[data-testid="${children}"]`)
                .click();
        }
        if (infants > 0) {
            await this.page
                .locator('div.flex.flex-col:has(> div > p:text-is("Infants"))')
                .first()
                .locator(`button[data-testid="${infants}"]`)
                .click();
        }
        if (cabinClass) {
            await this.page
                .locator('div.flex.gap-10 > div')
                .filter({ hasText: new RegExp(`^${cabinClass}$`) })
                .first()
                .click();
        }
        await this.paxDoneButton.click();
        await this.page.waitForTimeout(300);
    }
}

module.exports = { SpecialFarePageActions };
