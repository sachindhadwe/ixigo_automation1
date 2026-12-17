const { BaseClass } = require('../../BaseLibrary/BaseClass.spec.js');

class HotelSearchPageObject extends BaseClass {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);

        this.hotelsUrl = 'https://www.ixigo.com/hotels';

        // Common popup / intent modal
        this.popupIframe = this.page.locator("xpath=//iframe[@id='wiz-iframe-intent']");
        this.popupCloseButton = this.page.frameLocator('#wiz-iframe-intent').locator("xpath=//button[@id='closeButton']");

        // Hotel search bar locators
        this.destinationInput = this.page.locator(
            "input[placeholder*='Enter city'], input[placeholder*='hotel'], input[placeholder*='destination'], input[data-testid*='destination']"
        ).first();
        this.searchButton = this.page.locator(
            "button:has-text('Search'), button[data-testid*='search']"
        ).first();

        // Rooms & Guests popup locators
        this.roomsGuestsTrigger = this.page.locator(
            "[data-testid*='guest'], [data-testid*='room'], button:has-text('Room'), div:has-text('Rooms & Guests')"
        ).first();
        this.roomsIncreaseButton = this.page.locator(
            "[data-testid='rooms-increment'], button[aria-label*='Increase room'], div:has(> p:text-is('Rooms')) button:has-text('+')"
        ).first();
        this.roomsDecreaseButton = this.page.locator(
            "[data-testid='rooms-decrement'], button[aria-label*='Decrease room'], div:has(> p:text-is('Rooms')) button:has-text('-')"
        ).first();
        this.roomsCountText = this.page.locator(
            "[data-testid='rooms-count'], div:has(> p:text-is('Rooms')) span, div:has(> p:text-is('Rooms')) p"
        ).nth(1);
        this.adultsIncreaseButton = this.page.locator(
            "[data-testid='adults-increment'], button[aria-label*='Increase adult'], div:has(> p:text-is('Adults')) button:has-text('+')"
        ).first();
        this.adultsDecreaseButton = this.page.locator(
            "[data-testid='adults-decrement'], button[aria-label*='Decrease adult'], div:has(> p:text-is('Adults')) button:has-text('-')"
        ).first();
        this.adultsCountText = this.page.locator(
            "[data-testid='adults-count'], div:has(> p:text-is('Adults')) span, div:has(> p:text-is('Adults')) p"
        ).nth(1);
        this.guestsDoneButton = this.page.locator("button:has-text('Done'), button:has-text('Apply')").first();

        // Results page locators
        this.resultsContainer = this.page.locator(
            "[data-testid*='hotel-card'], [data-testid*='hotel-list'], a[href*='/hotels/']"
        ).first();
        this.bestPriceGuaranteeToggle = this.page.locator(
            "label:has-text('Best Price Guarantee'), button:has-text('Best Price Guarantee'), [data-testid*='best-price']"
        ).first();
        this.resultsDestinationInput = this.page.locator(
            "input[placeholder*='Enter city'], input[placeholder*='hotel'], input[placeholder*='destination']"
        ).first();
        this.resultsSearchButton = this.page.locator("button:has-text('Search')").first();
        this.errorBanner = this.page.locator(
            "[role='alert'], .error-message, :text-matches('no results|invalid|please enter|select a city', 'i')"
        ).first();
    }

    suggestionItem(text) {
        return this.page
            .locator("[role='option']:visible, [role='listitem']:visible, li:visible")
            .filter({ hasText: text })
            .first();
    }

    filterOption(filterLabel) {
        return this.page
            .locator(`label:has-text("${filterLabel}"), button:has-text("${filterLabel}"), span:text-is("${filterLabel}")`)
            .first();
    }

    sortOption(sortLabel) {
        return this.page
            .locator(`button:has-text("${sortLabel}"), li:has-text("${sortLabel}"), label:has-text("${sortLabel}"), option:has-text("${sortLabel}")`)
            .first();
    }
}

module.exports = { HotelSearchPageObject };
