const fs = require('fs');
const path = require('path');
const { When, Then } = require('@cucumber/cucumber');
const { ExcelReader } = require('../../../utils/ExcelReader.js');
const { getHotelPage } = require('./hotelPageHelper.js');

When('user searches hotels using Excel data table', async function (dataTable) {
    const hotelPage = getHotelPage(this);
    const rows = dataTable.hashes();
    this.excelSearchQueries = [];

    for (const row of rows) {
        const hotelTestDataPath = path.resolve(process.cwd(), 'BDD', 'TestData', 'hotelsearch', row.fileName);
        const filePath = fs.existsSync(hotelTestDataPath) ? hotelTestDataPath : row.fileName;
        const cellValue = await ExcelReader.readCell(filePath, row.sheetName, row.cellRef);
        const query = String(cellValue || '').trim();

        if (!query) {
            throw new Error(`Empty value in ${row.fileName} -> ${row.sheetName}!${row.cellRef}`);
        }

        await hotelPage.openHotelsPage();
        await hotelPage.searchCity(query);
        await hotelPage.verifyResultsOpenedFor(query);
        this.excelSearchQueries.push(query);
    }
});

Then('all fetched Excel hotel searches should open results', async function () {
    this.expect(Array.isArray(this.excelSearchQueries) && this.excelSearchQueries.length > 0).toBeTruthy();
});
