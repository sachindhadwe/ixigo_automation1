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
        await this.clickTileAndWaitForUrl(this.trainByNameTile, /name-number|train-by-name|search-by-name/i);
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
        const matched = this.suggestionItems.filter({ hasText: new RegExp(String(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }).first();
        await matched.waitFor({ state: 'visible', timeout: 3500 }).catch(() => {});
        return (await this.suggestionItems.allInnerTexts()).map((t) => t.trim()).filter(Boolean);
    }

    /**
     * Search a train by name or number and click the first matching suggestion.
     * @param {string} query
     */
    async searchAndOpenTrain(query) {
        await this.typeTrainQueryAndGetSuggestions(query);
        const escaped = String(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const matchedSuggestion = this.suggestionItems.filter({ hasText: new RegExp(escaped, 'i') }).first();
        const target = (await matchedSuggestion.isVisible().catch(() => false))
            ? matchedSuggestion
            : this.suggestionItems.first();
        if (await target.isVisible().catch(() => false)) {
            await target.click({ force: true });
        } else {
            await this.trainSearchInput.press('Enter');
        }
        await this.page.waitForURL(/\/trains\/\d+/i, { timeout: 15000 }).catch(() => {});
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
