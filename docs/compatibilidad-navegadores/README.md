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

Revisión del 29-11-2026 sobre el master actual: compra solo con sesión iniciada (ya no existe la compra como invitado), carrito flotante, pago por transferencia con comprobante, retorno de Webpay y las secciones nuevas del panel admin (Buzón y Apariencia).

| # | Paso | Chrome | Firefox | Chrome celular | Firefox celular | Observación |
|---|---|:-:|:-:|:-:|:-:|---|
| 01 | Inicio carga con el menú principal | ✓ | ✓ | ✓ | ✓ | |
| 02 | Ir al catálogo desde el menú | ✓ | ? | ✓ | ? | Firefox: selector de cantidad cortado (ver **D3**). Celular: la paginación volvía a salirse de la pantalla (**F3** reapareció) y se corrigió de nuevo |
| 03 | Cambiar a tema oscuro y volver a claro | ✓ | ✓ | ✓ | ✓ | |
| 04 | Abrir el detalle de un producto (tras bajar al final del catálogo) | ✓ | ✓ | ✓ | ✓ | Abre arriba (corrección **F2** vigente) |
| 05 | Agregar el producto al carrito | ✓ | ✓ | ✓ | ✓ | El contador del carrito se actualiza |
| 06 | Carrito flotante: acompaña al bajar por el catálogo y abre su resumen | ✓ | ✓ | ✓ | ✓ | |
| 07 | Abrir el carrito | ✓ | ✓ | ✓ | ✓ | |
| 08 | Sin sesión: el carrito pide iniciar sesión para pagar | ✓ | ✓ | ✓ | ✓ | Ofrece iniciar sesión, crear cuenta o seguir comprando; ya no ofrece comprar como invitado |
| 09 | Iniciar sesión desde ese panel y volver al carrito | ✓ | ✓ | ✓ | ✓ | El carrito armado sin sesión se mantiene |
| 10 | Cliente con sesión: datos de entrega con transferencia | ✓ | ✓ | ✓ | ✓ | |
| 11 | Orden por transferencia: datos de la cuenta, sin pasar por Webpay | ✓ | ✓ | ✓ | ✓ | BancoEstado, RUT 12345678-9 (datos de ejemplo) |
| 12 | Subir el comprobante de transferencia | ✓ | ✓ | ✓ | ✓ | La orden queda "Verificando pago" |
| 13 | Cliente con sesión: datos de entrega con tarjeta y confirmar | ✓ | ✓ | ✓ | ✓ | |
| 14 | Ir a Webpay (Transbank, ambiente de integración) | ✓ | ✓ | ✓ | ✓ | |
| 15 | Pagar con la tarjeta de prueba y volver a la tienda local | ✓ | ? | ✓ | ? | Chrome vuelve a `localhost:5173` con "¡Pago aprobado!" (corrección **F4** vigente). Firefox automatizado queda detenido en Webpay (ver **P4**) |
| 16 | Páginas Quiénes somos y Contacto | ✓ | ✓ | ✓ | ✓ | |
| 17 | Registro: validación del formulario vacío | ✓ | ✓ | ✓ | ✓ | Muestra los errores sin crear la cuenta |
| 18 | Iniciar sesión como administrador | ✓ | ✓ | ✓ | ✓ | |
| 19 | Panel admin: Usuarios | ✓ | ✓ | ✓ | ✓ | |
| 20 | Panel admin: Productos | ✓ | ✓ | ✓ | ✓ | |
| 21 | Panel admin: Contenidos | ✓ | ✓ | ✓ | ✓ | |
| 22 | Panel admin: Buzón | ? | ? | ? | ? | Se ve igual en ambos, pero React avisa que hay mensajes con la misma clave (ver **P5**) |
| 23 | Panel admin: Incidencias de compra | ✓ | ✓ | ✓ | ✓ | |
| 24 | Panel admin: Correos | ✓ | ✓ | ✓ | ✓ | |
| 25 | Panel admin: Apariencia | ✓ | ✓ | ✓ | ✓ | |
| — | Sin desborde horizontal | ✓ | ✓ | ✓ | ✓ | Celular: 0 px después de volver a corregir **F3** (antes 20 px en catálogo, tema y carrito flotante) |
| — | Errores en la consola | ? | ? | ? | ? | Chrome registra `404` de una imagen con dirección falsa (ver **P1**); ambos registran el aviso de claves repetidas del Buzón (ver **P5**) |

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
| **F3** | En celular (390 px) la paginación del catálogo muestra los 18 números de página en una sola fila de 906 px: la página queda 354 px más ancha que la pantalla y aparece desplazamiento horizontal (catálogo, cambio de tema y carrito flotante). | ✓ Corregido en `src/pages/Catalogo.jsx` y `Catalogo.css`: se muestran la primera, la última y las páginas vecinas de la actual con "…" (`1 … 8 9 10 … 19`), y la fila puede bajar de línea. El 29-11 el problema **reapareció** (20 px de desborde) porque un cambio posterior reescribió `Catalogo.css` y borró la regla; se volvió a poner (`flex-wrap` y botones más angostos bajo 480 px). Medido en Chrome y Firefox a 360 y 390 px: 0 px de desborde. Antes: [movil-desborde-paginacion](capturas/movil-desborde-paginacion.jpg). Después: [movil-paginacion-corregida](capturas/movil-paginacion-corregida.jpg) |
| **F4** | Comprando en `localhost`, al terminar el pago en Webpay el cliente volvía a la tienda publicada (Vercel), que verificaba el pago contra el backend de producción y lo dejaba **rechazado**. | ✓ Corregido: el backend guarda desde qué tienda se inició el pago y Transbank vuelve a esa misma (commit "Arreglo de bug pago por webpay y transferencia"). Paso 15 en Chrome |
| **P1** | Un producto tiene una imagen de galería con dirección falsa (`https://ejemplo.com/galeria1.jpg`): Chrome registra un `404` en la consola. | ? Pendiente en los datos |
| **P2** | Productos con imágenes guardadas como `http://127.0.0.1:8000/media/...` (ver **D2**). | ? Pendiente en los datos |
| **P4** | En Firefox **automatizado** (Puppeteer), Webpay no avanza después de escribir la tarjeta: la protección contra bots de Transbank (Incapsula) no responde y el botón "Continuar" deja de hacer peticiones. En Chrome el mismo paso funciona. No depende de la tienda. | ? Externo a la tienda (Transbank) |
| **P5** | En el Buzón del admin, el backend entrega 16 de 17 mensajes con el mismo `id` (`"1"`). React avisa en la consola de ambos navegadores (15 veces) y "Ver mensaje" o "Marcar como leído" puede abrir o marcar otro mensaje. | ? Pendiente en el backend (identificador de los mensajes de contacto) |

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
| Sin sesión: inicia sesión para pagar | [07-inicia-sesion-para-pagar](capturas/07-inicia-sesion-para-pagar.jpg) |
| Sesión iniciada, de vuelta en el carrito | [08-sesion-iniciada-carrito](capturas/08-sesion-iniciada-carrito.jpg) |
| Pago con transferencia | [09-pago-transferencia](capturas/09-pago-transferencia.jpg) |
| Datos de la transferencia | [10-datos-transferencia](capturas/10-datos-transferencia.jpg) |
| Comprobante subido | [11-comprobante-subido](capturas/11-comprobante-subido.jpg) |
| Pago con tarjeta | [12-pago-con-tarjeta](capturas/12-pago-con-tarjeta.jpg) |
| Webpay | [13-webpay](capturas/13-webpay.jpg) |
| Pago aprobado de vuelta en localhost | [14-pago-aprobado-localhost](capturas/14-pago-aprobado-localhost.jpg) |
| Registro con validación | [15-registro-validacion](capturas/15-registro-validacion.jpg) |
| Admin: Usuarios | [16-admin-usuarios](capturas/16-admin-usuarios.jpg) |
| Admin: Productos | [17-admin-productos](capturas/17-admin-productos.jpg) |
| Admin: Buzón | [18-admin-buzon](capturas/18-admin-buzon.jpg) |
| Admin: Incidencias | [19-admin-incidencias](capturas/19-admin-incidencias.jpg) |
| Admin: Correos | [20-admin-correos](capturas/20-admin-correos.jpg) |
| Admin: Apariencia | [21-admin-apariencia](capturas/21-admin-apariencia.jpg) |

### Celular (390 × 844)

| Paso | Captura |
|---|---|
| Inicio | [movil-inicio](capturas/movil-inicio.jpg) |
| Catálogo | [movil-catalogo](capturas/movil-catalogo.jpg) |
| Carrito flotante | [movil-carrito-flotante](capturas/movil-carrito-flotante.jpg) |
| Sin sesión: inicia sesión para pagar | [movil-inicia-sesion-para-pagar](capturas/movil-inicia-sesion-para-pagar.jpg) |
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

