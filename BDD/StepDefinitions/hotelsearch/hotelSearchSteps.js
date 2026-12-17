const { Given, When, Then } = require('@cucumber/cucumber');
const { getHotelPage } = require('./hotelPageHelper.js');

Given('user is on ixigo Hotels page', async function () {
    await getHotelPage(this).openHotelsPage();
});

When('user searches for Pune', async function () {
    await getHotelPage(this).searchCity('Pune');
});

Then('hotel results for Pune should be displayed', async function () {
    const hotelPage = getHotelPage(this);
    await hotelPage.verifyResultsOpenedFor('Pune');
    await hotelPage.verifyResultsDisplayed();
});

When('user enters {string} and selects suggestion {string}', async function (query, suggestion) {
    await getHotelPage(this).enterDestinationAndSelectSuggestion(query, suggestion);
});

When('user clicks on search button', async function () {
    await getHotelPage(this).clickSearchButton();
});

Then('results page should open for {string}', async function (city) {
    await getHotelPage(this).verifyResultsOpenedFor(city);
});

When('user enters invalid destination {string}', async function (invalidText) {
    await getHotelPage(this).enterInvalidDestination(invalidText);
});

Then('user should see error message or stay on search page', async function () {
    await getHotelPage(this).verifyStayedOnSearchOrError();
});
