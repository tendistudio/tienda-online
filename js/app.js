import {
  addItem,
  setQty,
  cartLines,
  cartTotal,
  cartCount,
  formatPrice,
  discountPercent,
  shippingCost,
  missingForMinimum,
  missingForFreeShipping,
  storeStatus,
  variantLabel,
  whatsappUrl,
  unitPrice,
} from "./cart.js";
import { STORE, PRODUCTS } from "store-data";
import { loadSheetProducts } from "./sheet.js";

function slug(text) {
  return normalize(String(text))
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const STORE_SLUG = STORE.id || slug(STORE.name);
const STORAGE_KEY = `${STORE_SLUG}.cart`;
const CHECKOUT_KEY = `${STORE_SLUG}.checkout`;
const DAY_FALLBACK = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const CATEGORY_COLORS = STORE.categoryColors || {};
// Cada rubro nombra sus variantes a su manera (talle/medida/tamaño, color/metal)
const SIZE_LABEL = STORE.variantLabels?.size || "Talle";
const COLOR_LABEL = STORE.variantLabels?.color || "Color";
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
const heroEl = document.querySelector(".portada");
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
const cartSubtotalEl = document.getElementById("cart-subtotal");
const shippingLabelEl = document.getElementById("cart-shipping-label");
const shippingCostEl = document.getElementById("cart-shipping-cost");
const cartTotalEl = document.getElementById("cart-total-price");
const cartFooterEl = document.getElementById("cart-footer");
const cartFooterTotalEl = document.getElementById("cart-footer-total");
const cartBarEl = document.getElementById("cart-bar");
const cartBarCountEl = document.getElementById("cart-bar-count");
const cartBarTotalEl = document.getElementById("cart-bar-total");
const deliveryPickupRadio = document.getElementById("delivery-pickup");
const deliveryHomeRadio = document.getElementById("delivery-delivery");
const deliveryDetailsEl = document.getElementById("delivery-details");
const deliveryZoneEl = document.getElementById("delivery-zone");
const deliveryAddressEl = document.getElementById("delivery-address");
const paymentOptionsEl = document.getElementById("payment-options");
const paymentNoteEl = document.getElementById("payment-note");
const noticeMinEl = document.getElementById("notice-min");
const noticeFreeEl = document.getElementById("notice-free");
const customerName = document.getElementById("customer-name");
const customerNotes = document.getElementById("customer-notes");
const waLink = document.getElementById("wa-link");
const waHintEl = document.getElementById("wa-hint");
const toastEl = document.getElementById("toast");
const shareMenu = document.getElementById("share-menu");
const footerAddress = document.getElementById("footer-address");
const footerHours = document.getElementById("footer-hours");
const footerIg = document.getElementById("footer-ig");
const footerFb = document.getElementById("footer-fb");
const closedBannerEl = document.getElementById("closed-banner");
const closedNoteEl = document.getElementById("closed-note");
const productDialog = document.getElementById("product-dialog");
const pdClose = document.getElementById("pd-close");
const pdTrack = document.getElementById("pd-track");
const pdThumbs = document.getElementById("pd-thumbs");
const pdCategory = document.getElementById("pd-category");
const pdName = document.getElementById("pd-name");
const pdMeta = document.getElementById("pd-meta");
const pdDesc = document.getElementById("pd-desc");
const pdVariants = document.getElementById("pd-variants");
const pdActions = document.getElementById("pd-actions");

/* ---------- estado ---------- */
if (STORE.sheetCsvUrl) {
  try {
    const sheetProducts = await loadSheetProducts(STORE.sheetCsvUrl);
    if (Array.isArray(sheetProducts) && sheetProducts.length > 0) {
      PRODUCTS.splice(0, PRODUCTS.length, ...sheetProducts);
    } else {
      console.warn("La planilla no devolvió productos; se sigue con los de data.js.");
    }
  } catch (error) {
    console.warn("No se pudo leer la planilla; se sigue con los de data.js.", error);
  }
}

const CATEGORIES = [...new Set(PRODUCTS.map((p) => p.category))];
const productById = new Map(PRODUCTS.map((p) => [p.id, p]));
const state = { cart: loadCart(), checkout: loadCheckout(), query: "", category: "Todas" };
const cardRefs = new Map();
const chipButtons = [];
const paymentRadios = [];
const paymentTexts = new Map();
const bumpTimers = new WeakMap();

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

function bumpClass(node) {
  if (!node) return;
  node.classList.remove("is-bumped");
  void node.offsetWidth;
  node.classList.add("is-bumped");
  window.clearTimeout(bumpTimers.get(node));
  bumpTimers.set(
    node,
    window.setTimeout(() => node.classList.remove("is-bumped"), 600)
  );
}

function bumpCartTargets() {
  bumpClass(cartBarEl);
  bumpClass(cartBtn);
}

/* ---------- persistencia ---------- */
function loadCart() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const cart = {};
    for (const [key, value] of Object.entries(parsed)) {
      const id = key.split("|")[0];
      const qty = Number(value);
      if (productById.has(id) && Number.isFinite(qty) && qty > 0) {
        cart[key] = Math.floor(qty);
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

function loadCheckout() {
  const payments = STORE.payments || [];
  const zones = STORE.delivery?.zones || [];
  const fallback = {
    method: "pickup",
    zone: "",
    address: "",
    name: "",
    payment: payments[0] || "",
  };
  try {
    const raw = window.localStorage.getItem(CHECKOUT_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fallback;
    const method = parsed.method === "delivery" ? "delivery" : "pickup";
    const zone = zones.some((z) => z.id === parsed.zone) ? parsed.zone : "";
    const address = typeof parsed.address === "string" ? parsed.address.slice(0, 200) : "";
    const name = typeof parsed.name === "string" ? parsed.name.slice(0, 80) : "";
    const payment = payments.includes(parsed.payment) ? parsed.payment : fallback.payment;
    return { method, zone, address, name, payment };
  } catch {
    return fallback;
  }
}

function saveCheckout() {
  try {
    window.localStorage.setItem(CHECKOUT_KEY, JSON.stringify(state.checkout));
  } catch {
    // Sin almacenamiento se pierde el recuerdo de entrega y pago, nada más.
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

function parseCartKey(key) {
  const [id, size, color] = key.split("|");
  const variant = {};
  if (size) variant.size = size;
  if (color) variant.color = color;
  return { id, variant: Object.keys(variant).length > 0 ? variant : undefined };
}

function productStockInCart(product) {
  let total = 0;
  for (const [key, qty] of Object.entries(state.cart)) {
    if (key.split("|")[0] === product.id) total += qty;
  }
  return total;
}

function buildCartLine({ product, qty, subtotal, key, variant }) {
  const li = el("li", "cart-line");

  const head = el("div", "cart-line-head");
  const info = el("div", "cart-line-info");
  info.append(el("div", "cart-line-name", product.name));
  if (variant) info.append(el("div", "cart-line-variant", variantLabel(variant)));
  info.append(el("div", "cart-line-unit", `${formatPrice(unitPrice(product, variant))} c/u`));
  head.append(info, el("span", "cart-line-subtotal", formatPrice(subtotal)));

  const foot = el("div", "cart-line-foot");
  const qtyBox = el("div", "qty");
  const decBtn = iconButton("minus", `Quitar uno de ${product.name}`, "qty-btn");
  decBtn.dataset.action = "dec";
  decBtn.dataset.id = key;
  const incBtn = iconButton("plus", `Agregar uno más de ${product.name}`, "qty-btn");
  incBtn.dataset.action = "inc";
  incBtn.dataset.id = key;
  incBtn.disabled = qty >= product.stock;
  qtyBox.append(decBtn, el("span", "qty-num", String(qty)), incBtn);

  const removeBtn = iconButton("trash", `Quitar ${product.name} del carrito`, "icon-btn remove-btn");
  removeBtn.dataset.action = "remove";
  removeBtn.dataset.id = key;

  foot.append(qtyBox, removeBtn);
  li.append(head, foot);
  return li;
}

/* ---------- entrega, pago y ticket ---------- */
function deliveryConfig() {
  return STORE.delivery || {};
}

function zoneById(id) {
  const zones = deliveryConfig().zones || [];
  return zones.find((zone) => zone.id === id) || null;
}

function buildDeliveryPayload(method, zone, shipping) {
  if (method !== "delivery" || !zone) {
    return { label: "Retiro en el local", cost: 0 };
  }
  const cost = shipping ?? 0;
  const payload = { label: `Envío a ${zone.name}`, cost };
  if (cost === 0) payload.free = true;
  return payload;
}

const CASH_PAYMENT = "Efectivo";

function paymentDisplayLabel(payment, method) {
  if (payment !== CASH_PAYMENT) return payment;
  return method === "delivery" ? "Efectivo al recibir" : "Efectivo en el local";
}

function syncPaymentLabels(method) {
  for (const [payment, span] of paymentTexts) {
    span.textContent = paymentDisplayLabel(payment, method);
  }
}

function updateCheckout() {
  const config = deliveryConfig();
  const subtotal = cartTotal(state.cart, PRODUCTS);
  const minOrder = config.minOrder ?? 0;
  const method = state.checkout.method === "delivery" ? "delivery" : "pickup";
  const zone = method === "delivery" ? zoneById(state.checkout.zone) : null;

  syncPaymentLabels(method);

  const deliveryOption = method === "delivery"
    ? { method: "delivery", zone: state.checkout.zone || undefined }
    : { method: "pickup" };
  const shipping = shippingCost(subtotal, deliveryOption, config);
  const missingMin = missingForMinimum(subtotal, config);
  const missingFree = method === "delivery" ? missingForFreeShipping(subtotal, config) : null;

  // Ticket: subtotal y envío, y total con envío incluido.
  cartSubtotalEl.textContent = formatPrice(subtotal);
  if (method === "pickup") {
    shippingLabelEl.textContent = "Retiro en el local";
    shippingCostEl.textContent = "";
  } else if (!zone) {
    shippingLabelEl.textContent = "Envío a domicilio";
    shippingCostEl.textContent = "—";
  } else if (shipping === 0) {
    shippingLabelEl.textContent = `Envío ${zone.name}`;
    shippingCostEl.textContent = "gratis";
  } else {
    shippingLabelEl.textContent = `Envío ${zone.name}`;
    shippingCostEl.textContent = formatPrice(shipping ?? 0);
  }
  const totalText = formatPrice(subtotal + (shipping ?? 0));
  cartTotalEl.textContent = totalText;
  cartFooterTotalEl.textContent = totalText;
  cartBarTotalEl.textContent = totalText;

  deliveryDetailsEl.hidden = method !== "delivery";

  // Avisos a mano del almacenero.
  if (missingMin > 0) {
    noticeMinEl.textContent = `El pedido mínimo es ${formatPrice(minOrder)}. Te faltan ${formatPrice(missingMin)}.`;
    noticeMinEl.hidden = false;
  } else {
    noticeMinEl.textContent = "";
    noticeMinEl.hidden = true;
  }
  if (missingFree !== null && missingFree > 0) {
    noticeFreeEl.textContent = `Te faltan ${formatPrice(missingFree)} para el envío gratis.`;
    noticeFreeEl.hidden = false;
  } else {
    noticeFreeEl.textContent = "";
    noticeFreeEl.hidden = true;
  }

  // Botón de WhatsApp: se habilita solo con pedido mínimo y entrega completa.
  const address = state.checkout.address.trim();
  const missingParts = [];
  if (missingMin > 0) {
    missingParts.push(`Sumá ${formatPrice(missingMin)} más para llegar al mínimo.`);
  }
  if (method === "delivery") {
    if (!zone) missingParts.push("Elegí tu zona de envío.");
    if (!address) missingParts.push("Completá la dirección de entrega.");
  }

  if (missingParts.length === 0) {
    const options = {
      name: state.checkout.name.trim(),
      notes: customerNotes.value.trim(),
      payment: state.checkout.payment
        ? paymentDisplayLabel(state.checkout.payment, method)
        : undefined,
      delivery: buildDeliveryPayload(method, zone, shipping),
    };
    if (method === "delivery" && address) options.address = address;
    waLink.href = whatsappUrl(STORE.whatsapp, state.cart, PRODUCTS, options);
    waLink.removeAttribute("aria-disabled");
    waHintEl.textContent = "";
    waHintEl.hidden = true;
  } else {
    waLink.removeAttribute("href");
    waLink.setAttribute("aria-disabled", "true");
    waHintEl.textContent = missingParts.join(" ");
    waHintEl.hidden = false;
  }
}

function renderPaymentOptions() {
  const frag = document.createDocumentFragment();
  const payments = STORE.payments || [];
  const method = state.checkout.method === "delivery" ? "delivery" : "pickup";
  paymentTexts.clear();
  payments.forEach((label, index) => {
    const id = `payment-${index}`;
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "payment";
    input.id = id;
    input.value = label;
    input.addEventListener("change", () => {
      if (!input.checked) return;
      state.checkout.payment = label;
      saveCheckout();
      updateCheckout();
    });
    const row = el("label", "choice");
    row.htmlFor = id;
    const textSpan = el("span", null, paymentDisplayLabel(label, method));
    paymentTexts.set(label, textSpan);
    row.append(input, textSpan);
    paymentRadios.push(input);
    frag.append(row);
  });
  paymentOptionsEl.replaceChildren(frag);
  paymentNoteEl.textContent = STORE.paymentNote || "";
}

function renderZoneOptions() {
  const frag = document.createDocumentFragment();
  const empty = document.createElement("option");
  empty.value = "";
  empty.textContent = "Elegí tu zona";
  frag.append(empty);
  for (const zone of deliveryConfig().zones || []) {
    const option = document.createElement("option");
    option.value = zone.id;
    option.textContent = `${zone.name}: ${formatPrice(zone.cost)}`;
    frag.append(option);
  }
  deliveryZoneEl.replaceChildren(frag);
}

function syncCheckoutForm() {
  const method = state.checkout.method === "delivery" ? "delivery" : "pickup";
  deliveryPickupRadio.checked = method === "pickup";
  deliveryHomeRadio.checked = method === "delivery";
  deliveryZoneEl.value = state.checkout.zone || "";
  deliveryAddressEl.value = state.checkout.address || "";
  customerName.value = state.checkout.name || "";

  const payments = STORE.payments || [];
  if (!payments.includes(state.checkout.payment)) {
    state.checkout.payment = payments[0] || "";
  }
  for (const radio of paymentRadios) {
    radio.checked = radio.value === state.checkout.payment;
  }
}

function updateCartBar() {
  const count = cartCount(state.cart, PRODUCTS);
  const show = count > 0 && cartPanel.hidden;
  cartBarEl.hidden = !show;
  document.body.classList.toggle("has-cart-bar", show);
  cartBarCountEl.textContent = count === 1 ? "1 producto" : `${count} productos`;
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
  cartFooterEl.hidden = isEmpty;

  const frag = document.createDocumentFragment();
  for (const line of lines) frag.append(buildCartLine(line));
  cartLinesEl.replaceChildren(frag);

  updateCheckout();
  updateCartBar();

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
// Con precios por tamaño se muestra "Desde" hasta que se elige uno
function priceText(product, size) {
  if (product.sizePrices && !size) {
    return `Desde ${formatPrice(Math.min(product.price, ...Object.values(product.sizePrices)))}`;
  }
  return formatPrice(unitPrice(product, { size }));
}

function buildVariantPicker(product) {
  const picker = el("div", "variant-picker");
  const hint = el("p", "variant-hint");
  hint.setAttribute("aria-live", "polite");

  const selection = { size: "", color: "" };
  const groups = [];

  function syncGroup(group) {
    const selected = selection[group.kind];
    group.buttons.forEach((btn, index) => {
      const isSelected = group.options[index] === selected;
      btn.setAttribute("aria-checked", String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
    });
    if (!selected && group.buttons.length > 0) {
      group.buttons[0].tabIndex = 0;
    }
    if (group.kind === "color") {
      group.label.textContent = selected ? `${COLOR_LABEL}: ${selected}` : COLOR_LABEL;
    } else {
      group.label.textContent = SIZE_LABEL;
    }
  }

  function select(kind, option) {
    selection[kind] = option;
    const group = groups.find((g) => g.kind === kind);
    if (group) syncGroup(group);
    hint.textContent = "";
    picker.dispatchEvent(new CustomEvent("variantchange", { detail: { ...selection } }));
  }

  const kinds = [];
  if (Array.isArray(product.sizes) && product.sizes.length > 0) kinds.push("size");
  if (Array.isArray(product.colors) && product.colors.length > 0) kinds.push("color");

  for (const kind of kinds) {
    const options = kind === "size" ? product.sizes : product.colors;
    const labelText = kind === "size" ? SIZE_LABEL : COLOR_LABEL;

    const groupEl = el("div", "variant-group");
    groupEl.dataset.kind = kind;

    const label = el("span", "variant-label", labelText);
    const list = el("div", "variant-options");
    list.setAttribute("role", "radiogroup");
    list.setAttribute("aria-label", labelText);

    const buttons = options.map((option) => {
      const btn = el("button", "variant-option");
      btn.type = "button";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", "false");
      btn.tabIndex = -1;
      if (kind === "color") {
        btn.classList.add("variant-swatch");
        btn.setAttribute("aria-label", option);
        btn.title = option;
        btn.style.setProperty("--swatch", (STORE.colorHex && STORE.colorHex[option]) || "#999");
      } else {
        btn.textContent = option;
      }
      btn.addEventListener("click", () => select(kind, option));
      return btn;
    });

    const group = { kind, options, buttons, label, list };
    groups.push(group);

    list.addEventListener("keydown", (event) => {
      const current = buttons.indexOf(document.activeElement);
      if (current === -1) return;
      let next = -1;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        next = (current + 1) % buttons.length;
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        next = (current - 1 + buttons.length) % buttons.length;
      } else if (event.key === "Home") {
        next = 0;
      } else if (event.key === "End") {
        next = buttons.length - 1;
      }
      if (next === -1) return;
      event.preventDefault();
      select(kind, options[next]);
      buttons[next].focus();
    });

    list.append(...buttons);
    groupEl.append(label, list);
    picker.append(groupEl);

    if (options.length === 1) selection[kind] = options[0];
    syncGroup(group);
  }

  function firstMissing() {
    const missingSize = kinds.includes("size") && !selection.size;
    const missingColor = kinds.includes("color") && !selection.color;
    if (!missingSize && !missingColor) return null;
    const kind = missingSize ? "size" : "color";
    const group = groups.find((g) => g.kind === kind);
    const target = group.buttons.find((btn) => btn.tabIndex === 0) || group.buttons[0];
    const message = missingSize && missingColor
      ? `Elegí ${SIZE_LABEL.toLowerCase()} y ${COLOR_LABEL.toLowerCase()}`
      : `Elegí ${(missingSize ? SIZE_LABEL : COLOR_LABEL).toLowerCase()}`;
    return { message, focus: () => target.focus() };
  }

  function selectedVariant() {
    const variant = {};
    if (selection.size) variant.size = selection.size;
    if (selection.color) variant.color = selection.color;
    return variant;
  }

  return { picker, hint, firstMissing, selectedVariant };
}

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
  const nameHeading = el("h3", "card-name");
  const nameLink = el("a", "card-link", product.name);
  nameLink.href = `#producto=${encodeURIComponent(product.id)}`;
  nameLink.addEventListener("click", (event) => {
    event.preventDefault();
    history.replaceState(null, "", `#producto=${encodeURIComponent(product.id)}`);
    openProduct(product.id, nameLink);
  });
  nameHeading.append(nameLink);

  media.addEventListener("click", () => {
    history.replaceState(null, "", `#producto=${encodeURIComponent(product.id)}`);
    openProduct(product.id, nameLink);
  });

  const meta = el("div", "card-meta");
  const priceEl = el("span", "price", priceText(product));
  meta.append(priceEl);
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

  const shareBtn = iconButton("share", `Compartir ${product.name}`, "icon-btn");
  shareBtn.classList.add("share-btn");

  const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
  const hasColors = Array.isArray(product.colors) && product.colors.length > 0;
  const hasVariants = hasSizes || hasColors;

  if (hasVariants) {
    // Las opciones se eligen en la ficha: así las tarjetas quedan parejas, sin huecos
    addBtn.textContent = `Elegir ${(hasSizes ? SIZE_LABEL : COLOR_LABEL).toLowerCase()}`;
    addBtn.setAttribute("aria-label", `${addBtn.textContent} de ${product.name}`);
    actions.append(addBtn, shareBtn);
    body.append(nameHeading, el("p", "card-desc", product.description), meta, actions);
    card.append(media, body);

    const ref = { card, product, addBtn, hasVariants: true };

    addBtn.addEventListener("click", () => {
      history.replaceState(null, "", `#producto=${encodeURIComponent(product.id)}`);
      openProduct(product.id, addBtn);
    });
    shareBtn.addEventListener("click", () => shareProduct(product, shareBtn));

    return ref;
  }

  const qtyBox = el("div", "qty");
  qtyBox.hidden = true;
  const decBtn = iconButton("minus", `Quitar uno de ${product.name}`, "qty-btn");
  const qtyNum = el("span", "qty-num", "0");
  const incBtn = iconButton("plus", `Agregar uno más de ${product.name}`, "qty-btn");
  qtyBox.append(decBtn, qtyNum, incBtn);

  actions.append(addBtn, qtyBox, shareBtn);
  body.append(nameHeading, el("p", "card-desc", product.description), meta, actions);
  card.append(media, body);

  const ref = { card, product, addBtn, qtyBox, qtyNum, incBtn, decBtn };

  const focusQty = () => {
    if (!incBtn.disabled) incBtn.focus();
    else decBtn.focus();
  };

  addBtn.addEventListener("click", () => {
    if ((state.cart[product.id] ?? 0) >= product.stock) return;
    commit(addItem(state.cart, product, 1), "Agregado al carrito");
    bumpCartTargets();
    focusQty();
  });

  incBtn.addEventListener("click", () => {
    const qty = state.cart[product.id] ?? 0;
    commit(setQty(state.cart, product, qty + 1));
    bumpCartTargets();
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

let dialogOpener = null;
let lastInputWasPointer = false;
document.addEventListener("pointerdown", () => { lastInputWasPointer = true; }, true);
document.addEventListener("keydown", () => { lastInputWasPointer = false; }, true);
let dialogProduct = null;
let dialogAddBtn = null;
let dialogPicker = null;

function updateDialogAddState() {
  if (!dialogAddBtn || !dialogProduct) return;
  dialogAddBtn.disabled =
    dialogProduct.stock === 0 || productStockInCart(dialogProduct) >= dialogProduct.stock;
}

function updateCard(ref) {
  if (ref.hasVariants) {
    ref.addBtn.disabled =
      ref.product.stock === 0 || productStockInCart(ref.product) >= ref.product.stock;
    return;
  }
  const qty = state.cart[ref.product.id] ?? 0;
  const inCart = qty > 0;
  ref.addBtn.hidden = inCart;
  ref.qtyBox.hidden = !inCart;
  ref.qtyNum.textContent = String(qty);
  ref.incBtn.disabled = qty >= ref.product.stock;
}

function updateCards() {
  for (const ref of cardRefs.values()) updateCard(ref);
  updateDialogAddState();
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
  // Mientras se busca, la portada se oculta: en el celular ocupa toda la pantalla y los resultados quedaban fuera de vista
  if (heroEl) heroEl.hidden = query !== "";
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

  const text = `${product.name} — ${priceText(product)} en ${STORE.name}`;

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
    text: `${product.name} — ${priceText(product)}`,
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

/* ---------- ficha de producto ---------- */
function buildPlaceholder(product, extraClass = "") {
  const placeholder = el("div", extraClass ? `placeholder ${extraClass}` : "placeholder");
  placeholder.append(el("span", "placeholder-initial", product.name.trim().charAt(0).toUpperCase()));
  return placeholder;
}

function setCurrentThumb(index) {
  pdThumbs.querySelectorAll(".pd-thumb").forEach((thumb, i) => {
    thumb.setAttribute("aria-current", i === index ? "true" : "false");
  });
}

let galleryScrollRaf = 0;
function syncGalleryCurrent() {
  const slides = [...pdTrack.children];
  if (slides.length <= 1) {
    if (slides.length === 1) setCurrentThumb(0);
    return;
  }
  const trackRect = pdTrack.getBoundingClientRect();
  const center = trackRect.left + trackRect.width / 2;
  let index = 0;
  let best = Infinity;
  slides.forEach((slide, i) => {
    const rect = slide.getBoundingClientRect();
    const dist = Math.abs(rect.left + rect.width / 2 - center);
    if (dist < best) {
      best = dist;
      index = i;
    }
  });
  setCurrentThumb(index);
}

function onGalleryScroll() {
  if (galleryScrollRaf) return;
  galleryScrollRaf = window.requestAnimationFrame(() => {
    galleryScrollRaf = 0;
    syncGalleryCurrent();
  });
}

function openProduct(id, opener = null) {
  const product = productById.get(id);
  if (!product) return;

  dialogProduct = product;
  dialogOpener = opener || null;
  dialogAddBtn = null;
  dialogPicker = null;

  const images = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : [product.image];
  const total = images.length;

  const trackFrag = document.createDocumentFragment();
  images.forEach((src, index) => {
    const altText = `${product.name}, foto ${index + 1} de ${total}`;
    const img = document.createElement("img");
    img.className = "pd-img";
    img.alt = altText;
    img.decoding = "async";
    if (index > 0) img.loading = "lazy";
    img.addEventListener("error", () => {
      const placeholder = buildPlaceholder(product, "pd-img");
      placeholder.setAttribute("role", "img");
      placeholder.setAttribute("aria-label", altText);
      img.replaceWith(placeholder);
    });
    img.src = src;
    trackFrag.append(img);
  });
  pdTrack.replaceChildren(trackFrag);
  pdTrack.scrollLeft = 0;

  pdThumbs.replaceChildren();
  pdThumbs.hidden = total <= 1;
  if (total > 1) {
    const thumbsFrag = document.createDocumentFragment();
    images.forEach((src, index) => {
      const thumb = el("button", "pd-thumb");
      thumb.type = "button";
      thumb.setAttribute("aria-label", `Ver foto ${index + 1}`);
      thumb.setAttribute("aria-current", index === 0 ? "true" : "false");

      const thumbImg = document.createElement("img");
      thumbImg.alt = "";
      thumbImg.loading = "lazy";
      thumbImg.decoding = "async";
      thumbImg.addEventListener("error", () => {
        const placeholder = buildPlaceholder(product);
        placeholder.setAttribute("aria-hidden", "true");
        thumbImg.replaceWith(placeholder);
      });
      thumbImg.src = src;
      thumb.append(thumbImg);

      thumb.addEventListener("click", () => {
        const target = pdTrack.children[index];
        if (!target) return;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        target.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          inline: "start",
          block: "nearest",
        });
        setCurrentThumb(index);
      });

      thumbsFrag.append(thumb);
    });
    pdThumbs.append(thumbsFrag);
  }

  pdCategory.textContent = product.category;
  pdName.textContent = product.name;
  pdDesc.textContent = product.description;

  const discount = discountPercent(product.price, product.oldPrice);
  const metaFrag = document.createDocumentFragment();
  const pdPriceEl = el("span", "price", priceText(product));
  metaFrag.append(pdPriceEl);
  if (discount > 0) {
    metaFrag.append(
      el("span", "sr-only", "Antes "),
      el("span", "price-old", formatPrice(product.oldPrice))
    );
  }
  if (product.stock === 0) {
    metaFrag.append(el("span", "stock stock--out", "Sin stock"));
  } else if (product.stock <= 3) {
    metaFrag.append(el("span", "stock stock--low", `¡Últimas ${product.stock}!`));
  }
  pdMeta.replaceChildren(metaFrag);

  pdVariants.replaceChildren();
  const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
  const hasColors = Array.isArray(product.colors) && product.colors.length > 0;
  if (hasSizes || hasColors) {
    const picker = buildVariantPicker(product);
    picker.picker.addEventListener("variantchange", (e) => { pdPriceEl.textContent = priceText(product, e.detail.size); });
    dialogPicker = picker;
    pdVariants.append(picker.picker, picker.hint);
  }

  pdActions.replaceChildren();
  const addBtn = el("button", "btn btn-add", "Agregar al pedido");
  addBtn.type = "button";
  const shareBtn = iconButton("share", `Compartir ${product.name}`, "icon-btn");
  shareBtn.classList.add("share-btn");
  pdActions.append(addBtn, shareBtn);
  dialogAddBtn = addBtn;

  addBtn.addEventListener("click", () => {
    if (!dialogProduct) return;
    let chosen;
    if (dialogPicker) {
      const missing = dialogPicker.firstMissing();
      if (missing) {
        dialogPicker.hint.textContent = missing.message;
        missing.focus();
        return;
      }
      chosen = dialogPicker.selectedVariant();
    }
    if (productStockInCart(dialogProduct) >= dialogProduct.stock) return;
    if (dialogPicker) {
      commit(
        addItem(state.cart, dialogProduct, 1, chosen),
        `Agregado: ${dialogProduct.name} (${variantLabel(chosen)})`
      );
    } else {
      commit(addItem(state.cart, dialogProduct, 1), "Agregado al carrito");
    }
    bumpCartTargets();
  });

  shareBtn.addEventListener("click", () => shareProduct(product, shareBtn));

  updateDialogAddState();

  if (!productDialog.open) productDialog.showModal();
  syncGalleryCurrent();
}

function finishProductClose() {
  const opener = dialogOpener;
  dialogOpener = null;
  dialogProduct = null;
  dialogAddBtn = null;
  dialogPicker = null;

  if (/^#producto=/.test(window.location.hash)) {
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }

  if (opener && opener.isConnected && typeof opener.focus === "function") {
    opener.focus();
    // Si la ficha se abrió con mouse o dedo, el foco vuelve igual pero sin el recuadro de teclado
    if (lastInputWasPointer) {
      opener.style.outline = "none";
      opener.addEventListener("blur", () => { opener.style.outline = ""; }, { once: true });
    }
  }
}

function closeProductDialog() {
  if (productDialog.open) productDialog.close();
  finishProductClose();
}

/* ---------- panel del carrito ---------- */
let cartOpener = null;

function getFocusable(container) {
  return [...container.querySelectorAll('a[href], button, select, input, textarea, [tabindex]:not([tabindex="-1"])')]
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
  updateCartBar();
  cartCloseBtn.focus();
}

function closeCart(restoreFocus = true) {
  if (cartPanel.hidden) return;
  cartPanel.hidden = true;
  overlay.hidden = true;
  document.body.classList.remove("no-scroll");
  cartBtn.setAttribute("aria-expanded", "false");
  updateCartBar();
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

/* ---------- aviso de cerrado ---------- */
function weekdayNameInStore(date, dayOffset) {
  const shifted = new Date(date.getTime() + dayOffset * 24 * 60 * 60 * 1000);
  try {
    return new Intl.DateTimeFormat("es-AR", {
      weekday: "long",
      timeZone: STORE.timeZone,
    }).format(shifted);
  } catch {
    return DAY_FALLBACK[shifted.getDay()];
  }
}

function updateStoreStatus() {
  const now = new Date();
  const status = storeStatus(now, STORE.schedule, STORE.timeZone);

  if (status.open || !status.nextOpen) {
    closedBannerEl.hidden = true;
    closedNoteEl.textContent = "";
    return;
  }

  const { dayOffset, time } = status.nextOpen;
  let when;
  if (dayOffset === 0) when = `hoy a las ${time}`;
  else if (dayOffset === 1) when = `mañana a las ${time}`;
  else when = `el ${weekdayNameInStore(now, dayOffset)} a las ${time}`;

  closedNoteEl.textContent = `Ahora estamos cerrados. Abrimos ${when}. Podés dejar tu pedido y lo preparamos cuando abramos.`;
  closedBannerEl.hidden = false;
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

  openProduct(id, ref.card.querySelector(".card-link"));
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
cartBarEl.addEventListener("click", openCart);
overlay.addEventListener("click", () => closeCart());

cartCloseBtn.append(iconNode("close"));
cartCloseBtn.addEventListener("click", () => closeCart());
cartContinueBtn.addEventListener("click", () => closeCart());

pdClose.addEventListener("click", closeProductDialog);
productDialog.addEventListener("click", (event) => {
  if (event.target === productDialog) closeProductDialog();
});
productDialog.addEventListener("close", finishProductClose);
pdTrack.addEventListener("scroll", onGalleryScroll, { passive: true });

cartLinesEl.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-action]");
  if (!btn) return;
  const key = btn.dataset.id;
  const { id, variant } = parseCartKey(key);
  const product = productById.get(id);
  if (!product) return;
  const qty = state.cart[key] ?? 0;
  const action = btn.dataset.action;

  if (action === "inc") {
    commit(setQty(state.cart, product, qty + 1, variant));
    renderCart({ id: key, action });
  } else if (action === "dec") {
    commit(setQty(state.cart, product, qty - 1, variant));
    renderCart({ id: key, action });
  } else if (action === "remove") {
    commit(setQty(state.cart, product, 0, variant));
    renderCart({ id: key, action });
  }
});

customerName.addEventListener("input", () => {
  state.checkout.name = customerName.value;
  saveCheckout();
  updateCheckout();
});

customerNotes.addEventListener("input", updateCheckout);

for (const radio of [deliveryPickupRadio, deliveryHomeRadio]) {
  radio.addEventListener("change", () => {
    if (!radio.checked) return;
    state.checkout.method = radio.value === "delivery" ? "delivery" : "pickup";
    saveCheckout();
    updateCheckout();
  });
}

deliveryZoneEl.addEventListener("change", () => {
  state.checkout.zone = deliveryZoneEl.value;
  saveCheckout();
  updateCheckout();
});

deliveryAddressEl.addEventListener("input", () => {
  state.checkout.address = deliveryAddressEl.value;
  saveCheckout();
  updateCheckout();
});

document.addEventListener("keydown", onKeydown);
window.addEventListener("hashchange", handleHash);

/* ---------- inicio ---------- */
document.title = `${STORE.name} · Pedidos por WhatsApp`;
storeNameEl.textContent = STORE.name;
footerAddress.textContent = STORE.address;
footerHours.textContent = STORE.hours;
footerIg.href = STORE.instagram;
footerFb.href = STORE.facebook;

renderPaymentOptions();
renderZoneOptions();
syncCheckoutForm();

renderChips();
renderGrid();
renderCart();
updateCards();
applyFilters();
handleHash();

updateStoreStatus();
window.setInterval(updateStoreStatus, 60 * 1000);
