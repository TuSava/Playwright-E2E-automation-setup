const { test, expect } = require("@playwright/test");
const { SearchFiltersPage } = require("../pages/SearchFiltersPage");

const START_URL =
  "https://winwin.travel/app/?search.pagination.limit=12&search.pagination.offset=0&search.stay.defaultStayPeriod.checkIn=2026-05-06T00%3A00%3A00.000Z&search.stay.defaultStayPeriod.checkOut=2026-05-09T00%3A00%3A00.000Z&search.geolocation.radius=20&search.geolocation.centerPoint.latitude=52.3676&search.geolocation.centerPoint.longitude=4.9041&search.guestQuantity.adultsQuantity=2&search.flagSearch.isSearchWithDynamicAndStaticData=true&search.integrationsSearch%5B0%5D.integrationName=HOTELBEDS_INTEGRATION";

test.describe("Guests popup UI scenarios", () => {
  test("Max Adults Selection: default 2 and max 10", async ({ page }) => {
    const guestsPage = new SearchFiltersPage(page);
    await guestsPage.openHome(START_URL);
    await guestsPage.openGuestsSelector();

    const defaultAdultsValue = await guestsPage.getAdultsCurrentValue();
    const maxAdultsValue = await guestsPage.getAdultsMaxValue();
    const finalAdultsValue = await guestsPage.increaseAdultsUntilValue(10, 20);

    console.log(`[Guests] default adults value: ${defaultAdultsValue}`);
    console.log(`[Guests] max adults from aria-valuemax: ${maxAdultsValue}`);
    console.log(`[Guests] adults value after clicks: ${finalAdultsValue}`);

    expect(defaultAdultsValue).toBe(2);
    expect(maxAdultsValue).toBe(10);
    expect(finalAdultsValue).toBe(10);
  });

  test("Pets Filter Options: set 5-10, 15-20 and >20 one by one", async ({ page }) => {
    const guestsPage = new SearchFiltersPage(page);
    await guestsPage.openHome(START_URL);
    await guestsPage.openGuestsSelector();
    await guestsPage.increasePetsCountByOne();
    await guestsPage.assertPetsSelectorsVisible();

    const optionsToCheck = ["5-10 kg", "15-20 kg", ">20 kg"];
    for (const weightOption of optionsToCheck) {
      await guestsPage.openWeightDialogFromGuests();
      await guestsPage.selectWeightAndConfirm(weightOption);
      await guestsPage.assertSelectedWeightInGuests(weightOption);
      console.log(`[Pets] selected and confirmed weight: ${weightOption}`);
    }
  });
});
