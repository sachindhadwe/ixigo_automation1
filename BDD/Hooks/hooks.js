const fs = require('fs');
const path = require('path');
const { Before, After, setDefaultTimeout } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { ConfigReader } = require('../../utils/ConfigReader.js');
const { BrowserFactory } = require('../../utils/browserUtils.js');
const { FlightSearchPageActions } = require('../../tests/PageActions/FlightSearch/FlightSearchPageActions.spec.js');
const { PnrStatusPageActions } = require('../../tests/PageActions/TrainModule/PnrStatusPageActions.spec.js');
const { RunStatusPageActions } = require('../../tests/PageActions/TrainModule/RunStatusPageActions.spec.js');
const { SeatAvailabilityPageActions } = require('../../tests/PageActions/TrainModule/SeatAvailabilityPageActions.spec.js');
const { TrainByNamePageActions } = require('../../tests/PageActions/TrainModule/TrainByNamePageActions.spec.js');
const { TrainDatePageActions } = require('../../tests/PageActions/TrainModule/TrainDatePageActions.spec.js');

const initialConfig = ConfigReader.getConfig();
setDefaultTimeout(initialConfig.timeout);

Before(async function (scenario) {
    this.scenarioStartMs = Date.now();
    const scenarioName = scenario?.pickle?.name || 'scenario';
    console.log(`\n[START] ${scenarioName}`);

    const session = await BrowserFactory.createSession();
    this.session = session;
    this.browserName = session.browserName;
    this.browser = session.browser;
    this.context = session.context;
    this.page = session.page;
    this.expect = expect;
    this.flightSearchPage = new FlightSearchPageActions(this.page, expect);
    this.pnrStatusPage = new PnrStatusPageActions(this.page, expect);
    this.runStatusPage = new RunStatusPageActions(this.page, expect);
    this.seatAvailabilityPage = new SeatAvailabilityPageActions(this.page, expect);
    this.trainByNamePage = new TrainByNamePageActions(this.page, expect);
    this.trainDatePage = new TrainDatePageActions(this.page, expect);
});

After(async function (scenario) {
    const rawStatus = String(scenario?.result?.status || 'FAILED').toUpperCase();
    const status = rawStatus === 'PASSED' ? 'PASSED' : 'FAILED';
    const scenarioName = scenario?.pickle?.name || 'scenario';
    const durationSec = ((Date.now() - (this.scenarioStartMs || Date.now())) / 1000).toFixed(1);
    const dataRowIndex = this.dataRowIndex || `row_${scenario?.pickle?.astNodeIds?.length || 1}`;
    const targetPage = this.activeGroupPage && !this.activeGroupPage.isClosed()
        ? this.activeGroupPage
        : this.page;

    if (this.page && !this.page.isClosed() && Array.isArray(this.flightSearchPage?._popupOverlayLocators)) {
        for (const overlay of this.flightSearchPage._popupOverlayLocators) {
            await this.page.removeLocatorHandler(overlay).catch(() => {});
        }
    }

    try {
        const screenshot = await BrowserFactory.saveScreenshot(
            targetPage,
            scenarioName,
            status,
            this.browserName || 'chrome',
            dataRowIndex
        );
        if (screenshot?.buffer) {
            await this.attach(screenshot.buffer, 'image/png');
        }
        if (screenshot?.path) {
            const relShot = path.relative(process.cwd(), screenshot.path).replace(/\\/g, '/');
            await this.attach(
                `Screenshot: ${relShot} | Browser: ${this.browserName || 'chrome'} | Timestamp: ${new Date().toISOString()}`,
                'text/plain'
            );
        } else {
            await this.attach(
                `Browser: ${this.browserName || 'chrome'} | Timestamp: ${new Date().toISOString()}`,
                'text/plain'
            );
        }
    } catch {
        // Ignore screenshot errors if page/context is already closed
        try {
            await this.attach(
                `Browser: ${this.browserName || 'chrome'} | Timestamp: ${new Date().toISOString()}`,
                'text/plain'
            );
        } catch {
            // Ignore attach failure
        }
    }

    try {
        const savedVideo = await BrowserFactory.closeAndSaveVideo(
            this.session,
            scenarioName,
            status,
            targetPage,
            this.context,
            dataRowIndex
        );
        if (savedVideo?.path && fs.existsSync(savedVideo.path)) {
            await this.attach(fs.readFileSync(savedVideo.path), 'video/webm');
            await this.attach(
                `Video: ${path.relative(process.cwd(), savedVideo.path).replace(/\\/g, '/')}`,
                'text/plain'
            );
        }
    } catch {
        await this.page?.close().catch(() => {});
        await this.context?.close().catch(() => {});
        await this.browser?.close().catch(() => {});
    }

    console.log(`[${status === 'PASSED' ? 'PASS' : 'FAIL'}] (${this.browserName || 'chrome'}) ${scenarioName} (${durationSec}s)`);
});
