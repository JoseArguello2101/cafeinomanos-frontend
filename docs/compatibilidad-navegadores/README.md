# Compatibilidad Chrome y Firefox: lista de comprobación

## Cómo se registró

1. Cada paso se anotó en una tabla que describe el paso que se hacía, el navegador ocupado y una observación. Se marcó con **✓** si funciona, **X** si falla y **?** si funciona pero tiene errores u observaciones. Si algo falla, se añade una observación junto a un código.
2. Códigos según el tipo de problema:
   - **D:** diferencias entre Chrome y Firefox.
   - **F:** fallas en ambos navegadores.
   - **P:** errores fuera del frontend (pendientes en datos, backend o servicios externos).
3. Se evidenció el paso a paso con capturas: a la izquierda la evidencia de Chrome y a la derecha la de Firefox.
4. El recorrido se hizo con `recorrido.mjs` (Puppeteer) en Chrome (Brave 158) y Firefox 160, en escritorio (1280 × 800) y en celular (390 × 844), contra el entorno local (frontend `localhost:5173`, backend `localhost:8000`). El pago con tarjeta usa la API real de Transbank Webpay Plus en su ambiente de integración, con la tarjeta de prueba que publica Transbank (no cobra dinero).

## 1. Recorrido completo (entorno local)

Revisión del 28-11-2026, con el carrito flotante, la compra como invitado, el pago por transferencia con comprobante y el arreglo del retorno de Webpay.

| # | Paso | Chrome | Firefox | Chrome celular | Firefox celular | Observación |
|---|---|:-:|:-:|:-:|:-:|---|
| 01 | Inicio carga con el menú principal | ✓ | ✓ | ✓ | ✓ | |
| 02 | Ir al catálogo desde el menú | ✓ | ? | ✓ | ? | Firefox: selector de cantidad cortado (ver **D3**). Celular: la paginación ya no se sale de la pantalla (**F3** corregido) |
| 03 | Cambiar a tema oscuro y volver a claro | ✓ | ✓ | ✓ | ✓ | |
| 04 | Abrir el detalle de un producto (tras bajar al final del catálogo) | ✓ | ✓ | ✓ | ✓ | Abre arriba (corrección **F2** vigente) |
| 05 | Agregar el producto al carrito | ✓ | ✓ | ✓ | ✓ | El contador del carrito se actualiza |
| 06 | Carrito flotante: acompaña al bajar por el catálogo y abre su resumen | ✓ | ✓ | ✓ | ✓ | |
| 07 | Abrir el carrito | ✓ | ✓ | ✓ | ✓ | |
| 08 | Sin sesión: elegir cómo continuar (invitado, iniciar sesión o seguir comprando) | ✓ | ✓ | ✓ | ✓ | |
| 09 | Pago como invitado: datos de entrega con transferencia | ✓ | ✓ | ✓ | ✓ | |
| 10 | Orden por transferencia: datos de la cuenta, sin pasar por Webpay | ✓ | ✓ | ✓ | ✓ | BancoEstado, RUT 12345678-9 (datos de ejemplo) |
| 11 | Subir el comprobante de transferencia | ✓ | ✓ | ✓ | ✓ | La orden queda "Verificando pago" |
| 12 | Iniciar sesión como cliente | ✓ | ✓ | ✓ | ✓ | |
| 13 | Cliente con sesión: datos de entrega con tarjeta y confirmar | ✓ | ✓ | ✓ | ✓ | |
| 14 | Ir a Webpay (Transbank, ambiente de integración) | ✓ | ✓ | ✓ | ✓ | |
| 15 | Pagar con la tarjeta de prueba y volver a la tienda local | ✓ | ? | ✓ | ? | Chrome vuelve a `localhost:5173` con "¡Pago aprobado!" (bug **F4** corregido). Firefox automatizado queda detenido en Webpay (ver **P4**) |
| 16 | Páginas Quiénes somos y Contacto | ✓ | ✓ | ✓ | ✓ | |
| 17 | Registro: validación del formulario vacío | ✓ | ✓ | ✓ | ✓ | Muestra los errores sin crear la cuenta |
| 18 | Iniciar sesión como administrador | ✓ | ✓ | ✓ | ✓ | |
| 19 | Panel admin: Usuarios | ✓ | ✓ | ✓ | ✓ | |
| 20 | Panel admin: Productos | ✓ | ✓ | ✓ | ✓ | |
| 21 | Panel admin: Contenidos | ✓ | ✓ | ✓ | ✓ | |
| 22 | Panel admin: Incidencias de compra | ✓ | ✓ | ✓ | ✓ | |
| 23 | Panel admin: Correos | ✓ | ✓ | ✓ | ✓ | |
| — | Errores en la consola | ? | ✓ | ? | ✓ | Chrome registra `404` de una imagen con dirección falsa (ver **P1**) |

## 2. Sitio publicado (Vercel + Render), solo pasos públicos

Revisión anterior (27-11-2026); no se repitió en esta revisión. No se inició sesión ni se compró en producción, para no usar contraseñas reales ni crear pedidos en la base publicada.

| # | Paso | Chrome (Brave) | Firefox | Observación |
|---|---|:-:|:-:|---|
| 01 | Inicio | ✓ | ✓ | |
| 02 | Catálogo | ? | X | Imágenes con dirección de red local (ver **D2**) y selector de cantidad cortado en Firefox (ver **D3**) |
| 03 | Tema oscuro y claro | ✓ | ✓ | |
| 04 | Detalle de producto | X | X | Abría desplazado 112 px: en ese momento el sitio publicado no tenía la corrección **F2** |
| 05 | Agregar al carrito | ✓ | ✓ | |
| 06 | Carrito | ✓ | ✓ | |
| 07 | Quiénes somos y Contacto | ✓ | ✓ | |
| 08 | Registro: validación | ✓ | ✓ | |
| — | Sin desborde horizontal (escritorio y teléfono) | ✓ | ✓ | |

## 3. Diferencias y problemas encontrados

### Diferencias entre navegadores

| ID | Diferencia | Chrome (Brave) | Firefox | Estado |
|---|---|---|---|---|
| **D1** | Campo numérico (cantidad del producto y del carrito, precio y stock del admin) | Muestra las flechas solo al pasar el mouse | Muestra las flechas siempre y el número queda apretado | ✓ Corregido: `src/index.css` oculta las flechas en ambos |
| **D2** | Imágenes guardadas como `http://127.0.0.1:8000/media/...` | Las bloquea, pero la imagen de respaldo alcanza a cargarse | Las bloquea sin avisar el error a la página | ✓ Corregido en el front: `esImagenDeRedLocal` / `imagenSegura` en `src/productos.js` usan la imagen de respaldo. ? Los datos siguen mal (ver **P2**) |
| **D3** | Selector de cantidad "− 1 +" de las tarjetas del catálogo | Se ve completo (102 px) | Mide 56 px y su `overflow: hidden` corta los botones "−" y "+" (medido otra vez el 28-11: 56 px en escritorio y celular) | X Sin corregir. Causa: Firefox calcula el ancho de los botones por su contenido y no por su `flex: 0 0 30px` (`.catalogo-cantidad` en `src/pages/Catalogo.css`) |

### Problemas funcionales (en ambos navegadores) y pendientes externos (P)

| ID | Problema | Estado |
|---|---|---|
| **F1** | En `/pago` la validación del carrito se repetía sin parar (41 peticiones en 3 s). | ✓ Corregido en `src/pages/Pago.jsx` |
| **F2** | Al cambiar de página se conservaba la posición del scroll y el detalle del producto abría desplazado. | ✓ Corregido en `src/App.jsx` (vuelve arriba con `behavior: 'instant'`) |
| **F3** | En celular (390 px) la paginación del catálogo muestra los 18 números de página en una sola fila de 906 px: la página queda 354 px más ancha que la pantalla y aparece desplazamiento horizontal (catálogo, cambio de tema y carrito flotante). | ✓ Corregido en `src/pages/Catalogo.jsx` y `Catalogo.css`: se muestran la primera, la última y las páginas vecinas de la actual con "…" (`1 … 8 9 10 … 19`), y la fila puede bajar de línea. Medido en Chrome y Firefox a 360, 390 y 1280 px: 0 px de desborde. Antes: [movil-desborde-paginacion](capturas/movil-desborde-paginacion.jpg). Después: [movil-paginacion-corregida](capturas/movil-paginacion-corregida.jpg) |
| **F4** | Comprando en `localhost`, al terminar el pago en Webpay el cliente volvía a la tienda publicada (Vercel), que verificaba el pago contra el backend de producción y lo dejaba **rechazado**. | ✓ Corregido: el backend guarda desde qué tienda se inició el pago y Transbank vuelve a esa misma (commit "Arreglo de bug pago por webpay y transferencia"). Paso 15 en Chrome |
| **P1** | Un producto tiene una imagen de galería con dirección falsa (`https://ejemplo.com/galeria1.jpg`): Chrome registra un `404` en la consola. | ? Pendiente en los datos |
| **P2** | Productos con imágenes guardadas como `http://127.0.0.1:8000/media/...` (ver **D2**). | ? Pendiente en los datos |
| **P4** | En Firefox **automatizado** (Puppeteer), Webpay no avanza después de escribir la tarjeta: la protección contra bots de Transbank (Incapsula) no responde y el botón "Continuar" deja de hacer peticiones. En Chrome el mismo paso funciona. No depende de la tienda. | ? Externo a la tienda (Transbank) |

## 4. Capturas (Chrome a la izquierda, Firefox a la derecha)

### Escritorio (1280 × 800)

| Paso | Captura |
|---|---|
| Inicio | [01-inicio](capturas/01-inicio.jpg) |
| Catálogo | [02-catalogo](capturas/02-catalogo.jpg) |
| Tema oscuro | [03-tema-oscuro](capturas/03-tema-oscuro.jpg) |
| Detalle de producto | [04-detalle-producto](capturas/04-detalle-producto.jpg) |
| Carrito flotante | [05-carrito-flotante](capturas/05-carrito-flotante.jpg) |
| Carrito | [06-carrito](capturas/06-carrito.jpg) |
| Opciones sin sesión | [07-opciones-sin-sesion](capturas/07-opciones-sin-sesion.jpg) |
| Pago como invitado con transferencia | [08-pago-invitado-transferencia](capturas/08-pago-invitado-transferencia.jpg) |
| Datos de la transferencia | [09-datos-transferencia](capturas/09-datos-transferencia.jpg) |
| Comprobante subido | [10-comprobante-subido](capturas/10-comprobante-subido.jpg) |
| Pago con tarjeta (cliente con sesión) | [11-pago-con-tarjeta](capturas/11-pago-con-tarjeta.jpg) |
| Webpay | [12-webpay](capturas/12-webpay.jpg) |
| Pago aprobado de vuelta en localhost | [13-pago-aprobado-localhost](capturas/13-pago-aprobado-localhost.jpg) |
| Registro con validación | [14-registro-validacion](capturas/14-registro-validacion.jpg) |
| Admin: Usuarios | [15-admin-usuarios](capturas/15-admin-usuarios.jpg) |
| Admin: Incidencias | [16-admin-incidencias](capturas/16-admin-incidencias.jpg) |
| Admin: Correos | [17-admin-correos](capturas/17-admin-correos.jpg) |

### Celular (390 × 844)

| Paso | Captura |
|---|---|
| Inicio | [movil-inicio](capturas/movil-inicio.jpg) |
| Catálogo | [movil-catalogo](capturas/movil-catalogo.jpg) |
| Carrito flotante | [movil-carrito-flotante](capturas/movil-carrito-flotante.jpg) |
| Opciones sin sesión | [movil-opciones-sin-sesion](capturas/movil-opciones-sin-sesion.jpg) |
| Datos de la transferencia | [movil-datos-transferencia](capturas/movil-datos-transferencia.jpg) |
| Comprobante subido | [movil-comprobante-subido](capturas/movil-comprobante-subido.jpg) |
| Pago aprobado | [movil-pago-aprobado](capturas/movil-pago-aprobado.jpg) |
| Registro | [movil-registro](capturas/movil-registro.jpg) |
| **F3**: paginación antes y después de corregir | [antes](capturas/movil-desborde-paginacion.jpg) [después](capturas/movil-paginacion-corregida.jpg) |

### Revisiones anteriores

| Paso | Captura |
|---|---|
| **Antes** de corregir D1 y F2 | [antes-de-corregir](capturas/antes-de-corregir.jpg) |
| **D2** y **D3** en producción | [produccion-catalogo-d2-d3](capturas/produccion-catalogo-d2-d3.jpg) [ampliación del selector (D3)](capturas/produccion-d3-selector-cantidad-zoom.jpg) |

