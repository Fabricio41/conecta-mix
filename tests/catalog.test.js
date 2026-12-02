import test from "node:test";
import assert from "node:assert/strict";
import { categories, products } from "../src/products.js";
import { calculateCart, filterProducts } from "../src/catalog.js";

test("the demonstration catalog contains at least 30 products across all 10 categories", () => {
  assert.equal(products.length, 30);
  assert.equal(categories.length, 10);
  assert.deepEqual(new Set(products.map((product) => product.categoryId)), new Set(categories.map((category) => category.id)));
});

test("catalog filters by search, category, and favorites", () => {
  assert.equal(filterProducts(products, { query: "fone" }).length, 2);
  assert.equal(filterProducts(products, { category: "som" }).length, 3);
  assert.deepEqual(filterProducts(products, { favorites: ["cm-001", "cm-030"] }).map((product) => product.id), ["cm-001", "cm-030"]);
  assert.equal(filterProducts(products, { query: "inexistente" }).length, 0);
});

test("cart totals cap quantities at available stock and ignore removed products", () => {
  const result = calculateCart([
    { productId: "cm-001", quantity: 3 },
    { productId: "missing", quantity: 4 }
  ], products);
  assert.deepEqual(result, { quantity: 3, total: 599.7 });

  const capped = calculateCart([{ productId: "cm-023", quantity: 99 }], products);
  assert.equal(capped.quantity, 4);
  assert.equal(capped.total, 1199.6);
});

test("cart ignores products with no available stock", () => {
  const result = calculateCart([{ productId: "sold-out", quantity: 1 }], [{ id: "sold-out", stock: 0, price: 20 }]);
  assert.deepEqual(result, { quantity: 0, total: 0 });
});
