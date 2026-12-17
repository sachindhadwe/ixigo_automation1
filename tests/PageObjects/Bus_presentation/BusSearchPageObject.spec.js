const { BaseClass } = require('../../BaseLibrary/BaseClass.spec.js');

/**
 * Page Object for the Ixigo Bus Search home page (/buses).
 */
class BusSearchPageObject extends BaseClass {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Expect} expect
     */
    constructor(page, expect) {
        super(page, expect);

        this.popupIframe = this.page.locator("xpath=//iframe[@id='wiz-iframe-intent']");
        this.popupCloseButton = this.page.frameLocator('#wiz-iframe-intent').locator("xpath=//button[@id='closeButton']");

        this.sourceInput = this.page.locator("input[placeholder*='From' i], input[placeholder*='Leaving' i], input[aria-label*='From' i]").first();
        this.destinationInput = this.page.locator("input[placeholder*='Going' i], input[placeholder*='To' i], input[aria-label*='To' i]").first();
        this.swapCitiesButton = this.page.locator("[data-testid='swap'], [class*='swap' i], button[aria-label*='swap' i], svg[class*='swap' i]").first();

        this.suggestionsDropdown = this.page.locator("[role='listbox']:visible, [class*='auto-complete' i]:visible, [class*='suggestion' i]:visible, ul:has(li):visible").first();
        this.suggestionItems = this.page.locator("[role='option']:visible, [role='listbox'] li:visible, [class*='suggestion' i] li:visible, [class*='auto-complete' i] li:visible");

        this.journeyDateInput = this.page.locator("input[placeholder*='Onward' i], input[placeholder*='Journey' i], input[placeholder*='Date' i], [data-testid*='date' i] input").first();
        this.journeyDateTrigger = this.page.locator("[data-testid*='date' i], [class*='date-input' i], input[placeholder*='Onward' i], input[placeholder*='Date' i]").first();
        this.calendarContainer = this.page.locator(".react-calendar:visible, [class*='calendar' i]:visible, [role='dialog']:has(button):visible").first();
        this.disabledCalendarDates = this.page.locator(".react-calendar button[disabled], [class*='calendar' i] [class*='disabled' i], [class*='calendar' i] td[style*='pointer-events: none'], [class*='calendar' i] span[style*='pointer-events: none']");

        this.todayQuickOption = this.page.getByRole('button', { name: /^Today$/i }).or(this.page.getByText(/^Today$/i)).first();
        this.tomorrowQuickOption = this.page.getByRole('button', { name: /^Tomorrow$/i }).or(this.page.getByText(/^Tomorrow$/i)).first();

        this.searchButton = this.page.getByRole('button', { name: /Search/i }).first();
        this.trackTicketLink = this.page.getByRole('link', { name: /Track Ticket/i }).or(this.page.getByText(/Track Ticket/i)).first();
    }
}

module.exports = { BusSearchPageObject };
