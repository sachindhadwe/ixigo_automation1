const { PnrStatusPageObject } = require('../../PageObjects/TrainModule/PnrStatusPageObject.spec.js');

/**
 * Page Actions for ixigo PNR Status Check.
 */
class PnrStatusPageActions extends PnrStatusPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);
    }

    /**
     * Navigate directly to the PNR Status page.
     */
    async openPnrStatusPage() {
        await this.registerPopupHandler();
        await this.launchBrowserAndGotoURL(this.pnrStatusUrl);
        await this.pnrInput.waitFor({ state: 'visible', timeout: 25000 });
    }

    /**
     * Open ixigo Trains page and click the PNR Status feature tile.
     */
    async openFromTrainsTile() {
        await this.openTrainsPage();
        await this.scrollToElement(this.pnrStatusTile);
        await this.pnrStatusTile.click();
        await this.page.waitForURL(/pnr-status/i, { timeout: 30000 });
    }

    /**
     * Type a value into the PNR input field.
     * @param {string} pnrValue
     */
    async enterPnr(pnrValue) {
        await this.pnrInput.waitFor({ state: 'visible', timeout: 15000 });
        await this.pnrInput.click();
        await this.pnrInput.fill('');
        await this.pnrInput.fill(String(pnrValue));
    }

    /**
     * Paste a PNR string into the PNR input field.
     * @param {string} pnrValue
     */
    async pastePnr(pnrValue) {
        await this.pnrInput.waitFor({ state: 'visible', timeout: 15000 });
        await this.pnrInput.click();
        await this.pnrInput.fill('');
        await this.pnrInput.evaluate((el, val) => {
            el.focus();
            el.value = val;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
        }, String(pnrValue));
    }

    /**
     * Enter a PNR and click the Check PNR Status button.
     * @param {string} pnrValue
     */
    async checkPnrStatus(pnrValue) {
        await this.enterPnr(pnrValue);
        await this.checkPnrButton.click();
        await this.page.waitForLoadState('domcontentloaded');
    }

    /**
     * Enter a PNR and press Enter to submit.
     * @param {string} pnrValue
     */
    async enterPnrAndPressEnter(pnrValue) {
        await this.enterPnr(pnrValue);
        await this.pnrInput.press('Enter');
        await this.page.waitForLoadState('domcontentloaded');
    }

    /**
     * Click Check PNR Status with an empty PNR field.
     */
    async submitEmptyPnr() {
        await this.pnrInput.waitFor({ state: 'visible', timeout: 15000 });
        await this.pnrInput.fill('');
        await this.checkPnrButton.click();
    }

    /**
     * Read current trimmed/raw value from the PNR input field.
     * @returns {Promise<string>}
     */
    async getPnrFieldValue() {
        return (await this.pnrInput.inputValue()).toString();
    }

    /**
     * Verify PNR results URL or loaded details for a PNR number.
     * @param {string} pnrValue
     */
    async verifyPnrResultsUrl(pnrValue) {
        await this.expect(this.page).toHaveURL(new RegExp(`pnr.*${String(pnrValue).trim()}`, 'i'), { timeout: 20000 });
    }

    /**
     * Test XSS/SQL payloads ensuring no dialog triggers and only digits remain in the input.
     * @param {string[]} payloads
     */
    async verifyScriptAndSqlPayloadsSanitized(payloads) {
        let dialogTriggered = false;
        const onDialog = async (dialog) => {
            dialogTriggered = true;
            await dialog.dismiss().catch(() => {});
        };
        this.page.on('dialog', onDialog);
        try {
            for (const payload of payloads) {
                await this.enterPnr(payload);
                const currentVal = await this.getPnrFieldValue();
                this.expect(/^\d*$/.test(currentVal)).toBe(true);
            }
            this.expect(dialogTriggered).toBe(false);
        } finally {
            this.page.off('dialog', onDialog);
        }
    }
}

module.exports = { PnrStatusPageActions };
