const { BusSearchPageObject } = require('../../PageObjects/Bus_presentation/BusSearchPageObject.spec.js');
const { BusDataHelper } = require('./BusDataHelper.js');

/**
 * Page Actions for Ixigo Bus Search (/buses).
 */
class BusSearchPageActions extends BusSearchPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    /**
     * Open the Ixigo bus search portal and dismiss any promo popup.
     */
    async openBusSearchPage() {
        await this.page.addLocatorHandler(this.popupIframe, async () => {
            if (await this.popupCloseButton.isVisible().catch(() => false)) {
                await this.popupCloseButton.click();
            }
        });
        const baseUrl = BusDataHelper.getBaseUrl();
        await this.launchBrowserAndGotoURL(`${baseUrl}/buses`);
        await this.sourceInput.waitFor({ state: 'visible', timeout: 25000 });
    }

    /**
     * Type city text into source or destination field without picking a suggestion.
     *
     * @param {'source' | 'destination'} field
     * @param {string} searchText
     */
    async typeCitySearchText(field, searchText) {
        const input = field === 'destination' ? this.destinationInput : this.sourceInput;
        await this.scrollToElement(input);
        await input.click();
        await input.fill('');
        if (searchText) {
            await input.pressSequentially(searchText, { delay: 50 });
        }
        await this.page.waitForTimeout(400);
    }

    /**
     * Enter a city and pick the matching autocomplete suggestion.
     *
     * @param {'source' | 'destination'} field
     * @param {string} cityName
     */
    async selectCity(field, cityName) {
        if (!cityName) return;
        await this.typeCitySearchText(field, cityName);
        const exactSuggestion = this.suggestionItems.filter({ hasText: new RegExp(`^\\s*${cityName}\\b`, 'i') }).first();
        if (await exactSuggestion.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false)) {
            await exactSuggestion.click();
            return;
        }
        const fallback = this.suggestionItems.filter({ hasText: new RegExp(cityName, 'i') }).first();
        await fallback.waitFor({ state: 'visible', timeout: 8000 });
        await fallback.click();
    }

    /**
     * Select both source and destination cities when provided.
     *
     * @param {string} sourceCity
     * @param {string} destinationCity
     */
    async selectRouteCities(sourceCity, destinationCity) {
        if (sourceCity) {
            await this.selectCity('source', sourceCity);
        }
        if (destinationCity) {
            await this.selectCity('destination', destinationCity);
        }
    }

    /**
     * Read current values of source and destination inputs.
     *
     * @returns {Promise<{ source: string, destination: string }>}
     */
    async getCityValues() {
        const source = (await this.sourceInput.inputValue().catch(() => '')).trim();
        const destination = (await this.destinationInput.inputValue().catch(() => '')).trim();
        return { source, destination };
    }

    /**
     * Click the swap cities control.
     */
    async clickSwapCities() {
        await this.scrollToElement(this.swapCitiesButton);
        await this.swapCitiesButton.click();
        await this.page.waitForTimeout(300);
    }

    /**
     * Click quick date option ("Today" or "Tomorrow").
     *
     * @param {string} dateOption
     */
    async selectQuickDate(dateOption) {
        const target = String(dateOption || '').toLowerCase() === 'tomorrow'
            ? this.tomorrowQuickOption
            : this.todayQuickOption;
        await this.scrollToElement(target);
        await target.click();
        await this.page.waitForTimeout(300);
    }

    /**
     * Read the displayed journey date input value.
     *
     * @returns {Promise<string>}
     */
    async getJourneyDateValue() {
        return (await this.journeyDateInput.inputValue().catch(() => '')).trim();
    }

    /**
     * Open the journey calendar and attempt to click a disabled past date.
     *
     * @returns {Promise<{ initialDate: string, disabledCellCount: number, hasDisabledStyles: boolean }>}
     */
    async inspectAndClickPastDate() {
        const initialDate = await this.getJourneyDateValue();
        await this.scrollToElement(this.journeyDateTrigger);
        await this.journeyDateTrigger.click();
        await this.calendarContainer.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});

        const count = await this.disabledCalendarDates.count();
        let hasDisabledStyles = false;
        if (count > 0) {
            const firstDisabled = this.disabledCalendarDates.first();
            hasDisabledStyles = await firstDisabled.evaluate((el) => {
                const style = window.getComputedStyle(el);
                return style.pointerEvents === 'none' || Number.parseFloat(style.opacity) <= 0.6 || el.hasAttribute('disabled');
            }).catch(() => false);
            await firstDisabled.click({ force: true }).catch(() => {});
        }
        return { initialDate, disabledCellCount: count, hasDisabledStyles };
    }

    /**
     * Click the Search button.
     */
    async clickSearch() {
        await this.scrollToElement(this.searchButton);
        await this.searchButton.click();
    }

    /**
     * Perform a complete bus search and wait for navigation to /buses/bus_search/.
     *
     * @param {string} sourceCity
     * @param {string} destinationCity
     * @param {string} [resultsUrlPattern]
     */
    async searchBusesAndWaitForResults(sourceCity, destinationCity, resultsUrlPattern = '\\/buses\\/bus_search\\/') {
        await this.openBusSearchPage();
        await this.selectRouteCities(sourceCity, destinationCity);
        await this.clickSearch();
        await this.page.waitForURL(new RegExp(resultsUrlPattern, 'i'), { timeout: 30000 });
        await this.page.waitForLoadState('domcontentloaded');
    }

    /**
     * Return matching suggestion texts for the current dropdown.
     *
     * @returns {Promise<string[]>}
     */
    async getVisibleSuggestionTexts() {
        await this.suggestionsDropdown.waitFor({ state: 'visible', timeout: 6000 }).catch(() => {});
        const texts = await this.suggestionItems.allInnerTexts().catch(() => []);
        return texts.map((t) => t.trim()).filter(Boolean);
    }
}

module.exports = { BusSearchPageActions };
