# Minimarket La Esquina: tienda online con pedidos por WhatsApp

Tienda online para un almacén de barrio. El cliente recorre los pasillos, arma su pedido y lo manda por WhatsApp con el detalle y el total ya calculados. No necesita servidor ni base de datos: se publica gratis y no guarda datos de nadie.

**Demo:** https://tendistudio.github.io/tienda-online/

![Vista de escritorio](docs/escritorio.jpg)

<img src="docs/celular.jpg" alt="Vista en celular" width="300">

## Qué hace
- Productos ordenados por pasillos, con búsqueda (ignora acentos y mayúsculas) y filtro por categoría.
- Ofertas con precio anterior tachado y porcentaje de descuento.
- Control de stock: avisa las últimas unidades y bloquea lo agotado.
- El carrito es un ticket de caja y queda guardado aunque se cierre la pestaña.
- Pedido por WhatsApp con detalle, total, nombre y notas del cliente.
- Botón para compartir cada producto (WhatsApp, Facebook o copiar link) con vista previa al pegar el link.
- Pensada primero para celular y accesible (teclado, lector de pantalla, contraste, movimiento reducido).

- Retiro en el local o envío por zona, con envío gratis desde un monto y pedido mínimo.
- Medios de pago y aviso de "estamos cerrados" según el horario del local.

## Otra demo: tienda de ropa
**Malva Indumentaria:** https://tendistudio.github.io/tienda-online/ropa/ (mismo motor, otro diseño, con talles y colores).

<img src="docs/ropa/escritorio.jpg" alt="Tienda de ropa en escritorio" width="640">

## Cómo adaptarla a otro negocio
Cada tienda es una carpeta con su `index.html`, su `data.js` (nombre, WhatsApp, redes, horarios, envíos, medios de pago y productos) y su hoja de estilos. El resto del código es compartido.

### Productos desde Google Sheets
El dueño puede cambiar precios y stock desde el celular, sin tocar código:
1. Importar `docs/productos-ejemplo.csv` en una planilla de Google (Archivo > Importar).
2. Archivo > Compartir > Publicar en la web > elegir la hoja y "Valores separados por comas (.csv)" > Publicar.
3. Pegar ese link en `sheetCsvUrl` dentro de `data.js`.

Los cambios aparecen en la tienda a los pocos minutos. Si la planilla no responde, la tienda sigue con los productos de `data.js`.

### Cartel con QR
`cartel.html` (y `ropa/cartel.html`) es un cartel A5 listo para imprimir y pegar en el mostrador: los clientes escanean el QR y piden desde el celular.

## Tecnología
HTML, CSS y JavaScript sin frameworks ni paso de compilación. La lógica del carrito (`js/cart.js`) está separada de la interfaz y tiene tests:

```bash
npm test
```

Para verla localmente: `python -m http.server` y abrir http://localhost:8000.

Fotos: Wikimedia Commons, con licencia libre ([créditos](CREDITOS.md)).

---
Hecho por [Tendi Studio](https://github.com/tendistudio).
