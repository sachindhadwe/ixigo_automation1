const { FlightSearchPageObject } = require('../FlightSearch/FlightSearchPageObject.spec.js');

class SpecialFarePageObject extends FlightSearchPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);

        this.specialFareContainer = this.page.locator("div:has(> div:has-text('Special Fares'))").first();
    }

    getSpecialFareOption(fareName) {
        return this.page
            .locator(
                `button:has-text("${fareName}"), label:has-text("${fareName}"), [role="radio"]:has-text("${fareName}"), div[role="button"]:has-text("${fareName}"), div[class*="cursor-pointer"]:has-text("${fareName}")`
            )
            .filter({ hasText: new RegExp(`^\\s*${fareName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i') })
            .first();
    }

    getInfantOptionButton(infantCount) {
        return this.page
            .locator('div.flex.flex-col:has(> div > p:text-is("Infants"))')
            .first()
            .locator(`button[data-testid="${infantCount}"]`);
    }
}

module.exports = { SpecialFarePageObject };
