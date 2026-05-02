// ВНИМАНИЕ: Изменен импорт! Берем test и expect из нашей фикстуры
const { test, expect } = require("../fixtures/testBase"); 
// Убрали импорт FiltersPage, так как он теперь живет внутри testBase

const { parseSearchFiltersQuery, findFilterById } = require("../utils/parseSearchFiltersQuery");

const START_URL =
  "https://winwin.travel/app/?search.pagination.limit=12&search.pagination.offset=0&search.stay.defaultStayPeriod.checkIn=2026-05-06T00%3A00%3A00.000Z&search.stay.defaultStayPeriod.checkOut=2026-05-09T00%3A00%3A00.000Z&search.geolocation.radius=20&search.geolocation.centerPoint.latitude=52.3676&search.geolocation.centerPoint.longitude=4.9041&search.guestQuantity.adultsQuantity=2&search.flagSearch.isSearchWithDynamicAndStaticData=true&search.integrationsSearch%5B0%5D.integrationName=HOTELBEDS_INTEGRATION";

const FILTERS = {
  FREE_CANCELLATION: { label: "Free cancellation", id: 10, optionIDs: [2] },
  BREAKFAST: { label: "Breakfast", id: 11, optionIDs: [38, 36] },
  PETS_ALLOWED: { label: "Dogs allowed", id: 18, optionIDs: [1] },
  PRICE_UNDER_500: { label: "Total price <€500", type: "PRICE_RANGE", rangeLower: 0, rangeUpper: 500 },
};

test.describe("Offers search API filters", () => {
  let requestLog = [];

  // Добавили filtersPage в аргументы! Убрали const filtersPage = new FiltersPage(page);
  test.beforeEach(async ({ page, filtersPage }) => {
    requestLog = [];
    page.on("request", (request) => {
      if (request.method() === "GET" && request.url().startsWith("https://winwin.travel/api/v1/offers/search")) {
        requestLog.push(request.url());
      }
    });

    await filtersPage.open(START_URL);
  });

  test("single filter: Free cancellation sends expected filters[0]", async ({ page, filtersPage }) => {
    await filtersPage.setRecommendedFilter(FILTERS.FREE_CANCELLATION.label, true);

    const request = await filtersPage.captureNextSearchRequest(() => filtersPage.triggerSearch());
    const parsed = parseSearchFiltersQuery(request.url());
    const freeCancellation = findFilterById(parsed, FILTERS.FREE_CANCELLATION.id);

    console.log("[Network][Single] Intercepted:", request.url());
    expect(parsed.endpoint).toBe("https://winwin.travel/api/v1/offers/search");
    expect(freeCancellation).toBeDefined();
    expect(freeCancellation).toEqual(
      expect.objectContaining({
        id: FILTERS.FREE_CANCELLATION.id,
        optionIDs: FILTERS.FREE_CANCELLATION.optionIDs,
      })
    );
  });

  test("multiple filters: Breakfast + Pets allowed send nested optionIDs", async ({ page, filtersPage }) => {
    await filtersPage.setRecommendedFilter(FILTERS.BREAKFAST.label, true);
    await filtersPage.setRecommendedFilter(FILTERS.PETS_ALLOWED.label, true);

    const request = await filtersPage.captureNextSearchRequest(() => filtersPage.triggerSearch());
    const parsed = parseSearchFiltersQuery(request.url());
    const breakfast = findFilterById(parsed, FILTERS.BREAKFAST.id);
    const petsAllowed = findFilterById(parsed, FILTERS.PETS_ALLOWED.id);

    console.log("[Network][Multiple] Intercepted:", request.url());
    expect(parsed.endpoint).toBe("https://winwin.travel/api/v1/offers/search");
    expect(breakfast).toEqual(
      expect.objectContaining({
        id: FILTERS.BREAKFAST.id,
        optionIDs: FILTERS.BREAKFAST.optionIDs,
      })
    );
    expect(petsAllowed).toEqual(
      expect.objectContaining({
        id: FILTERS.PETS_ALLOWED.id,
        optionIDs: FILTERS.PETS_ALLOWED.optionIDs,
      })
    );
  });

  test("price range filter: Total price < €500 sends PRICE_RANGE boundaries", async ({ page, filtersPage }) => {
    await filtersPage.setRecommendedFilter(FILTERS.PRICE_UNDER_500.label, true);

    const request = await filtersPage.captureNextSearchRequest(() => filtersPage.triggerSearch());
    const parsed = parseSearchFiltersQuery(request.url());
    const priceFilter = parsed.filters.find((filter) => filter.type === FILTERS.PRICE_UNDER_500.type);

    console.log("[Network][Price] Intercepted:", request.url());
    expect(parsed.endpoint).toBe("https://winwin.travel/api/v1/offers/search");
    expect(priceFilter).toEqual(
      expect.objectContaining({
        type: FILTERS.PRICE_UNDER_500.type,
        rangeLower: FILTERS.PRICE_UNDER_500.rangeLower,
        rangeUpper: FILTERS.PRICE_UNDER_500.rangeUpper,
      })
    );
  });

  test("combined filters: request contains all expected filter blocks", async ({ page, filtersPage }) => {
    await filtersPage.setRecommendedFilter(FILTERS.FREE_CANCELLATION.label, true);
    await filtersPage.setRecommendedFilter(FILTERS.BREAKFAST.label, true);
    await filtersPage.setRecommendedFilter(FILTERS.PETS_ALLOWED.label, true);
    await filtersPage.setRecommendedFilter(FILTERS.PRICE_UNDER_500.label, true);

    const request = await filtersPage.captureNextSearchRequest(() => filtersPage.triggerSearch());
    const parsed = parseSearchFiltersQuery(request.url());

    console.log("[Network][Combined] Intercepted:", request.url());
    expect(parsed.endpoint).toBe("https://winwin.travel/api/v1/offers/search");

    const freeCancellation = findFilterById(parsed, FILTERS.FREE_CANCELLATION.id);
    const breakfast = findFilterById(parsed, FILTERS.BREAKFAST.id);
    const petsAllowed = findFilterById(parsed, FILTERS.PETS_ALLOWED.id);
    const priceFilter = parsed.filters.find((filter) => filter.type === FILTERS.PRICE_UNDER_500.type);

    expect(freeCancellation?.optionIDs).toEqual(FILTERS.FREE_CANCELLATION.optionIDs);
    expect(breakfast?.optionIDs).toEqual(FILTERS.BREAKFAST.optionIDs);
    expect(petsAllowed?.optionIDs).toEqual(FILTERS.PETS_ALLOWED.optionIDs);
    expect(priceFilter).toEqual(
      expect.objectContaining({
        type: FILTERS.PRICE_UNDER_500.type,
        rangeLower: FILTERS.PRICE_UNDER_500.rangeLower,
        rangeUpper: FILTERS.PRICE_UNDER_500.rangeUpper,
      })
    );
  });

  test("reset filters: request has empty or missing filters[]", async ({ page, filtersPage }) => {
    await filtersPage.setRecommendedFilter(FILTERS.FREE_CANCELLATION.label, true);
    await filtersPage.setRecommendedFilter(FILTERS.BREAKFAST.label, true);
    await filtersPage.setRecommendedFilter(FILTERS.PETS_ALLOWED.label, true);
    await filtersPage.setRecommendedFilter(FILTERS.PRICE_UNDER_500.label, true);

    // Reset by toggling selected chips back off.
    await filtersPage.setRecommendedFilter(FILTERS.FREE_CANCELLATION.label, false);
    await filtersPage.setRecommendedFilter(FILTERS.BREAKFAST.label, false);
    await filtersPage.setRecommendedFilter(FILTERS.PETS_ALLOWED.label, false);
    await filtersPage.setRecommendedFilter(FILTERS.PRICE_UNDER_500.label, false);

    const request = await filtersPage.captureNextSearchRequest(() => filtersPage.triggerSearch());
    const parsed = parseSearchFiltersQuery(request.url());

    console.log("[Network][Reset] Intercepted:", request.url());
    console.log("[Network][Reset] Captured requests total:", requestLog.length);
    expect(parsed.endpoint).toBe("https://winwin.travel/api/v1/offers/search");
    expect(parsed.filters.length).toBe(0);
  });
});