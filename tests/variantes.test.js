import { test } from "node:test";
import assert from "node:assert/strict";
import { addItem, setQty, cartLines, cartCount, cartTotal, variantLabel, whatsappUrl } from "../js/cart.js";

const remera = { id: "remera", name: "Remera básica", price: 9000, stock: 5, sizes: ["S", "M", "L"], colors: ["Negro", "Blanco"] };
const gorra = { id: "gorra", name: "Gorra", price: 7000, stock: 4, colors: ["Negro", "Verde"] };
const medias = { id: "medias", name: "Medias x3", price: 4000, stock: 10 };
const products = [remera, gorra, medias];

test("addItem con talle y color guarda cada combinación por separado", () => {
  let c = addItem({}, remera, 1, { size: "M", color: "Negro" });
  c = addItem(c, remera, 2, { size: "L", color: "Blanco" });
  c = addItem(c, remera, 1, { size: "M", color: "Negro" });
  assert.deepEqual(c, { "remera|M|Negro": 2, "remera|L|Blanco": 2 });
});

test("producto solo con color usa una clave con talle vacío; sin variantes queda igual que antes", () => {
  assert.deepEqual(addItem({}, gorra, 1, { color: "Verde" }), { "gorra||Verde": 1 });
  assert.deepEqual(addItem({}, medias, 2), { medias: 2 });
});

test("si el producto tiene talles o colores, sin elegirlos no se agrega; valores inexistentes tampoco", () => {
  assert.deepEqual(addItem({}, remera, 1, { size: "M" }), {});
  assert.deepEqual(addItem({}, remera, 1), {});
  assert.deepEqual(addItem({}, remera, 1, { size: "XXL", color: "Negro" }), {});
});

test("el stock se comparte entre todas las combinaciones del producto", () => {
  const c = { "remera|M|Negro": 3, "remera|L|Blanco": 2 };
  assert.deepEqual(addItem(c, remera, 1, { size: "S", color: "Negro" }), c);
  assert.deepEqual(setQty(c, remera, 4, { size: "M", color: "Negro" }), c);
  assert.deepEqual(setQty(c, remera, 2, { size: "M", color: "Negro" }), { "remera|M|Negro": 2, "remera|L|Blanco": 2 });
  assert.deepEqual(setQty(c, remera, 0, { size: "M", color: "Negro" }), { "remera|L|Blanco": 2 });
});

test("cartLines devuelve variante y clave, en el orden del catálogo", () => {
  const c = { medias: 1, "remera|M|Negro": 2, "gorra||Verde": 1, "borrado|M|": 3 };
  assert.deepEqual(cartLines(c, products), [
    { product: remera, qty: 2, subtotal: 18000, key: "remera|M|Negro", variant: { size: "M", color: "Negro" } },
    { product: gorra, qty: 1, subtotal: 7000, key: "gorra||Verde", variant: { color: "Verde" } },
    { product: medias, qty: 1, subtotal: 4000, key: "medias" },
  ]);
  assert.equal(cartCount(c, products), 4);
  assert.equal(cartTotal(c, products), 29000);
});

test("variantLabel y mensaje de WhatsApp con la variante", () => {
  assert.equal(variantLabel({ size: "M", color: "Negro" }), "M, Negro");
  assert.equal(variantLabel({ color: "Verde" }), "Verde");
  assert.equal(variantLabel(undefined), "");
  const t = decodeURIComponent(whatsappUrl("1", { "remera|M|Negro": 2, medias: 1 }, products).split("?text=")[1]);
  assert.match(t, /2 x Remera básica \(M, Negro\) - \$18\.000/);
  assert.match(t, /1 x Medias x3 - \$4\.000/);
});

test("precio por tamaño: unitPrice, total y mensaje usan el precio del tamaño elegido", async () => {
  const { unitPrice } = await import("../js/cart.js");
  const crema = { id: "crema", name: "Crema", price: 18900, stock: 10, sizes: ["50 ml", "100 ml"], sizePrices: { "100 ml": 29900 } };
  assert.equal(unitPrice(crema, { size: "50 ml" }), 18900);
  assert.equal(unitPrice(crema, { size: "100 ml" }), 29900);
  assert.equal(unitPrice(remera, { size: "M", color: "Negro" }), 9000);
  const c = { "crema|100 ml|": 2, "crema|50 ml|": 1 };
  assert.equal(cartTotal(c, [crema]), 2 * 29900 + 18900);
  const t = decodeURIComponent(whatsappUrl("1", c, [crema]).split("?text=")[1]);
  assert.match(t, /2 x Crema \(100 ml\) - \$59\.800/);
});
