const { When, Then } = require('@cucumber/cucumber');
const { getHotelPage } = require('./hotelPageHelper.js');

When('user selects sort option High to Low', async function () {
    await getHotelPage(this).selectSort('High to Low');
});

When('user selects sort option {string}', async function (sortOption) {
    await getHotelPage(this).selectSort(sortOption);
});

Then('sorted hotel results should be displayed', async function () {
    await getHotelPage(this).verifyResultsDisplayed();
});

When('user enters {string} in destination box on results page', async function (text) {
    await getHotelPage(this).enterDestinationOnResultsPage(text);
});

When('user clicks search button on results page', async function () {
    await getHotelPage(this).clickSearchOnResultsPage();
});

Then('results page should not open for {string}', async function (invalidText) {
    await getHotelPage(this).verifyResultsNotOpenedFor(invalidText);
});
