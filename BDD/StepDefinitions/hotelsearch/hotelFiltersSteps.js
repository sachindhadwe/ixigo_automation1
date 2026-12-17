const { Given, When, Then } = require('@cucumber/cucumber');
const { getHotelPage } = require('./hotelPageHelper.js');

Given('user opens hotel results page for Pune', async function () {
    await getHotelPage(this).openHotelResultsForCity('Pune');
});

When('user clicks Best Price Guarantee toggle', async function () {
    await getHotelPage(this).clickBestPriceGuaranteeToggle();
});

Then('Best Price Guarantee filter should be active in URL', async function () {
    await getHotelPage(this).verifyBestPriceGuaranteeInUrl(true);
});

When('user selects filter {string}', async function (filterLabel) {
    await getHotelPage(this).selectFilter(filterLabel);
});

Then('filtered hotel results should be displayed', async function () {
    await getHotelPage(this).verifyResultsDisplayed();
});

When('user clicks Best Price Guarantee toggle again', async function () {
    await getHotelPage(this).clickBestPriceGuaranteeToggle();
});

Then('Best Price Guarantee filter should not be active in URL', async function () {
    await getHotelPage(this).verifyBestPriceGuaranteeInUrl(false);
});
