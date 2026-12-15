import {
  addItem,
  setQty,
  cartLines,
  cartTotal,
  cartCount,
  formatPrice,
  discountPercent,
  whatsappUrl,
} from "./cart.js";
import { STORE, PRODUCTS } from "./data.js";

const STORAGE_KEY = "minimarket-la-esquina.cart";

const CATEGORY_COLORS = {
  "Almacén": "#b45309",
  "Bebidas": "#0e7490",
  "Lácteos": "#1d4ed8",
  "Frutas y verduras": "#15803d",
  "Panadería": "#c2410c",
  "Limpieza": "#7e22ce",
};
const FALLBACK_COLOR = "#334155";

// Íconos SVG estáticos: se insertan con innerHTML pero nunca llevan datos.
const ICONS = {
  minus:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" focusable="false"><path d="M5 12h14"/></svg>',
  plus:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" focusable="false"><path d="M12 5v14M5 12h14"/></svg>',
  close:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7 7.5 20h9L17.5 7"/></svg>',
  share:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M12 15V4"/><path d="m8 8 4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>',
  link:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M10.5 13.5a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M13.5 10.5a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/></svg>',
  whatsapp:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M20.5 11.6a8.5 8.5 0 0 1-12.4 7.5L4 20.5l1.4-4.1a8.5 8.5 0 1 1 15.1-4.8Z"/><path d="M9.4 8.6c.2-.4.8-.4 1 0l.6 1.3c.2.4 0 .8-.3 1l-.4.3a5.3 5.3 0 0 0 2.3 2.3l.3-.4c.2-.3.6-.5 1-.3l1.3.6c.4.2.4.8 0 1-1.1.7-2.5.5-3.8-.4a8 8 0 0 1-3.3-4.5c-.2-.5-.1-.9.3-.9Z"/></svg>',
  facebook:
    '<svg viewBox="0 0 24 24" fill="currentColor" focusable="false"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.7c0-.9.3-1.5 1.6-1.5h1.6V4.5c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2H8.1v3h2.6V21h2.8Z"/></svg>',
};

/* ---------- referencias del DOM ---------- */
const storeNameEl = document.getElementById("store-name");
const searchInput = document.getElementById("search");
const chipsEl = document.getElementById("chips");
const gridEl = document.getElementById("grid");
const emptyEl = document.getElementById("empty");
const emptyResetBtn = document.getElementById("empty-reset");
const cartBtn = document.getElementById("cart-btn");
const cartBadge = document.getElementById("cart-badge");
const cartPanel = document.getElementById("cart-panel");
const overlay = document.getElementById("overlay");
const cartCloseBtn = document.getElementById("cart-close");
const cartEmptyEl = document.getElementById("cart-empty");
const cartContinueBtn = document.getElementById("cart-continue");
const cartFilledEl = document.getElementById("cart-filled");
const cartLinesEl = document.getElementById("cart-lines");
const cartTotalEl = document.getElementById("cart-total-price");
const customerName = document.getElementById("customer-name");
const customerNotes = document.getElementById("customer-notes");
const waLink = document.getElementById("wa-link");
const toastEl = document.getElementById("toast");
const shareMenu = document.getElementById("share-menu");
const footerAddress = document.getElementById("footer-address");
const footerHours = document.getElementById("footer-hours");
const footerIg = document.getElementById("footer-ig");
const footerFb = document.getElementById("footer-fb");

/* ---------- estado ---------- */
const CATEGORIES = [...new Set(PRODUCTS.map((p) => p.category))];
const productById = new Map(PRODUCTS.map((p) => [p.id, p]));
const state = { cart: loadCart(), query: "", category: "Todas" };
const cardRefs = new Map();
const chipButtons = [];

/* ---------- utilidades ---------- */
function normalize(text) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function iconNode(iconName) {
  const wrap = el("span", "icon");
  wrap.setAttribute("aria-hidden", "true");
  wrap.innerHTML = ICONS[iconName] || "";
  return wrap;
}

function iconButton(iconName, label, className = "icon-btn") {
  const btn = el("button", className);
  btn.type = "button";
  btn.setAttribute("aria-label", label);
  btn.append(iconNode(iconName));
  return btn;
}

let toastTimer = 0;
function showToast(message) {
  // Vaciar primero permite que el lector de pantalla repita el mismo aviso.
  toastEl.textContent = "";
  window.setTimeout(() => {
    toastEl.textContent = message;
  }, 30);
  toastEl.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), 2200);
}

/* ---------- persistencia ---------- */
function loadCart() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const cart = {};
    for (const [id, value] of Object.entries(parsed)) {
      const qty = Number(value);
      if (productById.has(id) && Number.isFinite(qty) && qty > 0) {
        cart[id] = Math.floor(qty);
      }
    }
    return cart;
  } catch {
    return {};
  }
}

function saveCart() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart));
  } catch {
    // Sin almacenamiento la tienda sigue funcionando, solo que no recuerda el carrito.
  }
}

/* ---------- carrito: acciones ---------- */
function commit(newCart, message) {
  state.cart = newCart;
  saveCart();
  updateCards();
  renderCart();
  if (message) showToast(message);
}

function buildCartLine({ product, qty, subtotal }) {
  const li = el("li", "cart-line");

  const head = el("div", "cart-line-head");
  const info = el("div", "cart-line-info");
  info.append(
    el("div", "cart-line-name", product.name),
    el("div", "cart-line-unit", `${formatPrice(product.price)} c/u`)
  );
  head.append(info, el("span", "cart-line-subtotal", formatPrice(subtotal)));

  const foot = el("div", "cart-line-foot");
  const qtyBox = el("div", "qty");
  const decBtn = iconButton("minus", `Quitar uno de ${product.name}`, "qty-btn");
  decBtn.dataset.action = "dec";
  decBtn.dataset.id = product.id;
  const incBtn = iconButton("plus", `Agregar uno más de ${product.name}`, "qty-btn");
  incBtn.dataset.action = "inc";
  incBtn.dataset.id = product.id;
  incBtn.disabled = qty >= product.stock;
  qtyBox.append(decBtn, el("span", "qty-num", String(qty)), incBtn);

  const removeBtn = iconButton("trash", `Quitar ${product.name} del carrito`, "icon-btn remove-btn");
  removeBtn.dataset.action = "remove";
  removeBtn.dataset.id = product.id;

  foot.append(qtyBox, removeBtn);
  li.append(head, foot);
  return li;
}

function updateWhatsAppLink() {
  waLink.href = whatsappUrl(STORE.whatsapp, state.cart, PRODUCTS, {
    name: customerName.value.trim(),
    notes: customerNotes.value.trim(),
  });
}

function renderCart(focusRequest) {
  const lines = cartLines(state.cart, PRODUCTS);
  const count = cartCount(state.cart, PRODUCTS);

  cartBadge.textContent = String(count);
  cartBtn.setAttribute(
    "aria-label",
    count === 1 ? "Abrir carrito, 1 producto" : `Abrir carrito, ${count} productos`
  );

  const isEmpty = lines.length === 0;
  cartEmptyEl.hidden = !isEmpty;
  cartFilledEl.hidden = isEmpty;

  const frag = document.createDocumentFragment();
  for (const line of lines) frag.append(buildCartLine(line));
  cartLinesEl.replaceChildren(frag);

  cartTotalEl.textContent = formatPrice(cartTotal(state.cart, PRODUCTS));
  updateWhatsAppLink();

  if (focusRequest) restoreCartFocus(focusRequest);
}

function restoreCartFocus({ id, action }) {
  if ((state.cart[id] ?? 0) <= 0) {
    const fallback = cartFilledEl.hidden
      ? cartContinueBtn
      : cartLinesEl.querySelector('[data-action="dec"]') || cartCloseBtn;
    fallback.focus();
    return;
  }
  const line = cartLinesEl.querySelector(`[data-id="${id}"]`)?.closest(".cart-line");
  if (!line) return;
  const preferredAction = action === "dec" ? "dec" : "inc";
  const candidates = [
    line.querySelector(`[data-action="${preferredAction}"]`),
    line.querySelector('[data-action="inc"]'),
    line.querySelector('[data-action="dec"]'),
    line.querySelector('[data-action="remove"]'),
  ];
  const target = candidates.find((node) => node && !node.disabled);
  if (target) target.focus();
}

/* ---------- tarjetas de producto ---------- */
function createCard(product) {
  const card = el("article", "card");
  card.dataset.id = product.id;
  card.dataset.category = product.category;

  const discount = discountPercent(product.price, product.oldPrice);
  if (discount > 0) card.classList.add("card--oferta");

  const media = el("div", "card-media");
  media.style.setProperty("--cat-color", CATEGORY_COLORS[product.category] || FALLBACK_COLOR);
  if (discount > 0) media.append(el("span", "discount", `-${discount}%`));

  const img = document.createElement("img");
  img.alt = product.name;
  img.loading = "lazy";
  img.decoding = "async";
  img.width = 480;
  img.height = 300;

  const placeholder = el("div", "placeholder");
  placeholder.hidden = true;
  placeholder.append(el("span", "placeholder-initial", product.name.trim().charAt(0).toUpperCase()));

  img.addEventListener("error", () => {
    img.remove();
    placeholder.hidden = false;
  });
  img.src = product.image;

  media.append(img, placeholder);

  const body = el("div", "card-body");
  const meta = el("div", "card-meta");
  meta.append(el("span", "price", formatPrice(product.price)));
  if (discount > 0) {
    meta.append(
      el("span", "sr-only", "Antes "),
      el("span", "price-old", formatPrice(product.oldPrice))
    );
  }
  if (product.stock === 0) {
    meta.append(el("span", "stock stock--out", "Sin stock"));
  } else if (product.stock <= 3) {
    meta.append(el("span", "stock stock--low", `¡Últimas ${product.stock}!`));
  }

  const actions = el("div", "card-actions");

  const addBtn = el("button", "btn btn-add", "Agregar");
  addBtn.type = "button";
  addBtn.setAttribute("aria-label", `Agregar ${product.name} al carrito`);
  addBtn.disabled = product.stock === 0;

  const qtyBox = el("div", "qty");
  qtyBox.hidden = true;
  const decBtn = iconButton("minus", `Quitar uno de ${product.name}`, "qty-btn");
  const qtyNum = el("span", "qty-num", "0");
  const incBtn = iconButton("plus", `Agregar uno más de ${product.name}`, "qty-btn");
  qtyBox.append(decBtn, qtyNum, incBtn);

  const shareBtn = iconButton("share", `Compartir ${product.name}`, "icon-btn");
  shareBtn.classList.add("share-btn");

  actions.append(addBtn, qtyBox, shareBtn);
  body.append(el("h3", "card-name", product.name), el("p", "card-desc", product.description), meta, actions);
  card.append(media, body);

  const ref = { card, product, addBtn, qtyBox, qtyNum, incBtn, decBtn };

  const focusQty = () => {
    if (!incBtn.disabled) incBtn.focus();
    else decBtn.focus();
  };

  addBtn.addEventListener("click", () => {
    if ((state.cart[product.id] ?? 0) >= product.stock) return;
    commit(addItem(state.cart, product, 1), "Agregado al carrito");
    focusQty();
  });

  incBtn.addEventListener("click", () => {
    const qty = state.cart[product.id] ?? 0;
    commit(setQty(state.cart, product, qty + 1));
    focusQty();
  });

  decBtn.addEventListener("click", () => {
    const qty = state.cart[product.id] ?? 0;
    commit(setQty(state.cart, product, qty - 1));
    if ((state.cart[product.id] ?? 0) <= 0) addBtn.focus();
  });

  shareBtn.addEventListener("click", () => shareProduct(product, shareBtn));

  return ref;
}

function updateCard(ref) {
  const qty = state.cart[ref.product.id] ?? 0;
  const inCart = qty > 0;
  ref.addBtn.hidden = inCart;
  ref.qtyBox.hidden = !inCart;
  ref.qtyNum.textContent = String(qty);
  ref.incBtn.disabled = qty >= ref.product.stock;
}

function updateCards() {
  for (const ref of cardRefs.values()) updateCard(ref);
}

function renderGrid() {
  const frag = document.createDocumentFragment();

  if (document.body.dataset.layout === "shelves") {
    let shelfIndex = 0;
    for (const category of CATEGORIES) {
      const section = el("section", "shelf");
      section.dataset.category = category;
      const titleId = `shelf-title-${shelfIndex}`;
      shelfIndex += 1;
      section.setAttribute("aria-labelledby", titleId);
      const title = el("h2", "shelf-title", category);
      title.id = titleId;
      const row = el("div", "shelf-row");
      section.append(title, row);

      for (const product of PRODUCTS) {
        if (product.category !== category) continue;
        const ref = createCard(product);
        cardRefs.set(product.id, ref);
        row.append(ref.card);
      }

      frag.append(section);
    }
  } else {
    for (const product of PRODUCTS) {
      const ref = createCard(product);
      cardRefs.set(product.id, ref);
      frag.append(ref.card);
    }
  }

  gridEl.append(frag);
}

/* ---------- filtros ---------- */
function renderChips() {
  const frag = document.createDocumentFragment();
  for (const name of ["Todas", ...CATEGORIES]) {
    const btn = el("button", "chip", name);
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(name === state.category));
    btn.addEventListener("click", () => {
      state.category = name;
      syncChips();
      applyFilters();
    });
    chipButtons.push({ btn, name });
    frag.append(btn);
  }
  chipsEl.append(frag);
}

function syncChips() {
  for (const { btn, name } of chipButtons) {
    btn.setAttribute("aria-pressed", String(name === state.category));
  }
}

function applyFilters() {
  const query = normalize(state.query.trim());
  let shown = 0;

  for (const ref of cardRefs.values()) {
    const matchesCategory = state.category === "Todas" || ref.product.category === state.category;
    const matchesQuery = !query || normalize(ref.product.name).includes(query);
    const visible = matchesCategory && matchesQuery;
    ref.card.hidden = !visible;
    if (visible) shown += 1;
  }

  if (document.body.dataset.layout === "shelves") {
    for (const section of gridEl.querySelectorAll("section.shelf")) {
      const cards = section.querySelectorAll(".card");
      const hasVisible = [...cards].some((card) => !card.hidden);
      section.hidden = !hasVisible;
    }
  }

  emptyEl.hidden = shown > 0;
}

function resetFilters() {
  state.query = "";
  state.category = "Todas";
  searchInput.value = "";
  syncChips();
  applyFilters();
}

/* ---------- compartir ---------- */
let shareMenuOpen = false;
let shareMenuAnchor = null;

function productUrl(id) {
  const url = new URL(window.location.href);
  url.hash = `producto=${encodeURIComponent(id)}`;
  return url.toString();
}

function onDocumentClickForShare(event) {
  if (shareMenu.contains(event.target)) return;
  if (shareMenuAnchor && shareMenuAnchor.contains(event.target)) return;
  closeShareMenu(false);
}

function onViewportChangeForShare() {
  closeShareMenu(false);
}

function closeShareMenu(restoreFocus) {
  if (!shareMenuOpen) return;
  const anchor = shareMenuAnchor;
  shareMenu.hidden = true;
  shareMenu.replaceChildren();
  shareMenuOpen = false;
  shareMenuAnchor = null;
  document.removeEventListener("click", onDocumentClickForShare);
  window.removeEventListener("resize", onViewportChangeForShare);
  window.removeEventListener("scroll", onViewportChangeForShare, true);
  if (restoreFocus && anchor) anchor.focus();
}

function shareLinkItem(iconName, label, href) {
  const link = document.createElement("a");
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("role", "menuitem");
  link.append(iconNode(iconName), el("span", null, label));
  return link;
}

async function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // cae al método antiguo
    }
  }
  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "");
  helper.style.position = "fixed";
  helper.style.opacity = "0";
  document.body.append(helper);
  helper.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  helper.remove();
  return ok;
}

function positionShareMenu(anchor) {
  shareMenu.hidden = false;
  const rect = anchor.getBoundingClientRect();
  const menuRect = shareMenu.getBoundingClientRect();
  const margin = 10;

  let left = rect.right - menuRect.width;
  left = Math.max(margin, Math.min(left, window.innerWidth - menuRect.width - margin));

  let top = rect.bottom + 8;
  if (top + menuRect.height > window.innerHeight - margin) {
    top = Math.max(margin, rect.top - menuRect.height - 8);
  }

  shareMenu.style.left = `${Math.round(left)}px`;
  shareMenu.style.top = `${Math.round(top)}px`;
}

function openShareMenu(anchor, url, product) {
  closeShareMenu(false);

  const text = `${product.name} — ${formatPrice(product.price)} en ${STORE.name}`;

  const wa = shareLinkItem(
    "whatsapp",
    "WhatsApp",
    `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`
  );
  const fb = shareLinkItem(
    "facebook",
    "Facebook",
    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
  );

  const copyBtn = el("button", null);
  copyBtn.type = "button";
  copyBtn.setAttribute("role", "menuitem");
  copyBtn.append(iconNode("link"), el("span", null, "Copiar link"));
  copyBtn.addEventListener("click", async () => {
    const ok = await copyToClipboard(url);
    closeShareMenu(true);
    showToast(ok ? "Link copiado" : "No pudimos copiar el link");
  });

  shareMenu.replaceChildren(wa, fb, copyBtn);
  shareMenuAnchor = anchor;
  shareMenuOpen = true;
  positionShareMenu(anchor);

  document.addEventListener("click", onDocumentClickForShare);
  window.addEventListener("resize", onViewportChangeForShare);
  window.addEventListener("scroll", onViewportChangeForShare, true);
}

async function shareProduct(product, anchor) {
  const url = productUrl(product.id);
  const data = {
    title: `${product.name} · ${STORE.name}`,
    text: `${product.name} — ${formatPrice(product.price)}`,
    url,
  };

  if (typeof navigator.share === "function") {
    try {
      await navigator.share(data);
    } catch {
      // el usuario canceló el diálogo nativo
    }
    return;
  }

  if (shareMenuOpen && shareMenuAnchor === anchor) {
    closeShareMenu(true);
    return;
  }
  openShareMenu(anchor, url, product);
}

/* ---------- panel del carrito ---------- */
let cartOpener = null;

function getFocusable(container) {
  return [...container.querySelectorAll('a[href], button, input, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((node) => !node.disabled && node.getClientRects().length > 0);
}

function trapFocus(event) {
  const focusables = getFocusable(cartPanel);
  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function openCart() {
  if (!cartPanel.hidden) return;
  cartOpener = document.activeElement instanceof HTMLElement ? document.activeElement : cartBtn;
  cartPanel.hidden = false;
  overlay.hidden = false;
  document.body.classList.add("no-scroll");
  cartBtn.setAttribute("aria-expanded", "true");
  cartCloseBtn.focus();
}

function closeCart(restoreFocus = true) {
  if (cartPanel.hidden) return;
  cartPanel.hidden = true;
  overlay.hidden = true;
  document.body.classList.remove("no-scroll");
  cartBtn.setAttribute("aria-expanded", "false");
  const target = cartOpener || cartBtn;
  cartOpener = null;
  if (restoreFocus) target.focus();
}

function onKeydown(event) {
  if (event.key === "Escape") {
    if (shareMenuOpen) {
      event.preventDefault();
      closeShareMenu(true);
      return;
    }
    if (!cartPanel.hidden) {
      event.preventDefault();
      closeCart();
    }
    return;
  }
  if (event.key === "Tab" && !cartPanel.hidden) trapFocus(event);
}

/* ---------- deep link #producto=<id> ---------- */
let highlightTimer = 0;

function handleHash() {
  const match = /^#producto=(.+)$/.exec(window.location.hash);
  if (!match) return;

  const id = decodeURIComponent(match[1]);
  const ref = cardRefs.get(id);
  if (!ref) return;

  if (ref.card.hidden) resetFilters();

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  ref.card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });

  ref.card.classList.remove("is-highlighted");
  void ref.card.offsetWidth; // reinicia la animación si se repite el hash
  ref.card.classList.add("is-highlighted");
  window.clearTimeout(highlightTimer);
  highlightTimer = window.setTimeout(() => ref.card.classList.remove("is-highlighted"), 1800);
}

/* ---------- eventos globales ---------- */
searchInput.addEventListener("input", () => {
  state.query = searchInput.value;
  applyFilters();
});

emptyResetBtn.addEventListener("click", () => {
  resetFilters();
  searchInput.focus();
});

cartBtn.addEventListener("click", openCart);
overlay.addEventListener("click", () => closeCart());

cartCloseBtn.append(iconNode("close"));
cartCloseBtn.addEventListener("click", () => closeCart());
cartContinueBtn.addEventListener("click", () => closeCart());

cartLinesEl.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-action]");
  if (!btn) return;
  const product = productById.get(btn.dataset.id);
  if (!product) return;
  const qty = state.cart[product.id] ?? 0;
  const action = btn.dataset.action;

  if (action === "inc") {
    commit(setQty(state.cart, product, qty + 1));
    renderCart({ id: product.id, action });
  } else if (action === "dec") {
    commit(setQty(state.cart, product, qty - 1));
    renderCart({ id: product.id, action });
  } else if (action === "remove") {
    commit(setQty(state.cart, product, 0));
    renderCart({ id: product.id, action });
  }
});

customerName.addEventListener("input", updateWhatsAppLink);
customerNotes.addEventListener("input", updateWhatsAppLink);

document.addEventListener("keydown", onKeydown);
window.addEventListener("hashchange", handleHash);

/* ---------- inicio ---------- */
document.title = `${STORE.name} · Pedidos por WhatsApp`;
storeNameEl.textContent = STORE.name;
footerAddress.textContent = STORE.address;
footerHours.textContent = STORE.hours;
footerIg.href = STORE.instagram;
footerFb.href = STORE.facebook;

renderChips();
renderGrid();
renderCart();
updateCards();
applyFilters();
handleHash();
