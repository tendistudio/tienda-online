import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCsv, rowsToProducts } from "../js/sheet.js";

test("parseCsv: comillas, comas y saltos de línea adentro de comillas, CRLF y línea final vacía", () => {
  const csv = 'a,b\r\n"x, y","dijo ""hola"""\r\n"dos\nlíneas",2\r\n';
  assert.deepEqual(parseCsv(csv), [["a", "b"], ["x, y", 'dijo "hola"'], ["dos\nlíneas", "2"]]);
  assert.deepEqual(parseCsv(""), []);
});

const header = ["Nombre", "Categoría", "Precio", "Precio anterior", "Stock", "Imagen", "Descripción", "Talles", "Colores", "ID"];

test("rowsToProducts: encabezados sin importar mayúsculas ni acentos, precios en formato argentino", () => {
  const rows = [
    header,
    ["Yerba mate 1 kg", "Almacén", "$5.800", "6.800", "12", "img/yerba.jpg", "Con palo", "", "", ""],
    ["Remera básica", "Remeras", "9000", "", "", "https://ejemplo.com/r.jpg", "", "S, M ,L", "Negro,Blanco", "remera-1"],
  ];
  assert.deepEqual(rowsToProducts(rows), [
    { id: "yerba-mate-1-kg", name: "Yerba mate 1 kg", category: "Almacén", price: 5800, oldPrice: 6800, stock: 12, image: "img/yerba.jpg", description: "Con palo" },
    { id: "remera-1", name: "Remera básica", category: "Remeras", price: 9000, image: "https://ejemplo.com/r.jpg", description: "", sizes: ["S", "M", "L"], colors: ["Negro", "Blanco"] },
  ]);
});

test("rowsToProducts: saltea filas sin nombre o con precio inválido, evita ids repetidos y rechaza imágenes peligrosas", () => {
  const rows = [
    header,
    ["", "Almacén", "100", "", "1", "", "", "", "", ""],
    ["Algo", "Almacén", "consultar", "", "1", "", "", "", "", ""],
    ["Pan", "Panadería", "2.700,50", "", "0", "javascript:alert(1)", "", "", "", ""],
    ["Pan", "Panadería", "1000", "", "3", "data:image/png;base64,xx", "", "", "", ""],
  ];
  const ps = rowsToProducts(rows);
  assert.deepEqual(ps.map((p) => [p.id, p.price, p.stock, p.image]), [
    ["pan", 2700, 0, ""],
    ["pan-2", 1000, 3, ""],
  ]);
});

test("rowsToProducts: sin encabezado reconocible devuelve lista vacía", () => {
  assert.deepEqual(rowsToProducts([["foo", "bar"], ["1", "2"]]), []);
  assert.deepEqual(rowsToProducts([]), []);
});

test("rowsToProducts: columna Imágenes con fotos extra (separadas por coma, mismas reglas de seguridad)", () => {
  const rows = [
    ["Nombre", "Precio", "Imagen", "Imágenes"],
    ["Remera", "9000", "img/a.jpg", "img/b.jpg, https://x.com/c.jpg, javascript:alert(1)"],
    ["Gorra", "5000", "img/g.jpg", ""],
  ];
  const [remera, gorra] = rowsToProducts(rows);
  assert.deepEqual(remera.images, ["img/a.jpg", "img/b.jpg", "https://x.com/c.jpg"]);
  assert.equal("images" in gorra, false);
});
