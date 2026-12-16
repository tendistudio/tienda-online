# Tiendas online con pedidos por WhatsApp

Tiendas para negocios que venden por WhatsApp: el cliente recorre el catálogo, arma su pedido y lo manda por WhatsApp con el detalle y el total ya calculados. No necesitan servidor ni base de datos: se publican gratis y no guardan datos de nadie.

**Inicio con todas las demos:** https://tendistudio.github.io/tienda-online/

| Demo | Rubro | Muestra |
|---|---|---|
| [Malva Indumentaria](https://tendistudio.github.io/tienda-online/ropa/) | Ropa | Talles y colores, envíos al interior |
| [Raíz Cosmética Natural](https://tendistudio.github.io/tienda-online/cosmetica/) | Cosmética y cuidado personal | Tamaños con precio propio, kits de regalo |
| [Lúa Bijou](https://tendistudio.github.io/tienda-online/joyeria/) | Joyería y bijou | Medidas y metales |
| [Minimarket La Esquina](https://tendistudio.github.io/tienda-online/almacen/) | Almacén y comercio de barrio | Pasillos por categoría, pedido mínimo |

![Tienda de ropa en escritorio](docs/ropa/escritorio.jpg)

## Qué hace
- Catálogo con fotos, búsqueda (ignora acentos y mayúsculas) y filtro por categoría.
- Ficha de cada producto con sus fotos.
- Variantes con nombre propio por rubro (talle, color, tamaño, medida, metal) y precio por tamaño.
- Ofertas con precio anterior tachado y porcentaje de descuento.
- Control de stock: avisa las últimas unidades y bloquea lo agotado.
- Carrito que queda guardado aunque se cierre la pestaña, con barra "Ver pedido" siempre a mano.
- Retiro en el local o envío por zona, envío gratis desde un monto y pedido mínimo.
- Medios de pago y aviso de "estamos cerrados" según el horario del local.
- Pedido por WhatsApp con detalle, total, entrega, pago y datos del cliente.
- Compartir cada producto con vista previa al pegar el link.
- Pensada primero para celular y accesible (teclado, lector de pantalla, contraste, movimiento reducido).

## Cómo adaptarla a otro negocio
Cada tienda es una carpeta con su `index.html`, su `data.js` (nombre, WhatsApp, redes, horarios, envíos, medios de pago y productos) y su hoja de estilos. El resto del código (`js/`) es compartido.

### Productos desde Google Sheets
El dueño puede cambiar precios y stock desde el celular, sin tocar código:
1. Importar `docs/productos-ejemplo.csv` en una planilla de Google (Archivo > Importar).
2. Archivo > Compartir > Publicar en la web > elegir la hoja y "Valores separados por comas (.csv)" > Publicar.
3. Pegar ese link en `sheetCsvUrl` dentro de `data.js`.

Los cambios aparecen en la tienda a los pocos minutos. Si la planilla no responde, la tienda sigue con los productos de `data.js`.

### Cartel con QR
Cada tienda tiene su `cartel.html`: un cartel A5 listo para imprimir y pegar en el mostrador. Los clientes escanean el QR y piden desde el celular.

## Tecnología
HTML, CSS y JavaScript sin frameworks ni paso de compilación. La lógica del carrito (`js/cart.js`) y la lectura de la planilla (`js/sheet.js`) están separadas de la interfaz y tienen tests:

```bash
npm test
```

Para verla localmente: `python -m http.server` y abrir http://localhost:8000.

Fotos de ropa y almacén: Wikimedia Commons, con licencia libre (créditos en el `CREDITOS.md` de cada carpeta).

---
Hecho por [Tendi Studio](https://github.com/tendistudio).
