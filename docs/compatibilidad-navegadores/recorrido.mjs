// Recorrido de navegación y compra completa con Puppeteer, mismo código para Chrome y Firefox.
// Uso: node recorrido.mjs [chrome|firefox ...] [--base=URL] [--movil]
//   --movil: pantalla de teléfono (390 × 844) en vez de escritorio (1280 × 800).
// Requiere: npm i puppeteer-core, backend en localhost:8000, frontend en localhost:5173, una imagen
// comprobante-ejemplo.png en la carpeta desde donde se ejecuta y las cuentas de prueba locales en
// COMPAT_CLIENTE_EMAIL, COMPAT_CLIENTE_CLAVE, COMPAT_ADMIN_EMAIL y COMPAT_ADMIN_CLAVE.
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const BASE = (args.find(a => a.startsWith('--base='))?.slice(7) || 'http://localhost:5173').replace(/\/$/, '')
const MOVIL = args.includes('--movil')
const etiqueta = MOVIL ? 'movil' : 'escritorio'
const navegadores = args.filter(a => !a.startsWith('--'))
const VENTANA = MOVIL ? { width: 390, height: 844 } : { width: 1280, height: 800 }

// Cuentas de prueba por variables de entorno (nunca se guardan en el repositorio).
const cuenta = {
  email: process.env.COMPAT_CLIENTE_EMAIL,
  password: process.env.COMPAT_CLIENTE_CLAVE,
  admin_email: process.env.COMPAT_ADMIN_EMAIL,
  admin_password: process.env.COMPAT_ADMIN_CLAVE,
}
if (Object.values(cuenta).some(valor => !valor)) {
  console.error('Faltan COMPAT_CLIENTE_EMAIL, COMPAT_CLIENTE_CLAVE, COMPAT_ADMIN_EMAIL y COMPAT_ADMIN_CLAVE.')
  process.exit(1)
}

// Datos de prueba que publica Transbank para su ambiente de integración (no cobran dinero).
const TARJETA_PRUEBA = { numero: '4051885600446623', fecha: '12/30', cvv: '123', rut: '11.111.111-1', clave: '123' }

const EJECUTABLES = {
  // Motor de Chrome: Brave instalado (o Google Chrome, indicando su ruta en COMPAT_CHROME). Protocolo CDP.
  chrome: {
    browser: 'chrome', protocol: 'cdp', headless: true,
    executablePath: process.env.COMPAT_CHROME || 'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
  },
  // Firefox oficial instalado en el equipo. Protocolo WebDriver BiDi.
  firefox: {
    browser: 'firefox', protocol: 'webDriverBiDi', headless: true,
    executablePath: process.env.COMPAT_FIREFOX || 'C:\\Program Files\\Mozilla Firefox\\firefox.exe',
  },
}

// Comprobante de transferencia de ejemplo (imagen PNG) que se sube en el paso de transferencia.
const COMPROBANTE = path.resolve('comprobante-ejemplo.png')

const espera = ms => new Promise(r => setTimeout(r, ms))

async function recorrer(nombre) {
  const dir = `capturas-${etiqueta}/${nombre}`
  fs.mkdirSync(dir, { recursive: true })
  const navegador = await puppeteer.launch({ ...EJECUTABLES[nombre], defaultViewport: VENTANA })
  const version = await navegador.version()
  // se usa la pestaña que abre el navegador al iniciar (Firefox falla al crear una nueva tan pronto)
  const pagina = (await navegador.pages())[0] || await navegador.newPage()
  await pagina.setViewport(VENTANA)
  const errores = []
  pagina.on('console', m => { if (m.type() === 'error') errores.push({ tipo: 'consola', texto: m.text(), ruta: ruta() }) })
  pagina.on('pageerror', e => errores.push({ tipo: 'excepcion', texto: String(e.message || e), ruta: ruta() }))
  function ruta() { return pagina.url().replace(BASE, '') }

  // Busca un elemento visible por CSS + texto y lo devuelve (espera hasta que aparezca).
  async function buscar(css, texto, timeout = 10000) {
    const h = await pagina.waitForFunction((css, src) => [...document.querySelectorAll(css)]
      .find(e => new RegExp(src, 'i').test(e.textContent.trim() || e.getAttribute('aria-label') || e.getAttribute('placeholder') || '') && e.getClientRects().length > 0),
    { timeout }, css, texto)
    return h.asElement()
  }
  // clic hecho por la propia página: funciona igual aunque el elemento quede tapado o fuera de vista
  async function clic(css, texto, timeout) {
    const elemento = await buscar(css, texto, timeout)
    await elemento.evaluate(e => { e.scrollIntoView({ block: 'center' }); e.click() })
  }
  const esperarRuta = (re, timeout = 15000) => pagina.waitForFunction(src => new RegExp(src).test(location.pathname), { timeout }, re.source)
  async function escribir(css, valor) {
    await pagina.waitForSelector(css)
    await pagina.$eval(css, e => { e.focus(); e.select?.() })
    await pagina.type(css, valor)
  }
  // clic con el mouse en el elemento visible más pequeño que tenga ese texto (para la página de Transbank)
  async function clicTexto(texto, timeout = 15000) {
    const caja = await pagina.waitForFunction(src => {
      const re = new RegExp(src, 'i')
      const candidatos = [...document.querySelectorAll('body *')].filter(e => {
        const r = e.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && re.test((e.innerText || e.value || '').trim())
      })
      if (!candidatos.length) return null
      const menor = candidatos.sort((x, y) => x.getBoundingClientRect().width * x.getBoundingClientRect().height
        - y.getBoundingClientRect().width * y.getBoundingClientRect().height)[0]
      menor.scrollIntoView({ block: 'center' })
      const r = menor.getBoundingClientRect()
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
    }, { timeout }, texto)
    const { x, y } = await caja.jsonValue()
    await pagina.mouse.click(x, y)
  }
  async function elegirPrimera(css) {
    const valor = await pagina.$$eval(`${css} option`, ops => ops.map(o => o.value).find(v => v))
    await pagina.select(css, valor)
  }
  async function agregarDesdeCatalogo() {
    await pagina.goto(BASE + '/catalogo')
    await clic('button', '^Añadir al carro$', 20000)
    await pagina.waitForFunction(() => /Carrito, [1-9]/.test(document.querySelector('.nav-carrito')?.getAttribute('aria-label') || ''), { timeout: 10000 })
  }

  const pasos = []
  let n = 0
  async function paso(titulo, accion, { captura = true } = {}) {
    n += 1
    const id = String(n).padStart(2, '0')
    const registro = { id, titulo, ok: false }
    const t0 = Date.now()
    try {
      const nota = await accion()
      if (nota) registro.nota = nota
      await espera(500)
      registro.ok = true
    } catch (error) {
      registro.error = String(error.message).split('\n')[0]
    }
    registro.ms = Date.now() - t0
    registro.ruta = ruta()
    registro.desborde = await pagina.evaluate(() => document.documentElement.scrollWidth - window.innerWidth).catch(() => null)
    if (captura) await pagina.screenshot({ path: `${dir}/${id}.png` }).catch(() => {})
    pasos.push(registro)
    console.log(`[${nombre} ${etiqueta}] ${id} ${registro.ok ? 'OK ' : 'ERR'} ${titulo}${registro.nota ? ' · ' + registro.nota : ''}${registro.error ? ' -> ' + registro.error : ''}`)
  }

  await paso('Inicio carga con el menú principal', async () => {
    await pagina.goto(BASE + '/', { waitUntil: 'load' })
    await pagina.waitForSelector('nav.site-nav')
  })
  await paso('Ir al catálogo desde el menú', async () => {
    await clic('nav.site-nav a', '^Catálogo$')
    await esperarRuta(/^\/catalogo/)
    await buscar('button', '^Añadir al carro$', 20000)
    // ancho del selector de cantidad "− 1 +" (D3: en Firefox quedaba cortado)
    const ancho = await pagina.$eval('.catalogo-cantidad', e => Math.round(e.getBoundingClientRect().width)).catch(() => null)
    return ancho ? `selector de cantidad: ${ancho} px` : ''
  })
  await paso('Cambiar a tema oscuro y volver a claro', async () => {
    await clic('button.nav-temas-boton', 'Temas')
    await clic('[role="menuitemradio"]', '^Oscuro')
    const tema = await pagina.$eval('.store', e => e.getAttribute('data-theme'))
    if (tema !== 'oscuro') throw new Error(`data-theme quedó en ${tema}`)
    await pagina.screenshot({ path: `${dir}/03b-oscuro.png` })
    await clic('button.nav-temas-boton', 'Temas')
    await clic('[role="menuitemradio"]', '^Claro')
  })
  await paso('Abrir el detalle de un producto (tras bajar al final del catálogo)', async () => {
    await pagina.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await espera(300)
    const enlace = await pagina.waitForFunction(() => [...document.querySelectorAll('.catalogo-tarjeta')]
      .find(t => !/agotado/i.test(t.textContent))?.querySelector('a[href*="/producto/"]'), { timeout: 10000 })
    await enlace.asElement().evaluate(e => e.click())
    await esperarRuta(/^\/producto\//)
    await buscar('button', 'Agregar al carrito|Añadir a carrito')
    const y = await pagina.evaluate(() => window.scrollY)
    if (y > 0) throw new Error(`el detalle abrió desplazado ${y}px hacia abajo`)
  })
  await paso('Agregar el producto al carrito', async () => {
    await clic('button', '^(Agregar al carrito|Añadir a carrito)$')
    await pagina.waitForFunction(() => /Carrito, [1-9]/.test(document.querySelector('.nav-carrito')?.getAttribute('aria-label') || ''), { timeout: 10000 })
  })
  await paso('Carrito flotante: acompaña al bajar por el catálogo', async () => {
    await pagina.goto(BASE + '/catalogo')
    await pagina.waitForSelector('.carrito-flotante-icono', { timeout: 15000 })
    await pagina.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2))
    await espera(400)
    const caja = await pagina.$eval('.carrito-flotante-icono', e => e.getBoundingClientRect().toJSON())
    if (caja.bottom > VENTANA.height || caja.right > VENTANA.width) throw new Error('el carrito flotante quedó fuera de la pantalla')
    await clic('.carrito-flotante-icono', '.')
    await pagina.waitForSelector('.carrito-flotante-panel')
  })
  await paso('Abrir el carrito', async () => {
    await (await pagina.waitForSelector('.nav-carrito')).evaluate(e => e.click())
    await esperarRuta(/^\/carrito/)
    await buscar('button, a', '^Continuar al pago$', 15000)
  })
  await paso('Sin sesión: el carrito pide iniciar sesión para pagar (sin compra como invitado)', async () => {
    await clic('button', '^Continuar al pago$')
    await buscar('h2', 'Inicia sesión para pagar')
    const panel = await pagina.$eval('.opciones-pago', e => e.innerText)
    if (/invitado/i.test(panel)) throw new Error('el panel todavía ofrece comprar como invitado')
    await pagina.$eval('.opciones-pago', e => e.scrollIntoView({ block: 'center' }))
  })
  await paso('Iniciar sesión desde el panel y volver al carrito', async () => {
    await clic('.opciones-pago button', '^Iniciar sesión')
    await esperarRuta(/^\/login/)
    await escribir('#email', cuenta.email)
    await escribir('#password', cuenta.password)
    await clic('button[type="submit"]', 'Iniciar sesión')
    await esperarRuta(/^\/carrito/)
    // el carrito armado sin sesión se mantiene al entrar
    await pagina.waitForFunction(() => /Carrito, [1-9]/.test(document.querySelector('.nav-carrito')?.getAttribute('aria-label') || ''), { timeout: 10000 })
    await buscar('a, button', '^Continuar al pago$', 15000)
  })
  await paso('Cliente con sesión: datos de entrega con transferencia', async () => {
    await clic('a, button', '^Continuar al pago$', 15000)
    await esperarRuta(/^\/pago$/)
    await buscar('button', '^Confirmar pedido$', 15000)
    await escribir('input[name="direccion"]', 'Av. Siempre Viva 742')
    await elegirPrimera('select[name="comuna"]')
    await pagina.select('select[name="metodo_pago"]', 'transferencia')
    await pagina.$eval('select[name="metodo_pago"]', e => e.scrollIntoView({ block: 'center' }))
  })
  await paso('Orden por transferencia: datos de la cuenta (sin pasar por Webpay)', async () => {
    await clic('button', '^Confirmar pedido$')
    await esperarRuta(/^\/confirmacion/)
    await pagina.waitForSelector('.seccion-transferencia', { timeout: 15000 })
    const texto = await pagina.$eval('main', e => e.innerText)
    if (!/12345678-9/.test(texto) || !/BancoEstado/.test(texto)) throw new Error('no aparecen los datos de la transferencia')
    if (/Pagar con Webpay/.test(texto)) throw new Error('la transferencia muestra el botón de Webpay')
    await pagina.$eval('.seccion-transferencia', e => e.scrollIntoView({ block: 'start' }))
  })
  await paso('Subir el comprobante de transferencia', async () => {
    const campo = await pagina.waitForSelector('.seccion-transferencia input[type="file"]')
    await campo.uploadFile(COMPROBANTE)
    await clic('button', '^Enviar comprobante$')
    await pagina.waitForSelector('.seccion-transferencia-recibido', { timeout: 15000 })
    await buscar('h1', 'verificando tu pago')
    await pagina.$eval('.seccion-transferencia-recibido', e => e.scrollIntoView({ block: 'center' }))
  })
  await paso('Cliente con sesión: datos de entrega con tarjeta y confirmar', async () => {
    await agregarDesdeCatalogo()
    await pagina.goto(BASE + '/carrito')
    await clic('a, button', '^Continuar al pago$', 15000)
    await esperarRuta(/^\/pago$/)
    await buscar('button', '^Confirmar pedido$', 15000)
    await escribir('input[name="direccion"]', 'Av. Siempre Viva 742')
    await elegirPrimera('select[name="comuna"]')
    await pagina.select('select[name="metodo_pago"]', 'tarjeta')
    await clic('button', '^Confirmar pedido$')
    await esperarRuta(/^\/confirmacion/)
    await buscar('button', 'Pagar con Webpay', 15000)
  })
  await paso('Ir a Webpay (Transbank, ambiente de integración)', async () => {
    await clic('button', 'Pagar con Webpay')
    await pagina.waitForFunction(() => location.host.includes('transbank.cl'), { timeout: 30000 })
    await buscar('body *', '^Tarjetas', 30000)
  })
  await paso('Pagar con la tarjeta de prueba y volver a la tienda local', async () => {
    await clicTexto('^Tarjetas')
    await escribir('input[placeholder="XXXX XXXX XXXX XXXX"]', TARJETA_PRUEBA.numero)
    // Webpay valida el número antes de dejar continuar: se reintenta hasta que aparezca la fecha
    for (let intento = 0; intento < 4 && !(await pagina.$('input[placeholder="MM/AA"]')); intento += 1) {
      await espera(800)
      await clicTexto('^Continuar$')
      await pagina.waitForSelector('input[placeholder="MM/AA"]', { timeout: 4000 }).catch(() => {})
    }
    // la fecha: según el ancho, el campo agrega la barra solo o hay que escribirla
    await escribir('input[placeholder="MM/AA"]', TARJETA_PRUEBA.fecha.replace('/', ''))
    if (await pagina.$eval('input[placeholder="MM/AA"]', e => e.value) !== TARJETA_PRUEBA.fecha) {
      await pagina.$eval('input[placeholder="MM/AA"]', e => { e.focus(); e.select() })
      await pagina.keyboard.press('Backspace')
      await pagina.type('input[placeholder="MM/AA"]', TARJETA_PRUEBA.fecha)
    }
    await pagina.type('input[type="password"]', TARJETA_PRUEBA.cvv)
    // pantalla angosta: "Continuar" y luego "Pagar"; pantalla ancha: "Pagar" directo
    const siguiente = await pagina.waitForFunction(() => [...document.querySelectorAll('button')]
      .find(b => /^(Continuar|Pagar)$/.test(b.textContent.trim()) && !b.disabled && b.getClientRects().length)?.textContent.trim(),
    { timeout: 10000 })
    if (await siguiente.jsonValue() === 'Continuar') await clicTexto('^Continuar$')
    // "Pagar": se reintenta hasta que Webpay pase al banco de prueba
    for (let intento = 0; intento < 4 && !pagina.url().includes('authenticator'); intento += 1) {
      await espera(1000)
      await clicTexto('^Pagar$').catch(() => {})
      await pagina.waitForFunction(() => location.pathname.includes('authenticator'), { timeout: 8000 }).catch(() => {})
    }
    // banco de prueba de Transbank
    await pagina.waitForFunction(() => location.pathname.includes('authenticator'), { timeout: 30000 })
    await pagina.waitForSelector('input[type="text"]')
    await pagina.type('input[type="text"]', TARJETA_PRUEBA.rut)
    await pagina.type('input[type="password"]', TARJETA_PRUEBA.clave)
    await clicTexto('^Aceptar$')
    await pagina.waitForFunction(() => location.pathname.includes('authenticatorProcess'), { timeout: 30000 })
    await clicTexto('^Continuar$')
    // el arreglo: Transbank devuelve al cliente a la tienda donde empezó (localhost), no a Vercel
    await pagina.waitForFunction(base => location.href.startsWith(base + '/pago/retorno'), { timeout: 40000 }, BASE)
    await buscar('h1', 'Pago aprobado', 30000)
    return `volvió a ${new URL(pagina.url()).origin}`
  })
  await paso('Páginas informativas: Quiénes somos y Contacto', async () => {
    await pagina.goto(BASE + '/quienes-somos')
    await pagina.waitForSelector('main')
    await pagina.goto(BASE + '/contacto')
    await pagina.waitForSelector('form')
  })
  await paso('Registro: validación del formulario vacío', async () => {
    await pagina.evaluate(() => { localStorage.removeItem('token'); localStorage.removeItem('usuario') })
    await pagina.goto(BASE + '/registro')
    await clic('button[type="submit"]', 'Crear cuenta|Registrar')
    await buscar('.invalid-feedback, [role="alert"], .text-danger', '.+', 5000)
  })
  await paso('Iniciar sesión como administrador', async () => {
    await pagina.goto(BASE + '/login')
    await escribir('#email', cuenta.admin_email)
    await escribir('#password', cuenta.admin_password)
    await clic('button[type="submit"]', 'Iniciar sesión')
    await esperarRuta(/^\/admin/, 10000)
    await pagina.waitForSelector('nav.admin-secciones')
  })
  for (const [seccion, destino, esperado] of [
    ['Usuarios', /^\/admin$/, 'table'],
    ['Productos', /^\/admin\/productos$/, 'form'],
    ['Contenidos', /^\/admin\/contenidos$/, 'form'],
    ['Buzón', /^\/admin\/mensajes$/, '.buzon-contenido'],
    ['Incidencias de compra', /^\/admin\/incidencias$/, '.admin-lista'],
    ['Correos', /^\/admin\/notificaciones$/, '.admin-lista'],
    ['Apariencia', /^\/admin\/apariencia$/, '.apariencia-admin'],
  ]) {
    await paso(`Panel admin: ${seccion}`, async () => {
      await clic('nav.admin-secciones a', `^${seccion}$`)
      await esperarRuta(destino)
      await pagina.waitForSelector(esperado, { timeout: 10000 })
    })
  }
  await pagina.evaluate(() => { localStorage.removeItem('token'); localStorage.removeItem('usuario') })

  const resultado = { navegador: nombre, version, pantalla: VENTANA, base: BASE, pasos, errores }
  fs.writeFileSync(`resultado-${etiqueta}-${nombre}.json`, JSON.stringify(resultado, null, 2))
  await navegador.close()
}

for (const nombre of navegadores.length ? navegadores : ['chrome', 'firefox']) await recorrer(nombre)
