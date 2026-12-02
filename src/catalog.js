export function getProductPrice(product) {
  return Number(product.price);
}

export function filterProducts(products, { query = "", category = "all", favorites = null } = {}) {
  const search = query.trim().toLocaleLowerCase("pt-BR");
  return products.filter((product) => {
    const matchesText = !search || `${product.name} ${product.description} ${product.categoryId}`.toLocaleLowerCase("pt-BR").includes(search);
    const matchesCategory = category === "all" || product.categoryId === category;
    const matchesFavorites = favorites === null || favorites.includes(product.id);
    return matchesText && matchesCategory && matchesFavorites;
  });
}

export function calculateCart(items, products) {
  return items.reduce((result, item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    if (!product || product.stock < 1) return result;
    const quantity = Math.min(Math.max(1, Number(item.quantity) || 1), product.stock);
    result.quantity += quantity;
    result.total += getProductPrice(product) * quantity;
    return result;
  }, { quantity: 0, total: 0 });
}
