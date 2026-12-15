import { test } from "node:test";
import assert from "node:assert/strict";
import { addItem, setQty, cartLines, cartTotal, cartCount, formatPrice, whatsappUrl } from "../js/cart.js";

const leche = { id: "leche", name: "Leche entera 1L", price: 1200, stock: 3 };
const pan = { id: "pan", name: "Pan lactal", price: 2500, stock: 10 };
const agotado = { id: "yerba", name: "Yerba 1kg", price: 5000, stock: 0 };
const products = [leche, pan, agotado];

test("addItem suma cantidades y no modifica el carrito original", () => {
  const c0 = {};
  const c1 = addItem(c0, leche);
  const c2 = addItem(c1, leche, 1);
  assert.deepEqual(c0, {});
  assert.deepEqual(c2, { leche: 2 });
});

test("addItem no supera el stock y no agrega productos agotados", () => {
  assert.deepEqual(addItem({ leche: 2 }, leche, 5), { leche: 3 });
  assert.deepEqual(addItem({}, agotado), {});
});

test("setQty cambia la cantidad, respeta stock y borra con 0 o menos", () => {
  assert.deepEqual(setQty({ leche: 1 }, leche, 2), { leche: 2 });
  assert.deepEqual(setQty({ leche: 1 }, leche, 99), { leche: 3 });
  assert.deepEqual(setQty({ leche: 1, pan: 1 }, leche, 0), { pan: 1 });
  assert.deepEqual(setQty({ leche: 1 }, leche, -4), {});
});

test("cartLines, cartTotal y cartCount ignoran productos que ya no existen", () => {
  const cart = { leche: 2, pan: 1, borrado: 5 };
  assert.deepEqual(cartLines(cart, products), [
    { product: leche, qty: 2, subtotal: 2400, key: "leche" },
    { product: pan, qty: 1, subtotal: 2500, key: "pan" },
  ]);
  assert.equal(cartTotal(cart, products), 4900);
  assert.equal(cartCount(cart, products), 3);
});

test("formatPrice usa formato argentino sin decimales", () => {
  assert.equal(formatPrice(4900), "$4.900");
  assert.equal(formatPrice(150), "$150");
  assert.equal(formatPrice(1234567), "$1.234.567");
});

test("whatsappUrl arma el pedido con detalle, total y datos del cliente", () => {
  const url = whatsappUrl("+54 9 11 2345-6789", { leche: 2, pan: 1 }, products, { name: "Ana", notes: "Sin bolsa" });
  assert.ok(url.startsWith("https://wa.me/5491123456789?text="));
  const text = decodeURIComponent(url.split("?text=")[1]);
  assert.match(text, /2 x Leche entera 1L - \$2\.400/);
  assert.match(text, /1 x Pan lactal - \$2\.500/);
  assert.match(text, /Total: \$4\.900/);
  assert.match(text, /Ana/);
  assert.match(text, /Sin bolsa/);
});

test("discountPercent redondea el descuento y da 0 si no hay oferta válida", async () => {
  const { discountPercent } = await import("../js/cart.js");
  assert.equal(discountPercent(1700, 2000), 15);
  assert.equal(discountPercent(2999, 3333), 10);
  assert.equal(discountPercent(2000, undefined), 0);
  assert.equal(discountPercent(2000, 2000), 0);
  assert.equal(discountPercent(2500, 2000), 0);
});
