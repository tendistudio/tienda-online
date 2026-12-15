// js/cart.js — lógica pura del carrito (sin DOM, sin localStorage, sin dependencias)

const clone = (cart) => ({ ...cart });

const stockLimit = (product) =>
  Number.isFinite(product.stock) ? product.stock : Infinity;

export function addItem(cart, product, qty = 1) {
  if (!product || !product.id) return clone(cart);

  const next = clone(cart);
  const current = Number(next[product.id]) || 0;
  const desired = current + Math.floor(Number(qty) || 0);
  const capped = Math.min(desired, stockLimit(product));

  if (capped <= 0) {
    delete next[product.id];
    return next;
  }

  next[product.id] = capped;
  return next;
}

export function setQty(cart, product, qty) {
  if (!product || !product.id) return clone(cart);

  const next = clone(cart);
  const requested = Math.floor(Number(qty) || 0);

  if (requested <= 0) {
    delete next[product.id];
    return next;
  }

  const capped = Math.min(requested, stockLimit(product));
  if (capped <= 0) {
    delete next[product.id];
    return next;
  }

  next[product.id] = capped;
  return next;
}

// Recorre `products` (no el carrito) para conservar el orden del catálogo
// e ignorar ids que ya no existen en la lista de productos.
export function cartLines(cart, products = []) {
  const lines = [];

  for (const product of products) {
    const qty = Number(cart[product.id]) || 0;
    if (qty <= 0) continue;

    lines.push({
      product,
      qty,
      subtotal: product.price * qty,
    });
  }

  return lines;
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

export function whatsappUrl(phone, cart, products, { name = "", notes = "" } = {}) {
  const digits = String(phone ?? "").replace(/\D/g, "");
  const lines = cartLines(cart, products);

  const textLines = ["Hola! Quiero hacer este pedido:"];

  for (const { product, qty, subtotal } of lines) {
    textLines.push(`${qty} x ${product.name} - ${formatPrice(subtotal)}`);
  }

  textLines.push(`Total: ${formatPrice(cartTotal(cart, products))}`);

  const cleanName = String(name).trim();
  const cleanNotes = String(notes).trim();

  if (cleanName) textLines.push(`Nombre: ${cleanName}`);
  if (cleanNotes) textLines.push(`Notas: ${cleanNotes}`);

  const text = textLines.join("\n");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

// Porcentaje entero de descuento; 0 si no hay un precio anterior mayor al actual.
export function discountPercent(price, oldPrice) {
  return oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : 0;
}
