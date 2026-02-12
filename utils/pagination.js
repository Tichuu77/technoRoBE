function toInteger(value, fallback) {
  const num = parseInt(value, 10);
  return Number.isNaN(num) ? fallback : num;
}

function buildPagination(total, page, limit) {
  const currentPage = toInteger(page, 1);
  const perPage = toInteger(limit, 10);
  const totalPages = Math.ceil((total || 0) / (perPage || 1)) || 1;

  return {
    currentPage,
    totalPages,
    totalRecords: total || 0,
    limit: perPage,
    hasNextPage: (total || 0) > 0 && currentPage < totalPages,
    hasPrevPage: currentPage > 1,
  };
}

module.exports = { buildPagination };