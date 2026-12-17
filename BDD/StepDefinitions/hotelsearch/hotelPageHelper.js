const { HotelSearchPageActions } = require('../../../tests/PageActions/hotelsearch/HotelSearchPageActions.spec.js');

/**
 * Lazily attach HotelSearchPageActions to the Cucumber World without modifying shared Hooks.
 *
 * @param {object} world
 * @returns {HotelSearchPageActions}
 */
function getHotelPage(world) {
    if (!world.hotelSearchPage) {
        world.hotelSearchPage = new HotelSearchPageActions(world.page, world.expect);
    }
    return world.hotelSearchPage;
}

module.exports = { getHotelPage };
