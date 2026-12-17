const { RunStatusPageObject } = require('../../PageObjects/TrainModule/RunStatusPageObject.spec.js');

/**
 * Page Actions for ixigo Live Train Running Status.
 */
class RunStatusPageActions extends RunStatusPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    /**
     * Navigate directly to the Running Status search page.
     */
    async openRunningStatusPage() {
        await this.registerPopupHandler();
        await this.launchBrowserAndGotoURL(this.runningStatusUrl);
        await this.trainInput.waitFor({ state: 'visible', timeout: 25000 });
    }

    /**
     * Open ixigo Trains page and click the Running Status feature tile.
     */
    async openFromTrainsTile() {
        await this.openTrainsPage();
        await this.scrollToElement(this.runningStatusTile);
        await this.runningStatusTile.click();
        await this.page.waitForURL(/running-status/i, { timeout: 30000 });
    }

    /**
     * Search a train number/name and select its suggestion or submit live status.
     * @param {string} trainQuery
     */
    async searchAndOpenLiveStatus(trainQuery) {
        await this.trainInput.waitFor({ state: 'visible', timeout: 15000 });
        await this.trainInput.click();
        await this.trainInput.fill('');
        await this.trainInput.pressSequentially(String(trainQuery), { delay: 50 });
        await this.page.waitForTimeout(600);

        const firstSuggestion = this.trainSuggestionItems.first();
        if (await firstSuggestion.isVisible().catch(() => false)) {
            await firstSuggestion.click();
        }
        if (await this.checkLiveStatusButton.isVisible().catch(() => false)) {
            await this.checkLiveStatusButton.click().catch(() => {});
        }
        await this.page.waitForLoadState('domcontentloaded');
    }

    /**
     * Enter an invalid train query and click Check Live Status without choosing a suggestion.
     * @param {string} invalidTrain
     */
    async submitInvalidTrain(invalidTrain) {
        await this.trainInput.waitFor({ state: 'visible', timeout: 15000 });
        await this.trainInput.click();
        await this.trainInput.fill(String(invalidTrain));
        await this.checkLiveStatusButton.click();
        await this.page.waitForTimeout(500);
    }

    /**
     * Select a start date pill such as Today or Yesterday.
     * @param {string} startDateLabel
     */
    async selectStartDatePill(startDateLabel) {
        const pill = this.page.locator(`button:has-text("${startDateLabel}"), [role="tab"]:has-text("${startDateLabel}")`).first();
        await this.scrollToElement(pill);
        await pill.click();
        await this.page.waitForTimeout(500);
    }

    /**
     * Click the Refresh status button and verify no page errors occur.
     */
    async clickRefreshAndVerifyNoErrors() {
        const errors = [];
        const onPageError = (err) => errors.push(err.message);
        this.page.on('pageerror', onPageError);
        try {
            await this.scrollToElement(this.refreshButton);
            await this.refreshButton.click();
            await this.page.waitForTimeout(800);
            this.expect(errors).toEqual([]);
        } finally {
            this.page.off('pageerror', onPageError);
        }
    }
}

module.exports = { RunStatusPageActions };
