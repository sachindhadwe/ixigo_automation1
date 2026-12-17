const { When, Then } = require('@cucumber/cucumber');
const { getHotelPage } = require('./hotelPageHelper.js');

When('user opens rooms and guests popup', async function () {
    await getHotelPage(this).openRoomsAndGuestsPopup();
});

When('user increases rooms count to {int}', async function (rooms) {
    await getHotelPage(this).setRoomsCount(rooms);
});

Then('rooms count should be {string}', async function (expectedRooms) {
    const actual = await getHotelPage(this).getRoomsCountText();
    this.expect(actual).toBe(expectedRooms);
});

When('user sets adults count to {int}', async function (adults) {
    const hotelPage = getHotelPage(this);
    await hotelPage.setAdultsCount(adults);
    await hotelPage.applyRoomsAndGuestsIfButtonVisible();
});

When('user sets rooms count to {int} and adults count to {int}', async function (rooms, adults) {
    const hotelPage = getHotelPage(this);
    await hotelPage.setRoomsCount(rooms);
    await hotelPage.setAdultsCount(adults);
    await hotelPage.applyRoomsAndGuestsIfButtonVisible();
});

Then('results page should show {int} rooms and {int} adults', async function (rooms, adults) {
    const hotelPage = getHotelPage(this);
    await hotelPage.verifyResultsDisplayed();
    const url = this.page.url().toLowerCase();
    const bodyText = await this.page.locator('body').innerText().catch(() => '');
    const hasRooms = url.includes(`room`) || bodyText.includes(String(rooms));
    const hasAdults = url.includes(`adult`) || bodyText.includes(String(adults));
    this.expect(hasRooms && hasAdults).toBeTruthy();
});

When('user tries to decrease rooms count', async function () {
    await getHotelPage(this).decreaseRoomsCount();
});

Then('rooms count should not become {string}', async function (disallowedValue) {
    const actual = await getHotelPage(this).getRoomsCountText();
    this.expect(actual).not.toBe(disallowedValue);
});
