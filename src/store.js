import { categories as defaultCategories, products as defaultProducts } from "./products.js";

const STORAGE_KEY = "conectamix-store-v1";

export function createInitialStore() {
  return {
    products: structuredClone(defaultProducts),
    categories: structuredClone(defaultCategories),
    cart: [],
    favorites: [],
    settings: { storeName: "Conecta Mix", slogan: "Tudo o que você precisa em um só lugar!", whatsapp: "", banner: "./assets/conectamix-banner.jpg", lowStockThreshold: 5 }
  };
}

export function loadStore() {
  const fallback = createInitialStore();
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return fallback;
  try {
    const saved = JSON.parse(raw);
    return {
      ...fallback,
      ...saved,
      products: Array.isArray(saved.products) ? saved.products : fallback.products,
      categories: Array.isArray(saved.categories) ? saved.categories : fallback.categories,
      cart: Array.isArray(saved.cart) ? saved.cart : [],
      favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
      settings: { ...fallback.settings, ...(saved.settings || {}) }
    };
  } catch (error) {
    console.error("Não foi possível ler os dados da loja no armazenamento local.", error);
    return fallback;
  }
}

export function saveStore(store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function formatPrice(value) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}
