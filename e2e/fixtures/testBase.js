// e2e/fixtures/testBase.js
const base = require('@playwright/test');
const { FiltersPage } = require('../pages/FiltersPage'); // Твой актуальный импорт

const test = base.test.extend({
    // 1. Глушим аналитику для стабильности и скорости
    page: async ({ page }, use) => {
        await page.route('**/*google-analytics.com/*', route => route.abort());
        await page.route('**/*clarity.ms/*', route => route.abort()); 
        await use(page);
    },

    // 2. Внедряем твой Page Object автоматически
    filtersPage: async ({ page }, use) => {
        await use(new FiltersPage(page));
    }
});

module.exports = { test, expect: base.expect };