import { calculateCart, filterProducts } from "./catalog.js";
import { formatPrice, loadStore, saveStore } from "./store.js";

const store = loadStore();
const state = { query: "", category: "all", favoritesOnly: false, sort: "featured" };
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const categoryById = (id) => store.categories.find((category) => category.id === id);
const imageFallback = "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=720&q=80";

function persist() {
  try {
    saveStore(store);
    return true;
  } catch (error) {
    console.error("Falha ao salvar alterações da loja.", error);
    toast("Não foi possível salvar. O armazenamento local pode estar cheio.");
    return false;
  }
}

function toast(message) {
  const region = $("#toast-region");
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  region.append(node);
  window.setTimeout(() => node.remove(), 3200);
}

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

function renderCategories() {
  $("#category-grid").innerHTML = store.categories.map((category) => `
    <button class="category-card" type="button" data-category="${category.id}">
      <span class="category-icon"><i data-lucide="${category.icon || "sparkles"}"></i></span>
      <span class="category-card-name">${category.shortName || category.name}</span>
      <span class="category-card-description">${category.description || "Explore esta categoria"}</span>
    </button>`).join("");
}

function cardMarkup(product) {
  const category = categoryById(product.categoryId);
  const favorite = store.favorites.includes(product.id);
  const available = Number(product.stock) > 0;
  const discounted = Number(product.oldPrice) > Number(product.price);
  const discount = discounted ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  return `<article class="product-card">
    <div class="product-photo">
      <img src="${escapeAttribute(product.image || imageFallback)}" alt="${escapeAttribute(product.name)}" loading="lazy" onerror="this.src='${imageFallback}'">
      ${discounted ? `<span class="discount-tag">-${discount}%</span>` : ""}
      ${product.isNew ? `<span class="new-tag">Novidade</span>` : ""}
      <button class="favorite-button ${favorite ? "is-favorite" : ""}" type="button" data-favorite="${product.id}" aria-label="${favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}"><i data-lucide="heart"></i></button>
    </div>
    <div class="product-info">
      <span class="product-category">${escapeHtml(category?.shortName || "Novidade")}</span>
      <button class="product-name" type="button" data-details="${product.id}">${escapeHtml(product.name)}</button>
      <p class="product-description">${escapeHtml(product.description)}</p>
      <div class="product-stock ${available ? "" : "out-of-stock"}"><span></span>${available ? `${product.stock} em estoque demonstrativo` : "Indisponível no momento"}</div>
      <div class="price-line">${discounted ? `<span class="old-price">${formatPrice(product.oldPrice)}</span>` : ""}<strong>${formatPrice(product.price)}</strong></div>
      <div class="card-actions">
        <button class="button button-add" type="button" data-add="${product.id}" ${available ? "" : "disabled"}><i data-lucide="shopping-cart"></i> Adicionar</button>
        <button class="icon-button details-button" type="button" data-details="${product.id}" aria-label="Ver detalhes de ${escapeAttribute(product.name)}"><i data-lucide="arrow-up-right"></i></button>
      </div>
    </div>
  </article>`;
}

function sortedProducts(products) {
  const copy = [...products];
  if (state.sort === "price-asc") return copy.sort((a, b) => a.price - b.price);
  if (state.sort === "price-desc") return copy.sort((a, b) => b.price - a.price);
  if (state.sort === "name") return copy.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  return copy.sort((a, b) => Number(b.featured) - Number(a.featured));
}

function renderProducts() {
  const allMatches = filterProducts(store.products, { query: state.query, category: state.category, favorites: state.favoritesOnly ? store.favorites : null });
  const offers = allMatches.filter((product) => Number(product.oldPrice) > Number(product.price)).slice(0, 4);
  const newProducts = allMatches.filter((product) => product.isNew).slice(0, 4);
  $("#offers-grid").innerHTML = offers.map(cardMarkup).join("");
  $("#offers-banner").classList.toggle("hidden", offers.length === 0);
  $("#ofertas").classList.toggle("hidden", offers.length === 0);
  $("#new-products-grid").innerHTML = newProducts.map(cardMarkup).join("");
  $("#novidades").classList.toggle("hidden", newProducts.length === 0);
  const products = sortedProducts(allMatches);
  $("#catalog-grid").innerHTML = products.map(cardMarkup).join("");
  $("#results-note").textContent = `${products.length} ${products.length === 1 ? "produto encontrado" : "produtos encontrados"}`;
  $("#empty-state").classList.toggle("hidden", products.length > 0);
  $("#catalog-grid").classList.toggle("hidden", products.length === 0);
  $("#catalog-title").textContent = state.favoritesOnly ? "Seus favoritos" : state.query ? "Resultados da busca" : state.category === "all" ? "Produtos em destaque" : (categoryById(state.category)?.name || "Produtos");
  $("#favorite-count").textContent = store.favorites.length;
  $$(".nav-category").forEach((button) => button.classList.toggle("is-active", button.dataset.category === state.category && !state.favoritesOnly));
  refreshIcons();
}

function updateCart() {
  const totals = calculateCart(store.cart, store.products);
  $("#cart-count").textContent = totals.quantity;
  $("#mobile-cart-count").textContent = totals.quantity;
  $("#drawer-cart-count").textContent = `(${totals.quantity})`;
  $("#cart-subtotal").textContent = formatPrice(totals.total);
  $("#cart-total").textContent = formatPrice(totals.total);
  const cartEmpty = store.cart.length === 0;
  $("#cart-empty").classList.toggle("hidden", !cartEmpty);
  $("#cart-summary").classList.toggle("hidden", cartEmpty);
  $("#cart-items").classList.toggle("hidden", cartEmpty);
  $("#cart-items").innerHTML = store.cart.map((item) => {
    const product = store.products.find((candidate) => candidate.id === item.productId);
    if (!product) return "";
    return `<article class="cart-item">
      <img src="${escapeAttribute(product.image || imageFallback)}" alt="" onerror="this.src='${imageFallback}'">
      <div class="cart-item-info"><strong>${escapeHtml(product.name)}</strong><span>${formatPrice(product.price)}</span>
        <div class="quantity-control"><button type="button" data-quantity="${product.id}" data-change="-1" aria-label="Diminuir quantidade">−</button><span>${item.quantity}</span><button type="button" data-quantity="${product.id}" data-change="1" aria-label="Aumentar quantidade" ${item.quantity >= product.stock ? "disabled" : ""}>+</button></div>
      </div>
      <button class="remove-item" type="button" data-remove="${product.id}" aria-label="Remover ${escapeAttribute(product.name)}"><i data-lucide="trash-2"></i></button>
    </article>`;
  }).join("");
  refreshIcons();
}

function addToCart(productId, amount = 1) {
  const product = store.products.find((candidate) => candidate.id === productId);
  if (!product || product.stock < 1) return toast("Este produto está sem estoque demonstrativo.");
  const current = store.cart.find((item) => item.productId === productId);
  if ((current?.quantity || 0) + amount > product.stock) return toast("A quantidade excede o estoque demonstrativo disponível.");
  if (current) current.quantity += amount;
  else store.cart.push({ productId, quantity: amount });
  if (!persist()) return;
  updateCart();
  toast(`${product.name} adicionado à sacola.`);
}

function openCart() {
  $("#overlay").classList.remove("hidden");
  $("#cart-drawer").classList.add("is-open");
  $("#cart-drawer").setAttribute("aria-hidden", "false");
  document.body.classList.add("has-overlay");
}

function closeCart() {
  $("#overlay").classList.add("hidden");
  $("#cart-drawer").classList.remove("is-open");
  $("#cart-drawer").setAttribute("aria-hidden", "true");
  document.body.classList.remove("has-overlay");
}

function openDetails(productId) {
  const product = store.products.find((candidate) => candidate.id === productId);
  if (!product) return;
  const category = categoryById(product.categoryId);
  const hasDiscount = Number(product.oldPrice) > Number(product.price);
  $("#product-detail").innerHTML = `
    <div class="detail-image"><img src="${escapeAttribute(product.image || imageFallback)}" alt="${escapeAttribute(product.name)}" onerror="this.src='${imageFallback}'"><span class="demo-chip">Imagem ilustrativa</span></div>
    <div class="detail-copy"><span class="product-category">${escapeHtml(category?.name || "Conecta Mix")}</span>
      <h2>${escapeHtml(product.name)}</h2><p class="detail-description">${escapeHtml(product.longDescription || product.description)}</p>
      <div class="product-stock ${product.stock > 0 ? "" : "out-of-stock"}"><span></span>${product.stock > 0 ? `${product.stock} unidades em estoque demonstrativo` : "Indisponível no momento"}</div>
      <div class="detail-price">${hasDiscount ? `<span class="old-price">${formatPrice(product.oldPrice)}</span>` : ""}<strong>${formatPrice(product.price)}</strong></div>
      <h3>Detalhes do produto</h3><ul class="spec-list">${(product.specs || []).map((spec) => `<li><i data-lucide="check"></i>${escapeHtml(spec)}</li>`).join("")}</ul>
      <div class="detail-actions"><button class="button button-primary" type="button" data-add="${product.id}" ${product.stock > 0 ? "" : "disabled"}><i data-lucide="shopping-cart"></i> Adicionar à sacola</button><button class="button button-outline ${store.favorites.includes(product.id) ? "is-favorite" : ""}" type="button" data-favorite="${product.id}"><i data-lucide="heart"></i> Favoritar</button></div>
      <p class="detail-disclaimer">Produto, disponibilidade e preço são fictícios e demonstrativos.</p>
    </div>`;
  $("#product-dialog").showModal();
  refreshIcons();
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}
function escapeAttribute(value = "") {
  return escapeHtml(value).replace(/`/g, "&#96;");
}

function toggleFavorite(productId) {
  store.favorites = store.favorites.includes(productId) ? store.favorites.filter((id) => id !== productId) : [...store.favorites, productId];
  if (!persist()) return;
  renderProducts();
  if ($("#product-dialog").open) openDetails(productId);
  toast(store.favorites.includes(productId) ? "Adicionado aos favoritos." : "Removido dos favoritos.");
}

function whatsappUrl(message) {
  const number = String(store.settings.whatsapp || "").replace(/\D/g, "");
  if (!number) {
    toast("Configure o WhatsApp da loja no painel demonstrativo antes de continuar.");
    return null;
  }
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

function contactWhatsApp() {
  const text = `Olá! Vim pela loja ${store.settings.storeName} e gostaria de mais informações.`;
  const url = whatsappUrl(text);
  if (url) window.open(url, "_blank", "noopener,noreferrer");
}

function checkout() {
  if (!store.cart.length) return;
  const totals = calculateCart(store.cart, store.products);
  const lines = store.cart.map((item) => {
    const product = store.products.find((candidate) => candidate.id === item.productId);
    return product ? `• ${product.name} — ${item.quantity} x ${formatPrice(product.price)} = ${formatPrice(product.price * item.quantity)}` : "";
  }).filter(Boolean);
  const message = [`Olá! Gostaria de consultar este pedido demonstrativo da ${store.settings.storeName}:`, "", ...lines, "", `Total estimado: ${formatPrice(totals.total)}`, "", "Sei que os valores e produtos são ilustrativos; gostaria de confirmar as informações."].join("\n");
  const url = whatsappUrl(message);
  if (url) window.open(url, "_blank", "noopener,noreferrer");
}

function initEvents() {
  $("#search-form").addEventListener("submit", (event) => {
    event.preventDefault();
    state.query = $("#search-input").value;
    state.favoritesOnly = false;
    renderProducts();
    $("#produtos").scrollIntoView({ behavior: "smooth" });
  });
  $("#search-input").addEventListener("input", () => {
    state.query = $("#search-input").value;
    state.favoritesOnly = false;
    renderProducts();
  });
  $("#mobile-search").addEventListener("click", () => {
    $("#search-input").focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  $("#sort-select").addEventListener("change", (event) => { state.sort = event.target.value; renderProducts(); });
  $("#favorites-filter").addEventListener("click", () => {
    state.favoritesOnly = !state.favoritesOnly;
    state.category = "all";
    renderProducts();
    $("#produtos").scrollIntoView({ behavior: "smooth" });
  });
  $("#clear-filters").addEventListener("click", () => {
    state.query = "";
    state.category = "all";
    state.favoritesOnly = false;
    $("#search-input").value = "";
    renderProducts();
  });
  document.addEventListener("click", (event) => {
    const target = event.target.closest("button, a");
    if (!target) return;
    if (target.dataset.category) {
      state.category = target.dataset.category;
      state.favoritesOnly = false;
      state.query = "";
      $("#search-input").value = "";
      renderProducts();
      $("#produtos").scrollIntoView({ behavior: "smooth" });
    }
    if (target.dataset.add) addToCart(target.dataset.add);
    if (target.dataset.details) openDetails(target.dataset.details);
    if (target.dataset.favorite) toggleFavorite(target.dataset.favorite);
    if (target.dataset.remove) {
      store.cart = store.cart.filter((item) => item.productId !== target.dataset.remove);
      persist();
      updateCart();
    }
    if (target.dataset.quantity) {
      const item = store.cart.find((entry) => entry.productId === target.dataset.quantity);
      const product = store.products.find((entry) => entry.id === target.dataset.quantity);
      if (item && product) {
        const nextQuantity = item.quantity + Number(target.dataset.change);
        if (nextQuantity < 1) store.cart = store.cart.filter((entry) => entry.productId !== item.productId);
        else if (nextQuantity <= product.stock) item.quantity = nextQuantity;
        else return toast("A quantidade excede o estoque demonstrativo disponível.");
        persist();
        updateCart();
      }
    }
    if (target.matches(".cart-trigger")) openCart();
    if (target.hasAttribute("data-close-cart")) closeCart();
    if (target.hasAttribute("data-close-dialog")) $("#product-dialog").close();
    if (target.hasAttribute("data-whatsapp")) contactWhatsApp();
    if (target.dataset.scroll) document.getElementById(target.dataset.scroll).scrollIntoView({ behavior: "smooth" });
  });
  $("#overlay").addEventListener("click", closeCart);
  $("#checkout-button").addEventListener("click", checkout);
  $("#product-dialog").addEventListener("click", (event) => { if (event.target === $("#product-dialog")) $("#product-dialog").close(); });
  $("#newsletter-form").addEventListener("submit", (event) => {
    event.preventDefault();
    toast("Cadastro demonstrativo concluído. Nenhum dado foi enviado.");
    event.currentTarget.reset();
  });
}

renderCategories();
renderProducts();
updateCart();
initEvents();
$(".hero-art img").src = store.settings.banner || "./assets/conectamix-banner.jpg";
$$("[data-store-name]").forEach((element) => { element.textContent = store.settings.storeName || "Conecta Mix"; });
$("#store-slogan").textContent = store.settings.slogan || "Tudo o que você precisa em um só lugar!";
$("#current-year").textContent = new Date().getFullYear();
refreshIcons();
