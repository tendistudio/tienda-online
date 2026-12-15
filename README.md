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

## Cómo adaptarla a otro negocio
Todo se configura en `js/data.js`: nombre, WhatsApp, redes, dirección, horarios y productos (precio, precio anterior, stock, categoría e imagen).

## Tecnología
HTML, CSS y JavaScript sin frameworks ni paso de compilación. La lógica del carrito (`js/cart.js`) está separada de la interfaz y tiene tests:

```bash
npm test
```

Para verla localmente: `python -m http.server` y abrir http://localhost:8000.

Fotos: Wikimedia Commons, con licencia libre ([créditos](CREDITOS.md)).

---
Hecho por [Tendi Studio](https://github.com/tendistudio).
