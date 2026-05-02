// e2e/data/filters.data.js

const FILTER_TEST_DATA = [
    { 
        name: 'Free cancellation', 
        expectedId: '18', 
        expectedOption: '1' 
    },
    { 
        name: 'Dogs allowed', 
        expectedId: '11', 
        expectedOption: '38' 
    }
    // Сюда можно добавить хоть 50 фильтров, тест сам их переберет
];

module.exports = { FILTER_TEST_DATA };