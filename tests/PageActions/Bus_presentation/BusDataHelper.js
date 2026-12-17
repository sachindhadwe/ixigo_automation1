const fs = require('fs');
const path = require('path');
const { ExcelReader } = require('../../../utils/ExcelReader.js');
const { JsonReader } = require('../../../utils/JsonReader.js');
const { ConfigReader } = require('../../../utils/ConfigReader.js');

const BUS_TESTDATA_DIR = path.resolve(process.cwd(), 'BDD', 'TestData', 'Bus_presentation');

/**
 * Shared helper for Bus_presentation BDD tests: resolves test data under
 * BDD/TestData/Bus_presentation, normalizes Excel 'None' placeholders,
 * and lazily attaches Bus page action instances to the Cucumber World.
 */
class BusDataHelper {
    /**
     * Resolve a file path inside BDD/TestData/Bus_presentation first,
     * falling back to the raw name/path.
     *
     * @param {string} fileName
     * @returns {string}
     */
    static resolveBusDataFile(fileName) {
        const clean = String(fileName || '').trim();
        if (!clean) {
            throw new Error('Bus data fileName must not be empty');
        }
        const candidate = path.join(BUS_TESTDATA_DIR, clean);
        return fs.existsSync(candidate) ? candidate : clean;
    }

    /**
     * Normalize Excel cell values so literal "None" placeholders behave as empty strings.
     *
     * @param {Record<string, string>} rawRecord
     * @returns {Record<string, string>}
     */
    static normalizeRecord(rawRecord) {
        const normalized = {};
        for (const [key, value] of Object.entries(rawRecord || {})) {
            const str = value === null || value === undefined ? '' : String(value).trim();
            normalized[key] = str.toLowerCase() === 'none' ? '' : str;
        }
        return normalized;
    }

    /**
     * Load a single Bus test row from an Excel DataTable (fileName, sheetName, cellRef).
     *
     * @param {import('@cucumber/cucumber').DataTable} dataTable
     * @returns {Promise<{ record: Record<string, string>, cellRef: string, sheetName: string, filePath: string }>}
     */
    static async loadExcelRowFromTable(dataTable) {
        const entries = dataTable.hashes();
        if (!entries || entries.length === 0) {
            throw new Error('Expected at least one row in the Excel DataTable.');
        }
        const entry = entries[0];
        const fileName = entry.fileName || entry.file || entry.xlsxFile;
        const sheetName = entry.sheetName || entry.sheet;
        const cellRef = entry.cellRef || entry.cell || entry.cellReference;

        const resolvedFile = BusDataHelper.resolveBusDataFile(fileName);
        const result = await ExcelReader.readRowByCellRef(resolvedFile, sheetName, cellRef);
        return {
            ...result,
            record: BusDataHelper.normalizeRecord(result.record),
        };
    }

    /**
     * Read a Bus JSON fixture from BDD/TestData/Bus_presentation.
     *
     * @param {string} jsonFileName
     * @returns {any}
     */
    static loadBusJson(jsonFileName) {
        const resolved = BusDataHelper.resolveBusDataFile(jsonFileName);
        return JsonReader.readJson(resolved);
    }

    /**
     * Return the configured base URL (defaults to https://www.ixigo.com).
     *
     * @returns {string}
     */
    static getBaseUrl() {
        const cfg = ConfigReader.getConfig();
        return (cfg.baseUrl || 'https://www.ixigo.com').replace(/\/+$/, '');
    }

    /**
     * Parse an HH:MM string (24h or 12h) into minutes from midnight.
     *
     * @param {string} timeText
     * @returns {number | null}
     */
    static parseMinutesFromTime(timeText) {
        const raw = String(timeText || '').trim();
        const match24 = /^(\d{1,2}):(\d{2})$/.exec(raw);
        if (match24) {
            return Number.parseInt(match24[1], 10) * 60 + Number.parseInt(match24[2], 10);
        }
        const match12 = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(raw);
        if (match12) {
            let hours = Number.parseInt(match12[1], 10) % 12;
            const mins = Number.parseInt(match12[2], 10);
            if (match12[3].toUpperCase() === 'PM') hours += 12;
            return hours * 60 + mins;
        }
        return null;
    }

    /**
     * Extract the first integer fare amount from text such as "₹ 899" or "Rs.1,250".
     *
     * @param {string} text
     * @returns {number | null}
     */
    static parseFareAmount(text) {
        const match = String(text || '').replace(/,/g, '').match(/(\d{2,6})/);
        return match ? Number.parseInt(match[1], 10) : null;
    }
}

module.exports = { BusDataHelper };
