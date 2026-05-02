function parsePrimitive(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  if (value !== "" && !Number.isNaN(Number(value))) return Number(value);
  return value;
}

function parseSearchFiltersQuery(urlString) {
  const url = new URL(urlString);
  const params = url.searchParams;

  const filtersByIndex = new Map();
  const nonFilterParams = {};

  for (const [key, rawValue] of params.entries()) {
    const value = parsePrimitive(rawValue);
    const filterMatch = key.match(/^filters\[(\d+)\]\.(\w+)(?:\[(\d+)\])?$/);

    if (!filterMatch) {
      nonFilterParams[key] = value;
      continue;
    }

    const [, indexStr, field, nestedIndexStr] = filterMatch;
    const index = Number(indexStr);

    if (!filtersByIndex.has(index)) {
      filtersByIndex.set(index, {});
    }

    const target = filtersByIndex.get(index);
    if (nestedIndexStr !== undefined) {
      if (!Array.isArray(target[field])) {
        target[field] = [];
      }
      target[field][Number(nestedIndexStr)] = value;
    } else {
      target[field] = value;
    }
  }

  const filters = [...filtersByIndex.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, filter]) => ({
      ...filter,
      optionIDs: Array.isArray(filter.optionIDs) ? filter.optionIDs.filter((v) => v !== undefined) : [],
    }));

  return {
    endpoint: `${url.origin}${url.pathname}`,
    rawQuery: url.search,
    filters,
    nonFilterParams,
  };
}

function findFilterById(parsed, id) {
  return parsed.filters.find((filter) => Number(filter.id) === Number(id));
}

module.exports = {
  parseSearchFiltersQuery,
  findFilterById,
};
