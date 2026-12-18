
class BaseClass {

   /**
    *
    * @param {import ('@playwright/test').Page} page 
    * @param {import ('@playwright/test').Expect} expect 
    * 
    */


    constructor(page,expect) {
        this.page = page;
        this.expect = expect;

    }

    async launchBrowserAndGotoURL(url) {
        if (!this._popupStyleInjected) {
            this._popupStyleInjected = true;
            const hideCss = '#wiz-iframe-intent, #intentPreview, #intentOpacityDiv { display: none !important; visibility: hidden !important; pointer-events: none !important; }';
            await this.page.addInitScript((css) => {
                const inject = () => {
                    if (document.getElementById('ixigo-hide-promo-style')) return;
                    const style = document.createElement('style');
                    style.id = 'ixigo-hide-promo-style';
                    style.textContent = css;
                    (document.head || document.documentElement)?.appendChild(style);
                };
                if (document.documentElement) inject();
                document.addEventListener('DOMContentLoaded', inject, { once: true });
            }, hideCss).catch(() => {});
        }
        await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    }
    async closeBrowser() {
        console.log("Closing browser in BaseClass closeBrowser()...");
        await this.page.close();
    }

    async scrollToElement(element) {
        await element.scrollIntoViewIfNeeded({ timeout: 15000 }).catch(() => {});
    }

    /**
     * Dismisses the #wiz-iframe-intent promo popup and its #intentPreview / #intentOpacityDiv backdrops if visible.
     */
    async dismissPopupIfPresent(popupIframe, popupCloseButton) {
        if (this.page.isClosed()) return;
        await this.page
            .evaluate(() => {
                const frame = document.getElementById('wiz-iframe-intent');
                if (frame) {
                    try {
                        frame.contentDocument?.getElementById('closeButton')?.click();
                    } catch {
                        // Ignore cross-origin or detached iframe errors
                    }
                }
                for (const id of ['wiz-iframe-intent', 'intentPreview', 'intentOpacityDiv']) {
                    const el = document.getElementById(id);
                    if (el) {
                        el.style.setProperty('display', 'none', 'important');
                        el.style.setProperty('visibility', 'hidden', 'important');
                        el.style.setProperty('pointer-events', 'none', 'important');
                    }
                }
            })
            .catch(() => {});
    }

    /**
     * Registers a guarded, single-instance Playwright locator handler for
     * #wiz-iframe-intent, #intentPreview, and #intentOpacityDiv.
     */
    async registerPopupHandler(popupIframe, popupCloseButton) {
        if (this._popupHandlerRegistered) return;
        this._popupHandlerRegistered = true;
        const combinedOverlay = this.page
            .locator('#wiz-iframe-intent, #intentPreview, #intentOpacityDiv')
            .first();
        this._popupOverlayLocators = [combinedOverlay];

        await this.page.addLocatorHandler(combinedOverlay, async () => {
            await this.dismissPopupIfPresent(popupIframe, popupCloseButton);
        });
    }

}

module.exports = { BaseClass };