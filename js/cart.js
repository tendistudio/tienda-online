// js/cart.js — lógica pura del carrito (sin DOM, sin localStorage, sin dependencias)

const clone = (cart) => ({ ...cart });

const stockLimit = (product) =>
  Number.isFinite(product.stock) ? product.stock : Infinity;

const hasSizes = (product) => Array.isArray(product?.sizes) && product.sizes.length > 0;
const hasColors = (product) => Array.isArray(product?.colors) && product.colors.length > 0;
const hasVariants = (product) => hasSizes(product) || hasColors(product);

export function variantKey(product, variant) {
  if (!product || !product.id) return "";
  if (!hasVariants(product)) return product.id;

  const size = hasSizes(product) ? variant?.size ?? "" : "";
  const color = hasColors(product) ? variant?.color ?? "" : "";
  return `${product.id}|${size}|${color}`;
}

// Devuelve la variante normalizada (solo las dimensiones del producto) o null si es inválida.
const cleanVariant = (product, variant) => {
  if (!hasVariants(product)) return {};

  const size = variant?.size;
  const color = variant?.color;

  if (hasSizes(product) && !product.sizes.includes(size)) return null;
  if (hasColors(product) && !product.colors.includes(color)) return null;

  const clean = {};
  if (hasSizes(product)) clean.size = size;
  if (hasColors(product)) clean.color = color;
  return clean;
};

// Suma las unidades del producto en el carrito, excluyendo la clave indicada.
const stockUsed = (cart, product, exceptKey = null) => {
  if (!hasVariants(product)) {
    return exceptKey === product.id ? 0 : Number(cart[product.id]) || 0;
  }

  const prefix = `${product.id}|`;
  let sum = 0;
  for (const [key, qty] of Object.entries(cart)) {
    if (key === exceptKey || !key.startsWith(prefix)) continue;
    sum += Number(qty) || 0;
  }
  return sum;
};

export function addItem(cart, product, qty = 1, variant) {
  if (!product || !product.id) return clone(cart);
  const clean = cleanVariant(product, variant);
  if (clean === null) return clone(cart);

  const key = variantKey(product, clean);
  const next = clone(cart);
  const current = Number(next[key]) || 0;
  const limit = stockLimit(product) - stockUsed(next, product, key);
  const desired = current + Math.floor(Number(qty) || 0);
  const capped = Math.min(desired, limit);

  if (capped <= 0) {
    delete next[key];
    return next;
  }

  next[key] = capped;
  return next;
}

export function setQty(cart, product, qty, variant) {
  if (!product || !product.id) return clone(cart);
  const clean = cleanVariant(product, variant);
  if (clean === null) return clone(cart);

  const key = variantKey(product, clean);
  const next = clone(cart);
  const requested = Math.floor(Number(qty) || 0);

  if (requested <= 0) {
    delete next[key];
    return next;
  }

  const limit = stockLimit(product) - stockUsed(next, product, key);
  const capped = Math.min(requested, limit);
  if (capped <= 0) {
    delete next[key];
    return next;
  }

  next[key] = capped;
  return next;
}

// Claves del carrito que pertenecen a un producto, en el orden del objeto.
const keysForProduct = (cart, product) => {
  if (!hasVariants(product)) {
    return product.id in cart ? [product.id] : [];
  }
  const prefix = `${product.id}|`;
  return Object.keys(cart).filter((key) => key.startsWith(prefix));
};

// Recorre `products` (no el carrito) para conservar el orden del catálogo
// e ignorar ids que ya no existen en la lista de productos.
export function cartLines(cart, products = []) {
  const lines = [];

  for (const product of products) {
    for (const key of keysForProduct(cart, product)) {
      const qty = Number(cart[key]) || 0;
      if (qty <= 0) continue;

      const line = { product, qty, subtotal: 0, key };

      if (hasVariants(product)) {
        const [, size = "", color = ""] = key.split("|");
        const variant = {};
        if (hasSizes(product) && size) variant.size = size;
        if (hasColors(product) && color) variant.color = color;
        line.variant = variant;
      }
      line.subtotal = unitPrice(product, line.variant) * qty;

      lines.push(line);
    }
  }

  return lines;
}

export function variantLabel(variant) {
  if (!variant) return "";
  return [variant.size, variant.color]
    .filter((v) => v !== undefined && v !== null && String(v).trim() !== "")
    .join(", ");
}

export function cartTotal(cart, products = []) {
  return cartLines(cart, products).reduce((sum, line) => sum + line.subtotal, 0);
}

export function cartCount(cart, products = []) {
  return cartLines(cart, products).reduce((sum, line) => sum + line.qty, 0);
}

// Separador de miles hecho a mano para no depender de la configuración regional.
export function formatPrice(n) {
  const value = Math.round(Number(n) || 0);
  const sign = value < 0 ? "-" : "";
  const digits = String(Math.abs(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}$${digits}`;
}

export function shippingCost(subtotal, choice, delivery = {}) {
  if (!choice) return null;
  if (choice.method === "pickup") return 0;
  if (choice.method !== "delivery") return null;

  const freeFrom = delivery?.freeFrom;
  if (freeFrom !== undefined && freeFrom !== null && Number.isFinite(Number(freeFrom))) {
    if (subtotal >= Number(freeFrom)) return 0;
  }

  const zones = Array.isArray(delivery?.zones) ? delivery.zones : [];
  const zone = zones.find((z) => z.id === choice.zone);
  if (!zone) return null;

  return Number(zone.cost) || 0;
}

export function missingForMinimum(subtotal, delivery = {}) {
  const raw = delivery?.minOrder;
  if (raw === undefined || raw === null || !Number.isFinite(Number(raw))) return 0;

  const min = Number(raw);
  if (min <= 0 || subtotal >= min) return 0;
  return min - subtotal;
}

export function missingForFreeShipping(subtotal, delivery = {}) {
  const raw = delivery?.freeFrom;
  if (raw === undefined || raw === null || !Number.isFinite(Number(raw))) return null;

  const freeFrom = Number(raw);
  return subtotal >= freeFrom ? 0 : freeFrom - subtotal;
}

const parseHHMM = (value) => {
  const [h, m] = String(value ?? "").split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
};

export function storeStatus(date, hours, timeZone) {
  if (!Array.isArray(hours) || hours.length === 0) {
    return { open: true, nextOpen: null };
  }

  const now = date instanceof Date ? date : new Date(date);

  // El día/hora se calculan en la zona del local, no en la del visitante.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(now);

  const part = (type) => parts.find((p) => p.type === type)?.value ?? "";
  const year = Number(part("year"));
  const month = Number(part("month"));
  const day = Number(part("day"));
  const hour = Number(part("hour")) % 24;
  const minute = Number(part("minute"));

  const today = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const current = hour * 60 + minute;

  for (const segment of hours) {
    if (!segment?.days?.includes(today)) continue;

    const open = parseHHMM(segment.open);
    const close = parseHHMM(segment.close);
    if (open === null || close === null) continue;

    if (current >= open && current < close) return { open: true, nextOpen: null };
  }

  for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
    const weekday = (today + dayOffset) % 7;
    let best = null;

    for (const segment of hours) {
      if (!segment?.days?.includes(weekday)) continue;

      const open = parseHHMM(segment.open);
      if (open === null) continue;
      // Si es hoy, solo sirven aperturas posteriores a la hora actual.
      if (dayOffset === 0 && open <= current) continue;

      if (best === null || open < best.minutes) {
        best = { minutes: open, time: segment.open };
      }
    }

    if (best) return { open: false, nextOpen: { dayOffset, time: best.time } };
  }

  return { open: false, nextOpen: null };
}

export function whatsappUrl(
  phone,
  cart,
  products,
  { name = "", notes = "", address = "", delivery, payment } = {}
) {
  const digits = String(phone ?? "").replace(/\D/g, "");
  const lines = cartLines(cart, products);

  const textLines = ["Hola! Quiero hacer este pedido:"];

  for (const { product, qty, subtotal, variant } of lines) {
    const label = variant ? variantLabel(variant) : "";
    const nameWithVariant = label ? `${product.name} (${label})` : product.name;
    textLines.push(`${qty} x ${nameWithVariant} - ${formatPrice(subtotal)}`);
  }

  const subtotal = cartTotal(cart, products);

  if (delivery) {
    textLines.push(`Subtotal: ${formatPrice(subtotal)}`);

    const label = String(delivery.label ?? "").trim();
    const cost = delivery.free ? 0 : Number(delivery.cost) || 0;

    if (delivery.free) textLines.push(`${label}: gratis`);
    else if (cost === 0) textLines.push(label);
    else textLines.push(`${label}: ${formatPrice(cost)}`);

    textLines.push(`Total: ${formatPrice(subtotal + cost)}`);
  } else {
    textLines.push(`Total: ${formatPrice(subtotal)}`);
  }

  const cleanPayment = String(payment ?? "").trim();
  const cleanName = String(name).trim();
  const cleanAddress = String(address).trim();
  const cleanNotes = String(notes).trim();

  if (cleanPayment) textLines.push(`Pago: ${cleanPayment}`);
  if (cleanName) textLines.push(`Nombre: ${cleanName}`);
  if (cleanAddress) textLines.push(`Dirección: ${cleanAddress}`);
  if (cleanNotes) textLines.push(`Notas: ${cleanNotes}`);

  const text = textLines.join("\n");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

// Porcentaje entero de descuento; 0 si no hay un precio anterior mayor al actual.
export function discountPercent(price, oldPrice) {
  return oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : 0;
}

// Precio de una unidad: algunos productos cuestan distinto según el tamaño (sizePrices)
export function unitPrice(product, variant) {
  return product.sizePrices?.[variant?.size] ?? product.price;
}
