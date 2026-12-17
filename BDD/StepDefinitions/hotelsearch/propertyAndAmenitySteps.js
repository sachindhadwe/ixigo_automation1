const { When, Then } = require('@cucumber/cucumber');
const { getHotelPage } = require('./hotelPageHelper.js');

When('user searches for Red Fox hotel', async function () {
    await getHotelPage(this).searchCity('Red Fox');
});

Then('hotel results or details page should open', async function () {
    await getHotelPage(this).verifyResultsOpenedFor('Red Fox');
});

Then('hotel results page should not open for {string}', async function (invalidText) {
    await getHotelPage(this).verifyResultsNotOpenedFor(invalidText);
});
