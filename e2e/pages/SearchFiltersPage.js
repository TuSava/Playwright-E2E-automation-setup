const { expect } = require("@playwright/test");



class SearchFiltersPage {
  constructor(page) {
    this.page = page;
    this.guestCounterTrigger = page.locator("[data-wwt-id='guests-search-select__trigger--button']");
    this.guestsOpenButton = page.locator("[data-wwt-id='guests-select__open--button']");
    this.guestsMenu = page.locator("[data-radix-menu-content][role='menu']");
    this.adultsContainer = page.locator("[data-wwt-id='guests-select__adults-number--input']");
    this.adultsInput = this.adultsContainer.locator("input[role='spinbutton']");
    this.adultsPlusButton = this.adultsContainer.locator("[data-wwt-id='number-counter__plus--button']");
    this.adultsMinusButton = this.adultsContainer.locator("[data-wwt-id='number-counter__minus--button']");
    this.petsContainer = page.locator("[data-wwt-id='guests-select__pets-number--input']");
    this.petsPlusButton = this.petsContainer.locator("[data-wwt-id='number-counter__plus--button']");
    this.petsMinusButton = this.petsContainer.locator("[data-wwt-id='number-counter__minus--button']");
    this.petsInput = this.petsContainer.locator("input[role='spinbutton']");
    this.filtersButton = page
      .locator("[data-wwt-id*='filters']")
      .or(page.getByRole("button", { name: /filter/i }))
      .or(page.locator("button").filter({ hasText: /^$/ }).nth(0));
    this.applyFiltersButton = page
      .getByRole("button", { name: /apply|confirm|show|search|done/i })
      .or(page.locator("[data-wwt-id*='apply']"))
      .or(page.locator("[data-wwt-id*='confirm']"));
  }

  async openHome(urlPath = "/") {
    await this.page.goto(urlPath);
    await this.page.waitForLoadState("domcontentloaded");
  }

  async openGuestsSelector() {
    if (await this.guestsOpenButton.first().isVisible().catch(() => false)) {
      await this.guestsOpenButton.first().click();
    } else {
      await this.guestCounterTrigger.click();
    }
    await expect(this.guestsMenu).toBeVisible();
  }

  async increasePetsCountByOne() {
    await expect(this.petsPlusButton).toBeVisible();
    await this.petsPlusButton.click();
    await expect(this.petsInput).toHaveAttribute("aria-valuenow", /1|[2-9]|10/);
  }

  async assertPetsSelectorsVisible() {
    await expect(this.guestsMenu.getByText(/Select pet type/i)).toBeVisible();
    await expect(this.guestsMenu.getByRole("button", { name: /dog/i })).toBeVisible();
    await expect(this.guestsMenu.getByRole("button", { name: /1\s*[-–]\s*5\s*kg/i })).toBeVisible();
  }

  async openWeightDialogFromGuests() {
    const weightTrigger = this.guestsMenu.getByRole("button", { name: /\d+\s*[-–<>]\s*\d*\s*kg|<\s*1\s*kg|>\s*20\s*kg/i }).first();
    await expect(weightTrigger).toBeVisible();
    await weightTrigger.click();
  }

  async selectWeightAndConfirm(weightLabel) {
    const weightDialog = this.page.getByRole("dialog", { name: /Weight/i });
    await expect(weightDialog).toBeVisible();

    const optionPattern = this._buildWeightPattern(weightLabel);
    const weightOption = weightDialog
      .getByRole("radio", { name: optionPattern })
      .or(weightDialog.locator("label").filter({ hasText: optionPattern }))
      .first();

    await expect(weightOption).toBeVisible();
    await weightOption.click();

    const confirmButton = weightDialog
      .locator("[data-wwt-id='select-confirm-button']")
      .or(weightDialog.getByRole("button", { name: /confirm/i }))
      .first();

    await expect(confirmButton).toBeVisible();
    await confirmButton.click();
    await expect(weightDialog).not.toBeVisible();
  }

  async assertSelectedWeightInGuests(weightLabel) {
    const weightPattern = this._buildWeightPattern(weightLabel);
    const selectedWeightInGuests = this.guestsMenu
      .getByRole("button", { name: weightPattern })
      .or(this.guestsMenu.locator("button").filter({ hasText: weightPattern }))
      .first();

    await expect(selectedWeightInGuests).toBeVisible();
  }

  async getAdultsCurrentValue() {
    await expect(this.adultsInput).toBeVisible();
    return this._readNumericValue(this.adultsInput);
  }

  async getAdultsMaxValue() {
    await expect(this.adultsInput).toBeVisible();
    return Number(await this.adultsInput.getAttribute("aria-valuemax"));
  }

  async increaseAdultsUntilValue(targetValue, maxGuard = 20) {
    await expect(this.adultsPlusButton).toBeVisible();
    await expect(this.adultsMinusButton).toBeVisible();
    await expect(this.adultsInput).toBeVisible();

    let lastValue = await this.getAdultsCurrentValue();
    for (let i = 0; i < maxGuard; i += 1) {
      if (lastValue >= targetValue) break;

      const plusDisabled = await this.adultsPlusButton.isDisabled();
      if (plusDisabled) break;

      await this.adultsPlusButton.click();
      const currentValue = await this.getAdultsCurrentValue();
      if (currentValue === lastValue) break;
      lastValue = currentValue;
    }

    return this.getAdultsCurrentValue();
  }

  async openAllFiltersPanel() {
    await this.filtersButton.first().click();
  }

  async openPetsSectionInFilters() {
    const petsSectionTrigger = this.page
      .getByRole("button", { name: /pets|dogs|animals/i })
      .or(this.page.locator("[data-wwt-id*='pets']"));

    if (await petsSectionTrigger.first().isVisible().catch(() => false)) {
      await petsSectionTrigger.first().click();
    }
  }

  async selectPetsOption(optionLabel) {
    const labelPatterns = this._buildPetsOptionPatterns(optionLabel);

    // Pets options may be inside collapsible content, so we reopen the section before searching.
    await this.openPetsSectionInFilters();

    for (const pattern of labelPatterns) {
      const option = this.page
        .getByRole("checkbox", { name: pattern })
        .or(this.page.getByRole("radio", { name: pattern }))
        .or(this.page.getByRole("button", { name: pattern }))
        .or(this.page.locator("[data-wwt-id*='pets']").filter({ hasText: pattern }))
        .or(this.page.locator("label,div,span").filter({ hasText: pattern }))
        .first();

      const visible = await option.isVisible().catch(() => false);
      if (!visible) continue;

      await option.scrollIntoViewIfNeeded().catch(() => {});
      await option.click();
      return option;
    }

    throw new Error(`Pets option not found in UI: ${optionLabel}`);
  }

  async assertPetsOptionSelected(optionLocator) {
    const ariaPressed = await optionLocator.getAttribute("aria-pressed");
    const ariaChecked = await optionLocator.getAttribute("aria-checked");
    const className = (await optionLocator.getAttribute("class")) || "";

    if (ariaChecked !== null) {
      await expect(optionLocator).toHaveAttribute("aria-checked", /true/i);
      return;
    }

    if (ariaPressed !== null) {
      await expect(optionLocator).toHaveAttribute("aria-pressed", /true/i);
      return;
    }

    await expect(className).toMatch(/selected|active|checked/i);
  }

  async applyFiltersAndCaptureRequest() {
    const requestPromise = this.page.waitForRequest((request) => {
      const url = request.url();
      const method = request.method();
      return method === "GET" && /(search|hotel|offer|listing|integration)/i.test(url);
    });

    await this.applyFiltersButton.click();
    const request = await requestPromise;
    return request.url();
  }

  async _readNumericValue(locator) {
    const ariaNow = await locator.getAttribute("aria-valuenow");
    const valueAttr = await locator.getAttribute("value");
    const rawText = `${ariaNow || ""} ${valueAttr || ""} ${(await locator.textContent()) || ""}`;
    const numberFromText = Number((rawText.match(/\d+/) || [0])[0]);
    if (!Number.isNaN(numberFromText) && numberFromText >= 0) return numberFromText;
    return 0;
  }

  _buildPetsOptionPatterns(optionLabel) {
    const escaped = optionLabel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const compact = optionLabel.replace(/\s+/g, "");
    const patterns = [new RegExp(escaped.replace(/\\\s+/g, "\\s*"), "i")];

    if (/dog/i.test(optionLabel) && /<\s*1/i.test(compact)) {
      patterns.push(/dog.*<\s*1\s*kg/i, /<\s*1\s*kg/i);
    }
    if (/dog/i.test(optionLabel) && /1[-–]\s*5/i.test(compact)) {
      patterns.push(/dog.*1\s*[-–]\s*5\s*kg/i, /1\s*[-–]\s*5\s*kg/i);
    }
    if (/dog/i.test(optionLabel) && /5[-–]\s*10/i.test(compact)) {
      patterns.push(/dog.*5\s*[-–]\s*10\s*kg/i, /5\s*[-–]\s*10\s*kg/i);
    }
    if (/dog/i.test(optionLabel) && /15[-–]\s*20/i.test(compact)) {
      patterns.push(/dog.*15\s*[-–]\s*20\s*kg/i, /15\s*[-–]\s*20\s*kg/i);
    }
    if (/dog/i.test(optionLabel) && />\s*20/i.test(compact)) {
      patterns.push(/dog.*>\s*20\s*kg/i, />\s*20\s*kg/i);
    }
    if (/other/i.test(optionLabel)) {
      patterns.push(/other/i);
    }

    return patterns;
  }

  _buildWeightPattern(weightLabel) {
    const normalized = weightLabel.replace(/\s+/g, " ").trim();
    if (/^5\s*[-–]\s*10\s*kg$/i.test(normalized)) return /5\s*[-–]\s*10\s*kg/i;
    if (/^15\s*[-–]\s*20\s*kg$/i.test(normalized)) return /15\s*[-–]\s*20\s*kg/i;
    if (/^>\s*20\s*kg$/i.test(normalized)) return />\s*20\s*kg/i;
    if (/^1\s*[-–]\s*5\s*kg$/i.test(normalized)) return /1\s*[-–]\s*5\s*kg/i;
    if (/^<\s*1\s*kg$/i.test(normalized)) return /<\s*1\s*kg/i;
    return new RegExp(normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s*"), "i");
  }

  // ... ваш существующий код ...

  _buildWeightPattern(weightLabel) {
    const normalized = weightLabel.replace(/\s+/g, " ").trim();
    if (/^5\s*[-–]\s*10\s*kg$/i.test(normalized)) return /5\s*[-–]\s*10\s*kg/i;
    if (/^15\s*[-–]\s*20\s*kg$/i.test(normalized)) return /15\s*[-–]\s*20\s*kg/i;
    if (/^>\s*20\s*kg$/i.test(normalized)) return />\s*20\s*kg/i;
    if (/^1\s*[-–]\s*5\s*kg$/i.test(normalized)) return /1\s*[-–]\s*5\s*kg/i;
    if (/^<\s*1\s*kg$/i.test(normalized)) return /<\s*1\s*kg/i;
    return new RegExp(normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s*"), "i");
  }

  // === ДОБАВЛЯЕМ НОВЫЕ МЕТОДЫ СЮДА ===

  async selectFilterByName(filterName) {
    // Ищем карточку/кнопку фильтра по точному совпадению текста
    const filterCard = this.page.getByRole('button', { name: filterName, exact: true });
    
    // Скроллим к элементу, если он вне зоны видимости (полезно для длинных списков)
    await filterCard.scrollIntoViewIfNeeded().catch(() => {});
    await filterCard.click();
  }

  async applyFilters() {
    // Кликаем по кнопке применения (она уже задана у вас в конструкторе)
    await this.applyFiltersButton.first().click();
    
    // Ждем, пока исчезнет спиннер/лоадер, чтобы UI стабилизировался.
    // Если на сайте лоадер выглядит иначе, обновите селектор 'svg.animate-spin'
    const loader = this.page.locator('svg.animate-spin'); 
    await loader.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {}); 
  }

}

module.exports = { SearchFiltersPage };
