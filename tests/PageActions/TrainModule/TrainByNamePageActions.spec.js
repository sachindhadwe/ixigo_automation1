const { TrainByNamePageObject } = require('../../PageObjects/TrainModule/TrainByNamePageObject.spec.js');

/**
 * Page Actions for ixigo Train Search by Name or Number.
 */
class TrainByNamePageActions extends TrainByNamePageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    /**
     * Navigate directly to the Train by Name and Number search page.
     */
    async openTrainByNamePage() {
        await this.registerPopupHandler();
        await this.launchBrowserAndGotoURL(this.trainByNameUrl);
        await this.trainSearchInput.waitFor({ state: 'visible', timeout: 25000 });
    }

    /**
     * Open ixigo Trains page and click the Train by Name and Number feature tile.
     */
    async openFromTrainsTile() {
        await this.openTrainsPage();
        await this.scrollToElement(this.trainByNameTile);
        await this.trainByNameTile.click();
        await this.page.waitForURL(/train|search-by-name/i, { timeout: 30000 });
    }

    /**
     * Type a train name or number into the search input without selecting a suggestion.
     * @param {string} query
     * @returns {Promise<string[]>}
     */
    async typeTrainQueryAndGetSuggestions(query) {
        await this.trainSearchInput.waitFor({ state: 'visible', timeout: 15000 });
        await this.trainSearchInput.click();
        await this.trainSearchInput.fill('');
        await this.trainSearchInput.pressSequentially(String(query), { delay: 50 });
        await this.page.waitForTimeout(600);
        return (await this.suggestionItems.allInnerTexts()).map((t) => t.trim()).filter(Boolean);
    }

    /**
     * Search a train by name or number and click the first matching suggestion.
     * @param {string} query
     */
    async searchAndOpenTrain(query) {
        await this.typeTrainQueryAndGetSuggestions(query);
        const firstSuggestion = this.suggestionItems.first();
        if (await firstSuggestion.isVisible().catch(() => false)) {
            await firstSuggestion.click();
        } else {
            await this.trainSearchInput.press('Enter');
        }
        await this.page.waitForLoadState('domcontentloaded');
    }

    /**
     * Enter a query and press Enter.
     * @param {string} query
     */
    async enterQueryAndPressEnter(query) {
        await this.trainSearchInput.waitFor({ state: 'visible', timeout: 15000 });
        await this.trainSearchInput.click();
        await this.trainSearchInput.fill(String(query));
        await this.trainSearchInput.press('Enter');
        await this.page.waitForTimeout(500);
    }
}

module.exports = { TrainByNamePageActions };
