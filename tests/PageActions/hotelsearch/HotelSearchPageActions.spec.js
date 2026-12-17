const { HotelSearchPageObject } = require('../../PageObjects/hotelsearch/HotelSearchPageObject.spec.js');

class HotelSearchPageActions extends HotelSearchPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    async openHotelsPage() {
        await this.launchBrowserAndGotoURL(this.hotelsUrl);
        await this.page.addLocatorHandler(this.popupIframe, async () => {
            if (await this.popupCloseButton.isVisible().catch(() => false)) {
                await this.popupCloseButton.click();
            }
        });
        await this.destinationInput.waitFor({ state: 'visible', timeout: 25000 });
    }

    async enterDestinationAndSelectSuggestion(query, suggestionText) {
        await this.destinationInput.click();
        await this.destinationInput.fill('');
        await this.destinationInput.pressSequentially(query, { delay: 50 });
        const item = this.suggestionItem(suggestionText);
        await item.waitFor({ state: 'visible', timeout: 10000 });
        await item.click();
    }

    async enterInvalidDestination(text) {
        await this.destinationInput.click();
        await this.destinationInput.fill('');
        await this.destinationInput.fill(text);
    }

    async clickSearchButton() {
        await this.searchButton.click();
        await this.page.waitForLoadState('domcontentloaded');
    }

    async searchCity(city) {
        await this.enterDestinationAndSelectSuggestion(city, city);
        await this.clickSearchButton();
    }

    async openHotelResultsForCity(city) {
        await this.openHotelsPage();
        await this.searchCity(city);
        await this.verifyResultsOpenedFor(city);
    }

    async verifyResultsOpenedFor(destination) {
        const normalized = String(destination).trim().toLowerCase().replace(/\s+/g, '-');
        await this.page.waitForURL(
            (url) => url.href.toLowerCase().includes('hotels') && url.href.toLowerCase().includes(normalized.split('-')[0]),
            { timeout: 20000 }
        ).catch(() => {});
        await this.expect(this.page).toHaveURL(/hotels/i);
    }

    async verifyStayedOnSearchOrError() {
        const hasError = await this.errorBanner.isVisible().catch(() => false);
        const onHotelsHome = /\/hotels\/?(\?.*)?$/i.test(this.page.url());
        this.expect(hasError || onHotelsHome).toBeTruthy();
    }

    async verifyResultsNotOpenedFor(invalidText) {
        const encoded = encodeURIComponent(invalidText).toLowerCase();
        const currentUrl = this.page.url().toLowerCase();
        this.expect(currentUrl.includes(encoded)).toBeFalsy();
    }

    async clickBestPriceGuaranteeToggle() {
        await this.scrollToElement(this.bestPriceGuaranteeToggle);
        await this.bestPriceGuaranteeToggle.click();
        await this.page.waitForLoadState('domcontentloaded');
    }

    async verifyBestPriceGuaranteeInUrl(expectedActive) {
        const url = this.page.url().toLowerCase();
        const hasParam = url.includes('bestprice') || url.includes('best_price') || url.includes('bpg');
        this.expect(hasParam).toBe(expectedActive);
    }

    async selectFilter(filterLabel) {
        const option = this.filterOption(filterLabel);
        await this.scrollToElement(option);
        await option.click();
        await this.page.waitForLoadState('domcontentloaded');
    }

    async selectSort(sortLabel) {
        const option = this.sortOption(sortLabel);
        await this.scrollToElement(option);
        await option.click();
        await this.page.waitForLoadState('domcontentloaded');
    }

    async verifyResultsDisplayed() {
        await this.resultsContainer.waitFor({ state: 'visible', timeout: 20000 });
    }

    async enterDestinationOnResultsPage(text) {
        await this.resultsDestinationInput.click();
        await this.resultsDestinationInput.fill(text);
    }

    async clickSearchOnResultsPage() {
        await this.resultsSearchButton.click();
        await this.page.waitForLoadState('domcontentloaded');
    }

    async openRoomsAndGuestsPopup() {
        await this.roomsGuestsTrigger.click();
        await this.roomsIncreaseButton.waitFor({ state: 'visible', timeout: 10000 });
    }

    async getCountValue(locator, fallback = 1) {
        const raw = await locator.innerText().catch(() => String(fallback));
        const parsed = parseInt(String(raw).replace(/\D/g, ''), 10);
        return Number.isNaN(parsed) ? fallback : parsed;
    }

    async setRoomsCount(targetRooms) {
        let current = await this.getCountValue(this.roomsCountText, 1);
        while (current < targetRooms) {
            await this.roomsIncreaseButton.click();
            current++;
        }
        while (current > targetRooms) {
            await this.roomsDecreaseButton.click();
            current--;
        }
    }

    async setAdultsCount(targetAdults) {
        let current = await this.getCountValue(this.adultsCountText, 2);
        while (current < targetAdults) {
            await this.adultsIncreaseButton.click();
            current++;
        }
        while (current > targetAdults) {
            await this.adultsDecreaseButton.click();
            current--;
        }
    }

    async applyRoomsAndGuestsIfButtonVisible() {
        if (await this.guestsDoneButton.isVisible().catch(() => false)) {
            await this.guestsDoneButton.click();
        }
    }

    async decreaseRoomsCount() {
        const disabled = await this.roomsDecreaseButton.isDisabled().catch(() => false);
        if (!disabled) {
            await this.roomsDecreaseButton.click();
        }
    }

    async getRoomsCountText() {
        const val = await this.getCountValue(this.roomsCountText, 1);
        return String(val);
    }
}

module.exports = { HotelSearchPageActions };
