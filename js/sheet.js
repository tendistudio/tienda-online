// Productos desde una planilla de Google Sheets publicada como CSV.
// Módulo ES sin dependencias ni DOM: los tests lo ejecutan en Node.

const HEADER_ALIASES = new Map([
  ["nombre", "name"],
  ["name", "name"],
  ["categoria", "category"],
  ["category", "category"],
  ["precio", "price"],
  ["price", "price"],
  ["precio anterior", "oldPrice"],
  ["oldprice", "oldPrice"],
  ["old price", "oldPrice"],
  ["stock", "stock"],
  ["imagen", "image"],
  ["foto", "image"],
  ["image", "image"],
  ["imagenes", "images"],
  ["images", "images"],
  ["descripcion", "description"],
  ["description", "description"],
  ["talles", "sizes"],
  ["sizes", "sizes"],
  ["colores", "colors"],
  ["colors", "colors"],
  ["id", "id"],
]);

export function parseCsv(text) {
  const src = String(text ?? "");
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  // Distingue "no hay registro pendiente" (p. ej. texto vacío) de un registro
  // que sí existe aunque su único campo sea "" (p. ej. `""`).
  let dirty = false;

  const endRow = () => {
    row.push(field);
    rows.push(row);
    row = [];
    field = "";
    dirty = false;
  };

  let i = 0;
  while (i < src.length) {
    const ch = src[i];

    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      dirty = true;
      i += 1;
      continue;
    }

    if (ch === ",") {
      row.push(field);
      field = "";
      dirty = true;
      i += 1;
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && src[i + 1] === "\n") i += 1;
      i += 1;
      endRow();
      continue;
    }

    field += ch;
    dirty = true;
    i += 1;
  }

  if (dirty) endRow();

  // La planilla suele terminar con líneas vacías: no son productos.
  while (rows.length > 0 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === "") {
    rows.pop();
  }

  return rows;
}

function normalizeHeader(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\s_]+/g, " ")
    .trim();
}

function slugify(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function cell(row, index) {
  if (index === undefined) return "";
  const value = row[index];
  return value === undefined || value === null ? "" : String(value).trim();
}

// Formato argentino: punto = separador de miles, coma = decimales (se descartan).
function parsePrice(raw) {
  const cleaned = String(raw ?? "").replace(/[^\d.,]/g, "");
  if (cleaned === "") return null;
  const comma = cleaned.indexOf(",");
  const intPart = comma === -1 ? cleaned : cleaned.slice(0, comma);
  const digits = intPart.replace(/\./g, "");
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function splitList(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item !== "");
}

function sanitizeImage(value) {
  if (value === "") return "";
  if (/^https?:\/\//i.test(value)) return value;
  // Una ruta relativa nunca lleva esquema; cualquier ":" (javascript:, data:, etc.) se rechaza.
  if (!value.includes(":")) return value;
  return "";
}

function uniqueId(base, used) {
  let id = base;
  let n = 2;
  while (used.has(id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  used.add(id);
  return id;
}

export function rowsToProducts(rows) {
  if (!Array.isArray(rows) || rows.length < 2) return [];

  const header = rows[0];
  const columns = {};
  header.forEach((raw, index) => {
    const key = HEADER_ALIASES.get(normalizeHeader(raw));
    if (key && columns[key] === undefined) columns[key] = index;
  });

  if (columns.name === undefined || columns.price === undefined) return [];

  const products = [];
  const usedIds = new Set();

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i] || [];

    const name = cell(row, columns.name);
    if (name === "") continue;

    const price = parsePrice(cell(row, columns.price));
    if (price === null) continue;

    const rawId = cell(row, columns.id);
    const baseId = rawId !== "" ? rawId : slugify(name) || "producto";

    const product = {
      id: uniqueId(baseId, usedIds),
      name,
      category: cell(row, columns.category),
      price,
    };

    const oldPrice = parsePrice(cell(row, columns.oldPrice));
    if (oldPrice !== null) product.oldPrice = oldPrice;

    const stockRaw = cell(row, columns.stock);
    if (stockRaw !== "") {
      const stock = Number(stockRaw);
      if (Number.isInteger(stock) && stock >= 0) product.stock = stock;
    }

    const image = sanitizeImage(cell(row, columns.image));
    product.image = image;

    const extraImages = splitList(cell(row, columns.images))
      .map((value) => sanitizeImage(value))
      .filter((value) => value !== "");
    if (extraImages.length > 0) {
      product.images = image !== "" ? [image, ...extraImages] : [...extraImages];
    }

    product.description = cell(row, columns.description);

    const sizes = splitList(cell(row, columns.sizes));
    if (sizes.length > 0) product.sizes = sizes;

    const colors = splitList(cell(row, columns.colors));
    if (colors.length > 0) product.colors = colors;

    products.push(product);
  }

  return products;
}

export async function loadSheetProducts(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`No se pudo cargar la planilla (HTTP ${res.status})`);
  }
  return rowsToProducts(parseCsv(await res.text()));
}
