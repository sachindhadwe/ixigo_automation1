const path = require('path');
const { JsonReader } = require('../../../utils/JsonReader.js');
const { ExcelReader } = require('../../../utils/ExcelReader.js');

const TEST_DATA_DIR = 'BDD/TestData/Flight_module';

function getFlightModuleDataPath(fileName) {
    return path.join(TEST_DATA_DIR, fileName);
}

function loadFlightModuleJson(fileName) {
    return JsonReader.readJson(getFlightModuleDataPath(fileName));
}

async function loadFlightModuleExcelSheet(fileName, sheetName) {
    return ExcelReader.readSheet(getFlightModuleDataPath(fileName), sheetName);
}

async function loadFlightModuleExcelConfig(fileName, sheetName = 'Config') {
    const rows = await loadFlightModuleExcelSheet(fileName, sheetName);
    return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

async function readFlightModuleExcelCell(fileName, sheetName, cellRef) {
    return ExcelReader.readCell(getFlightModuleDataPath(fileName), sheetName, cellRef);
}

async function checkPageIntegrity(targetPage) {
    await targetPage.waitForLoadState('load').catch(() => {});
    return targetPage.evaluate(() => {
        const brokenImages = Array.from(document.querySelectorAll('img')).filter((img) => {
            const style = window.getComputedStyle(img);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            const rect = img.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) return false;
            return !img.complete || img.naturalWidth === 0;
        }).length;

        const hasHorizontalOverflow =
            document.documentElement.scrollWidth > document.documentElement.clientWidth;

        return { brokenImages, hasHorizontalOverflow };
    });
}

module.exports = {
    TEST_DATA_DIR,
    getFlightModuleDataPath,
    loadFlightModuleJson,
    loadFlightModuleExcelSheet,
    loadFlightModuleExcelConfig,
    readFlightModuleExcelCell,
    checkPageIntegrity,
};
