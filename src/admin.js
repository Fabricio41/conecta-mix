import { formatPrice, loadStore, saveStore, createInitialStore } from "./store.js";

const store = loadStore();
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const fallbackImage = "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=160&q=75";
const titles = { dashboard: "Visão geral", products: "Produtos", categories: "Categorias", settings: "Dados da loja" };
let productFilter = { query: "", categoryId: "all" };

function toast(message) {
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  $("#toast-region").append(node);
  window.setTimeout(() => node.remove(), 3300);
}
function icons() { if (window.lucide) window.lucide.createIcons(); }
function persist() {
  try { saveStore(store); return true; }
  catch (error) {
    console.error("Falha ao salvar alterações da loja.", error);
    toast("Não foi possível salvar. O armazenamento local pode estar cheio.");
    return false;
  }
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}
function escapeAttribute(value = "") { return escapeHtml(value).replace(/`/g, "&#96;"); }
function categoryName(id) { return store.categories.find((category) => category.id === id)?.name || "Sem categoria"; }
function categoryOptions(selected = "") {
  return store.categories.map((category) => `<option value="${escapeAttribute(category.id)}" ${category.id === selected ? "selected" : ""}>${escapeHtml(category.name)}</option>`).join("");
}
function stockMarkup(product) {
  const threshold = Number(store.settings.lowStockThreshold) || 0;
  const type = product.stock === 0 ? "out" : product.stock <= threshold ? "low" : "";
  const label = product.stock === 0 ? "Sem estoque" : `${product.stock} un.`;
  return `<span class="admin-stock ${type}"><i></i>${label}</span>`;
}

function renderDashboard() {
  const low = store.products.filter((product) => product.stock <= (Number(store.settings.lowStockThreshold) || 0)).sort((a, b) => a.stock - b.stock);
  const discounted = store.products.filter((product) => Number(product.oldPrice) > Number(product.price)).length;
  const categoryCount = store.categories.length;
  const metrics = [
    ["package", "Produtos cadastrados", store.products.length, "Itens no catálogo", ""],
    ["triangle-alert", "Estoque baixo", low.length, `Limite configurado: ${store.settings.lowStockThreshold}`, "orange"],
    ["badge-percent", "Em promoção", discounted, "Preços demonstrativos", "green"],
    ["shapes", "Categorias", categoryCount, "Seções da vitrine", "purple"]
  ];
  $("#dashboard-stats").innerHTML = metrics.map(([icon, label, value, note, color]) => `<article class="stat-card"><span class="stat-icon ${color}"><i data-lucide="${icon}"></i></span><span class="stat-copy"><span>${label}</span><strong>${value}</strong><small>${note}</small></span></article>`).join("");
  $("#low-stock-list").innerHTML = low.length ? low.slice(0, 5).map((product) => `<div class="low-stock-row"><div><img src="${escapeAttribute(product.image || fallbackImage)}" alt="" onerror="this.src='${fallbackImage}'"><span><strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(categoryName(product.categoryId))}</small></span></div><span class="stock-pill">${product.stock === 0 ? "Sem estoque" : `${product.stock} restantes`}</span></div>`).join("") : `<p class="form-hint">Nenhum produto abaixo do limite de estoque atual.</p>`;
  const featured = store.products.filter((product) => product.featured).slice(0, 4);
  $("#featured-list").innerHTML = `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Produto</th><th>Categoria</th><th>Preço</th><th>Estoque</th></tr></thead><tbody>${featured.map((product) => `<tr><td><span class="admin-product-name"><img src="${escapeAttribute(product.image || fallbackImage)}" alt="" onerror="this.src='${fallbackImage}'"><span><strong>${escapeHtml(product.name)}</strong><small>Em destaque</small></span></span></td><td>${escapeHtml(categoryName(product.categoryId))}</td><td>${formatPrice(product.price)}</td><td>${stockMarkup(product)}</td></tr>`).join("")}</tbody></table></div>`;
  $("#side-product-count").textContent = store.products.length;
}

function renderProductRows() {
  const query = productFilter.query.trim().toLocaleLowerCase("pt-BR");
  const matching = store.products.filter((product) => {
    const matchesText = !query || `${product.name} ${product.description}`.toLocaleLowerCase("pt-BR").includes(query);
    return matchesText && (productFilter.categoryId === "all" || product.categoryId === productFilter.categoryId);
  });
  $("#admin-product-count").textContent = `(${matching.length})`;
  $("#admin-product-rows").innerHTML = matching.length ? matching.map((product) => `<tr>
    <td><span class="admin-product-name"><img src="${escapeAttribute(product.image || fallbackImage)}" alt="" onerror="this.src='${fallbackImage}'"><span><strong>${escapeHtml(product.name)}</strong><small>${product.featured ? "Em destaque" : "Catálogo"}</small></span></span></td>
    <td>${escapeHtml(categoryName(product.categoryId))}</td><td>${formatPrice(product.price)}${Number(product.oldPrice) > Number(product.price) ? `<small class="old-price">${formatPrice(product.oldPrice)}</small>` : ""}</td>
    <td>${stockMarkup(product)}</td><td><span class="table-actions"><button type="button" data-edit-product="${escapeAttribute(product.id)}" aria-label="Editar ${escapeAttribute(product.name)}"><i data-lucide="pencil"></i></button><button class="delete" type="button" data-delete-product="${escapeAttribute(product.id)}" aria-label="Excluir ${escapeAttribute(product.name)}"><i data-lucide="trash-2"></i></button></span></td>
  </tr>`).join("") : `<tr><td class="table-empty" colspan="5">Nenhum produto corresponde à busca.</td></tr>`;
  icons();
}

function renderCategories() {
  $("#category-admin-list").innerHTML = store.categories.map((category) => {
    const count = store.products.filter((product) => product.categoryId === category.id).length;
    return `<div class="category-admin-item"><span><i data-lucide="${escapeAttribute(category.icon || "shapes")}"></i></span><div><strong>${escapeHtml(category.name)}</strong><small>${count} ${count === 1 ? "produto" : "produtos"}</small></div><button type="button" data-delete-category="${escapeAttribute(category.id)}" ${count > 0 ? "disabled title='A categoria possui produtos vinculados'" : "title='Excluir categoria'"} aria-label="Excluir ${escapeAttribute(category.name)}"><i data-lucide="trash-2"></i></button></div>`;
  }).join("");
  const filter = $("#admin-category-filter");
  const currentFilter = filter.value || "all";
  filter.innerHTML = `<option value="all">Todas as categorias</option>${categoryOptions()}`;
  filter.value = store.categories.some((category) => category.id === currentFilter) ? currentFilter : "all";
  const editorCategory = $("#product-form").elements.categoryId;
  const editorValue = editorCategory.value;
  editorCategory.innerHTML = categoryOptions(editorValue);
  icons();
}

function renderAll() {
  renderDashboard();
  renderProductRows();
  renderCategories();
  $("#banner-preview").src = store.settings.banner || "./assets/conectamix-banner.jpg";
  icons();
}

function switchTab(tab) {
  $$(".admin-tab").forEach((button) => button.classList.toggle("is-active", button.dataset.tab === tab));
  $$(".admin-panel").forEach((panel) => panel.classList.toggle("is-current", panel.dataset.panel === tab));
  $("#page-title").textContent = titles[tab] || "Painel";
  if (tab === "products") renderProductRows();
  if (tab === "settings") fillSettings();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function fillSettings() {
  const form = $("#settings-form");
  for (const key of ["storeName", "slogan", "whatsapp", "lowStockThreshold"]) form.elements[key].value = store.settings[key] ?? "";
  $("#banner-form").elements.banner.value = store.settings.banner || "";
}

function openEditor(product = null) {
  const form = $("#product-form");
  form.reset();
  renderCategories();
  $("#editor-title").textContent = product ? "Editar produto" : "Novo produto";
  form.elements.id.value = product?.id || "";
  form.elements.name.value = product?.name || "";
  form.elements.categoryId.value = product?.categoryId || store.categories[0]?.id || "";
  form.elements.description.value = product?.description || "";
  form.elements.longDescription.value = product?.longDescription || "";
  form.elements.price.value = product?.price ?? "";
  form.elements.oldPrice.value = product?.oldPrice ?? "";
  form.elements.stock.value = product?.stock ?? 0;
  form.elements.image.value = product?.image || "";
  form.elements.specs.value = (product?.specs || []).join(", ");
  form.elements.featured.checked = Boolean(product?.featured);
  $("#product-editor").showModal();
  icons();
}

function slugify(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function readImageFile(file, limit) {
  if (!file.type.startsWith("image/")) return Promise.reject(new Error("Selecione um arquivo de imagem."));
  if (file.size > limit) return Promise.reject(new Error(`A imagem deve ter no máximo ${Math.floor(limit / 1024)} KB.`));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo de imagem."));
    reader.readAsDataURL(file);
  });
}

function initEvents() {
  document.addEventListener("click", (event) => {
    const target = event.target.closest("button");
    if (!target) return;
    if (target.dataset.tab) switchTab(target.dataset.tab);
    if (target.dataset.go) switchTab(target.dataset.go);
    if (target.id === "new-product") openEditor();
    if (target.dataset.editProduct) {
      const product = store.products.find((item) => item.id === target.dataset.editProduct);
      if (product) openEditor(product);
    }
    if (target.dataset.deleteProduct) {
      const product = store.products.find((item) => item.id === target.dataset.deleteProduct);
      if (product && window.confirm(`Excluir "${product.name}" do catálogo demonstrativo?`)) {
        store.products = store.products.filter((item) => item.id !== product.id);
        store.cart = store.cart.filter((item) => item.productId !== product.id);
        store.favorites = store.favorites.filter((id) => id !== product.id);
        if (persist()) { renderAll(); toast("Produto removido do catálogo."); }
      }
    }
    if (target.dataset.deleteCategory) {
      const category = store.categories.find((item) => item.id === target.dataset.deleteCategory);
      if (!category || store.products.some((product) => product.categoryId === category.id)) return;
      if (window.confirm(`Excluir a categoria "${category.name}"?`)) {
        store.categories = store.categories.filter((item) => item.id !== category.id);
        if (persist()) { renderAll(); toast("Categoria removida."); }
      }
    }
    if (target.hasAttribute("data-close-editor")) $("#product-editor").close();
    if (target.id === "reset-store") {
      if (window.confirm("Restaurar os dados de exemplo? Suas alterações locais serão substituídas.")) {
        const fresh = createInitialStore();
        Object.assign(store, fresh);
        if (persist()) { renderAll(); fillSettings(); toast("Dados demonstrativos restaurados."); }
      }
    }
  });
  $("#product-editor").addEventListener("click", (event) => { if (event.target === $("#product-editor")) $("#product-editor").close(); });
  $("#admin-search").addEventListener("input", (event) => { productFilter.query = event.target.value; renderProductRows(); });
  $("#admin-category-filter").addEventListener("change", (event) => { productFilter.categoryId = event.target.value; renderProductRows(); });

  $("#product-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const price = Number(values.price);
    const oldPrice = Number(values.oldPrice) || price;
    const stock = Number(values.stock);
    if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) return toast("Confira preço e estoque: use valores válidos.");
    if (oldPrice < price) return toast("O preço normal deve ser igual ou maior que o preço promocional.");
    const existing = store.products.find((product) => product.id === values.id);
    let image = values.image.trim();
    const imageFile = form.elements.imageFile.files[0];
    if (imageFile) {
      try { image = await readImageFile(imageFile, 350 * 1024); }
      catch (error) { return toast(error.message); }
    }
    const product = {
      ...(existing || {}),
      id: existing?.id || `cm-custom-${Date.now()}`,
      name: values.name.trim(),
      categoryId: values.categoryId,
      description: values.description.trim(),
      longDescription: values.longDescription.trim() || values.description.trim(),
      price,
      oldPrice,
      stock,
      image,
      specs: values.specs.split(",").map((item) => item.trim()).filter(Boolean),
      featured: form.elements.featured.checked,
      isNew: form.elements.isNew.checked,
      createdAt: existing?.createdAt || new Date().toISOString()
    };
    if (!product.image) return toast("Informe uma URL ou caminho de imagem para o produto.");
    if (existing) store.products[store.products.findIndex((item) => item.id === existing.id)] = product;
    else store.products.unshift(product);
    if (persist()) {
      $("#product-editor").close();
      renderAll();
      toast(existing ? "Produto atualizado." : "Produto adicionado ao catálogo.");
    }
  });

  $("#category-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const id = slugify(values.name);
    if (!id) return toast("Informe um nome válido para a categoria.");
    if (store.categories.some((category) => category.id === id)) return toast("Já existe uma categoria com esse nome.");
    store.categories.push({ id, name: values.name.trim(), shortName: values.name.trim(), icon: slugify(values.icon) || "shapes", description: values.description.trim() || "Explore esta categoria" });
    if (persist()) { event.currentTarget.reset(); event.currentTarget.elements.icon.value = "shapes"; renderAll(); toast("Categoria adicionada."); }
  });

  $("#settings-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const number = values.whatsapp.replace(/\D/g, "");
    if (number && (number.length < 10 || number.length > 15)) return toast("Informe um número de WhatsApp com DDD e código do país.");
    store.settings = { ...store.settings, storeName: values.storeName.trim(), slogan: values.slogan.trim(), whatsapp: number, lowStockThreshold: Number(values.lowStockThreshold) };
    if (persist()) { renderAll(); toast("Dados da loja salvos neste navegador."); }
  });

  $("#banner-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const file = form.elements.bannerFile.files[0];
    let banner = form.elements.banner.value.trim();
    if (file) {
      try {
        banner = await readImageFile(file, 500 * 1024);
      } catch (error) {
        console.error("Falha ao carregar o banner enviado.", error);
        return toast("Não foi possível ler o arquivo de imagem.");
      }
    }
    if (!banner) return toast("Informe o endereço ou selecione uma imagem para o banner.");
    store.settings.banner = banner;
    if (persist()) { renderAll(); toast("Banner atualizado."); }
  });
}

renderAll();
fillSettings();
initEvents();
