import { test } from "node:test";
import assert from "node:assert/strict";
import { shippingCost, missingForMinimum, missingForFreeShipping, storeStatus, whatsappUrl } from "../js/cart.js";

const delivery = {
  pickup: true,
  zones: [
    { id: "centro", name: "Centro", cost: 1500 },
    { id: "norte", name: "Barrio Norte", cost: 2500 },
  ],
  freeFrom: 30000,
  minOrder: 8000,
};

test("shippingCost: retiro gratis, envío según zona, gratis desde el monto, null si falta la zona", () => {
  assert.equal(shippingCost(5000, { method: "pickup" }, delivery), 0);
  assert.equal(shippingCost(5000, { method: "delivery", zone: "centro" }, delivery), 1500);
  assert.equal(shippingCost(5000, { method: "delivery", zone: "norte" }, delivery), 2500);
  assert.equal(shippingCost(30000, { method: "delivery", zone: "norte" }, delivery), 0);
  assert.equal(shippingCost(5000, { method: "delivery", zone: "otra" }, delivery), null);
  assert.equal(shippingCost(5000, { method: "delivery" }, delivery), null);
});

test("missingForMinimum y missingForFreeShipping", () => {
  assert.equal(missingForMinimum(5000, delivery), 3000);
  assert.equal(missingForMinimum(9000, delivery), 0);
  assert.equal(missingForMinimum(100, { zones: [] }), 0);
  assert.equal(missingForFreeShipping(25000, delivery), 5000);
  assert.equal(missingForFreeShipping(31000, delivery), 0);
  assert.equal(missingForFreeShipping(100, { zones: [] }), null);
});

const hours = [
  { days: [1, 2, 3, 4, 5, 6], open: "08:00", close: "21:00" },
  { days: [0], open: "09:00", close: "14:00" },
];
const tz = "America/Argentina/Buenos_Aires";

test("storeStatus usa la hora del local (no la del visitante) y calcula la próxima apertura", () => {
  // martes 20:30 en Argentina → abierto
  assert.deepEqual(storeStatus(new Date("2026-12-15T23:30:00Z"), hours, tz), { open: true, nextOpen: null });
  // martes 21:30 → cerrado, abre mañana 08:00
  assert.deepEqual(storeStatus(new Date("2026-12-16T00:30:00Z"), hours, tz), { open: false, nextOpen: { dayOffset: 1, time: "08:00" } });
  // martes 07:00 → cerrado, abre hoy 08:00
  assert.deepEqual(storeStatus(new Date("2026-12-15T10:00:00Z"), hours, tz), { open: false, nextOpen: { dayOffset: 0, time: "08:00" } });
  // domingo 15:00 → cerrado, abre mañana (lunes) 08:00
  assert.deepEqual(storeStatus(new Date("2026-12-20T18:00:00Z"), hours, tz), { open: false, nextOpen: { dayOffset: 1, time: "08:00" } });
  // sábado 22:00 → cerrado, abre mañana (domingo) 09:00
  assert.deepEqual(storeStatus(new Date("2026-12-20T01:00:00Z"), hours, tz), { open: false, nextOpen: { dayOffset: 1, time: "09:00" } });
  // sin horarios cargados → se considera abierto
  assert.deepEqual(storeStatus(new Date("2026-12-15T10:00:00Z"), [], tz), { open: true, nextOpen: null });
});

const leche = { id: "leche", name: "Leche entera 1L", price: 1200, stock: 3 };
const pan = { id: "pan", name: "Pan lactal", price: 2500, stock: 10 };
const products = [leche, pan];
const text = (url) => decodeURIComponent(url.split("?text=")[1]);

test("whatsappUrl con envío: subtotal, envío, total con envío y forma de pago", () => {
  const t = text(whatsappUrl("5491100000000", { leche: 2, pan: 1 }, products, {
    name: "Ana",
    delivery: { label: "Envío a Centro", cost: 1500 },
    payment: "Transferencia",
  }));
  assert.match(t, /Subtotal: \$4\.900\nEnvío a Centro: \$1\.500\nTotal: \$6\.400\nPago: Transferencia\nNombre: Ana/);
});

test("whatsappUrl con retiro y con envío gratis", () => {
  const retiro = text(whatsappUrl("1", { pan: 1 }, products, { delivery: { label: "Retiro en el local", cost: 0 } }));
  assert.match(retiro, /Subtotal: \$2\.500\nRetiro en el local\nTotal: \$2\.500/);
  const gratis = text(whatsappUrl("1", { pan: 1 }, products, { delivery: { label: "Envío a Centro", cost: 0, free: true } }));
  assert.match(gratis, /Envío a Centro: gratis\nTotal: \$2\.500/);
});

test("whatsappUrl incluye la dirección de entrega después del nombre", () => {
  const t = text(whatsappUrl("1", { pan: 1 }, products, {
    name: "Ana",
    address: "Belgrano 123",
    notes: "Timbre 2B",
    delivery: { label: "Envío a Centro", cost: 1500 },
  }));
  assert.match(t, /Nombre: Ana\nDirección: Belgrano 123\nNotas: Timbre 2B/);
});
