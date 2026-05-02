const { expect } = require("@playwright/test");

class FiltersPage {
  constructor(page) {
    this.page = page;
    this.recommendedFilters = page.locator("[data-wwt-id='main-search__recommended-filter--button']");
    this.searchButton = page
    .locator('[data-wwt-id="main-search_apply_button"]')
    .or(page.getByRole("button", { name: /search/i }));
    this.openFiltersButton = page
      .locator("[data-wwt-id='main-search__open-filter-button']")
      .or(page.getByRole("button", { name: /filter/i }));
  }

  async open(pathOrUrl) {
    await this.page.goto(pathOrUrl);
    await this.page.waitForLoadState("domcontentloaded");
    await expect(this.searchButton.first()).toBeVisible();
  }

  recommendedFilterByLabel(label) {
    return this.recommendedFilters.filter({ hasText: new RegExp(label, "i") }).first();
  }

  async isRecommendedFilterSelected(label) {
    const filter = this.recommendedFilterByLabel(label);
    await expect(filter).toBeVisible();

    const dataActive = await filter.getAttribute("data-active");
    if (dataActive !== null) {
      return dataActive === "true";
    }

    const className = (await filter.getAttribute("class")) || "";
    return /accent|primary|selected|active|checked/i.test(className);
  }

  async setRecommendedFilter(label, shouldBeSelected = true) {
    const filter = this.recommendedFilterByLabel(label);
    await expect(filter).toBeVisible();

    const isSelected = await this.isRecommendedFilterSelected(label);
    if (isSelected === shouldBeSelected) return;

    await filter.click();
    await expect
      .poll(async () => this.isRecommendedFilterSelected(label), {
        message: `Expected "${label}" selected state to become ${shouldBeSelected}`,
      })
      .toBe(shouldBeSelected);
  }

  async openFiltersPanel() {
    await expect(this.openFiltersButton.first()).toBeVisible();
    await this.openFiltersButton.first().click();
  }

  async triggerSearch() {
    await expect(this.searchButton.first()).toBeVisible();
    await this.searchButton.first().click();
  }

  async captureNextSearchRequest(triggerAction) {
    const requestPromise = this.page.waitForRequest(
      (request) =>
        request.method() === "GET" &&
        request.url().startsWith("https://winwin.travel/api/v1/offers/search"),
      { timeout: 20_000 }
    );

    await triggerAction();
    return requestPromise;
  }
}

module.exports = { FiltersPage };
