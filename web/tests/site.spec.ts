import { test, expect, type Page } from '@playwright/test'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import type { Catalog, Matrix } from '../src/services/data'
const catalog: Catalog = JSON.parse(readFileSync('public/data/catalog.json', 'utf8'))
const path = '../docs/evidencia/'
const evidence = process.env.EVIDENCE === '1'
if (evidence) mkdirSync(path, { recursive: true })
const matrix = (id: string): Matrix => JSON.parse(readFileSync('public/data/' + id + '.json', 'utf8'))
const errors: string[] = []
test.beforeEach(async ({ page, baseURL }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
  })
  await page.context().route('**/*', (r) => {
    const url = r.request().url()
    if (!url.startsWith(baseURL!) && !url.startsWith('blob:') && !url.startsWith('data:')) {
      errors.push(url)
      return r.abort()
    }
    return r.continue()
  })
})

test('Fallo de un archivo de datos visible al usuario', async ({ page }) => {
  await page.route('**/data/NY.GDP.MKTP.CD.json', (r) => r.abort('failed'))
  await page.goto('./')
  await expect(page.locator('#message')).toBeVisible()
  await expect(page.locator('#export')).toBeDisabled()
})
test.afterEach(() => expect(errors).toEqual([]))
async function snapshot(page: Page, name: string) {
  if (evidence) await page.screenshot({ path: path + name + '.png' })
}
async function download(page: Page, id: string) {
  const file = page.waitForEvent('download')
  await page.locator('#' + id).click()
  return readFileSync(await (await file).path(), 'utf8')
}
test('Panel, cálculos, filtros, gráfica y exportación', async ({ page }) => {
  const start = performance.now()
  await page.goto('./')
  await expect(page.locator('#chart svg')).toHaveCount(1)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(Array.from(document.images, (img) => img.decode()))
  })
  const elapsed = performance.now() - start
  const resources = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((e) => ({ url: e.name, bytes: (e as PerformanceResourceTiming).encodedBodySize })),
  )
  expect(resources.some((r) => r.url.includes('engine/') || r.url.endsWith('.parquet'))).toBe(false)
  const bytes = resources.reduce((s, r) => s + r.bytes, 0)
  expect(bytes).toBeLessThan(1350000)
  expect(elapsed).toBeLessThan(15000)
  if (evidence)
    writeFileSync(
      path + 'panel.json',
      JSON.stringify(
        {
          elapsedMs: Math.round(elapsed),
          resourceBytes: bytes,
          requests: resources.length,
          userAgent: await page.evaluate(() => navigator.userAgent),
        },
        null,
        2,
      ),
    )
  await snapshot(page, 'panel')
  const gdp = matrix('NY.GDP.MKTP.CD').MEX
  const last = gdp.at(-1)!,
    previous = gdp.at(-2)!
  await expect(page.locator('.kpi').first()).toContainText(
    (last / 1e12).toLocaleString('es-MX', { maximumFractionDigits: 2 }),
  )
  await expect(page.locator('.kpi .footnote').first()).toContainText(
    Math.abs(((last - previous) * 100) / previous).toLocaleString('es-MX', { maximumFractionDigits: 2 }),
  )
  expect(await page.locator('#ranking .rank').count()).toBe(5)
  await page.locator('#country').selectOption('CAN')
  await page.locator('#indicator').selectOption('SP.POP.TOTL')
  await page.locator('.period summary').click()
  await page.locator('#start').selectOption('2018')
  await page.locator('#end').selectOption('2022')
  await page.locator('#apply').click()
  await page.locator('#bars').click()
  await expect(page.locator('#legend')).toContainText('Canadá')
  await expect(page.locator('#chart')).toHaveAttribute('aria-label', /2018 a 2022/)
  await expect(page.locator('#chart svg path')).not.toHaveCount(0)
  const vals = matrix('SP.POP.TOTL')
    .CAN.slice(18, 23)
    .map((v) => v! / 1e6)
    .sort((a, b) => a - b)
  await expect(page.locator('#distribution b').nth(2)).toHaveText(
    vals[2].toLocaleString('es-MX', { maximumFractionDigits: 3 }),
  )
  const csv = await download(page, 'export')
  expect(csv).toContain('"CAN","2018","' + matrix('SP.POP.TOTL').CAN[18] + '"')
  await page.locator('#detail').click()
  await expect(page.locator('#count')).toContainText('5 resultados')
})
test('Navegación, módulos, búsqueda y tema persistente', async ({ page }) => {
  await page.goto('./')
  await page.locator('#theme').click()
  const urls = await page
    .locator('nav a')
    .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).href))
  for (const url of urls) {
    await page.goto(url)
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/dark/)
    if (await page.locator('#chart').count()) await expect(page.locator('#chart svg')).toHaveCount(1)
  }
  await page.keyboard.press('Control+k')
  await page.fill('#query', 'inflacion')
  await page.locator('.results a:visible').click()
  await expect(page.locator('#indicator')).toHaveValue('FP.CPI.TOTL.ZG')
})
test('Explorador, ausencias, paginación, metadatos y descargas', async ({ page }) => {
  await page.goto('explorador/')
  await expect(page.locator('#body tr')).toHaveCount(15)
  await page.click('#next')
  await expect(page.locator('#page')).toContainText('2 /')
  await page.click('#previous')
  await page.locator('#head button').first().click()
  await expect(page.locator('#body td').first()).toHaveText('2000')
  await page.selectOption('#domain', 'Sociedad')
  await page.selectOption('#unit', '% de la población')
  await page.selectOption('#indicator', 'IT.NET.USER.ZS')
  await page.fill('#term', 'México')
  await page.selectOption('#state', 'Sin dato')
  const original = matrix('IT.NET.USER.ZS').MEX
  const missing = original.filter((v) => v == null).length
  if (missing) {
    const json = JSON.parse(await download(page, 'json'))
    expect(json.length).toBe(missing)
    expect(json[0].Valor).toBeNull()
  } else {
    await expect(page.locator('#count')).toHaveText('Sin resultados')
  }
  await page.selectOption('#state', '')
  await page.locator('#body button').first().click()
  await expect(page.locator('#fields')).toContainText('SHA-256')
  await page.keyboard.press('Escape')
  const csv = await download(page, 'csv')
  expect(csv.split('\r\n')).toHaveLength(27)
  await page.fill('#term', 'sin coincidencias')
  await expect(page.locator('#count')).toHaveText('Sin resultados')
  await expect(page.locator('#csv')).toBeDisabled()
})
test('Pivot, roll-up y detalle anual', async ({ page }) => {
  await page.goto('explorador/?id=SP.POP.TOTL&countries=MEX,BRA&view=pivot')
  await expect(page.locator('#head th')).toHaveCount(3)
  await page.locator('#body button').first().click()
  await expect(page.locator('#fields')).toContainText(String(matrix('SP.POP.TOTL').MEX.at(-1)))
  await page.keyboard.press('Escape')
  await page.selectOption('#view', 'rollup')
  await expect(page.locator('#body tr')).toHaveCount(6)
  await page.locator('#body button').first().click()
  await expect(page.locator('#view')).toHaveValue('rows')
  await expect(page.locator('#body tr')).toHaveCount(6)
})
test('DuckDB local, ejemplos, tiempos, error, límite y cancelación', async ({ page }) => {
  await page.goto('sql/')
  const query = async (sql?: string) => {
    if (sql) await page.fill('#editor', sql)
    await page.click('#run')
    await expect(page.locator('#run')).toBeEnabled({ timeout: 35000 })
    return page.locator('#status').innerText()
  }
  const t0 = performance.now()
  expect(await query()).toContain('26 filas')
  const coldMs = Math.round(performance.now() - t0)
  const result = JSON.parse(await download(page, 'json'))
  expect(result[0].billones_usd).toBeCloseTo(matrix('NY.GDP.MKTP.CD').MEX.at(-1)! / 1e12, 3)
  await snapshot(page, 'sql')
  if (evidence)
    writeFileSync(
      path + 'sql.json',
      JSON.stringify({ coldMs, status: await page.locator('#status').innerText() }, null, 2),
    )
  for (const [id, count] of [
    [1, 8],
    [2, 26],
    [3, 8],
  ]) {
    await page.selectOption('#examples', String(id))
    expect(await query()).toContain(count + ' filas')
  }
  expect(await query('SELECT count(*) AS total FROM fact_observaciones')).toContain('1 filas')
  expect(await download(page, 'csv')).toContain(String(catalog.stats.records))
  expect(await query('SELECT revision, extraccion FROM fact_observaciones LIMIT 1')).toContain('1 filas')
  await expect(page.locator('#body td').first()).toHaveText(/^\d{4}-\d{2}-\d{2}$/)
  await expect(page.locator('#body td').last()).toHaveText(/^\d{4}-\d{2}-\d{2}T/)
  expect(await query('SELECT anio FROM fact_observaciones')).toContain('500 filas')
  expect(await query('SELECT columna_ausente FROM dim_tiempo')).toContain('No se pudo')
  expect(await query('UPDATE dim_tiempo SET anio = 2024')).toContain('SELECT')
  await page.fill('#editor', 'SELECT * FROM dim_tiempo')
  await page.click('#run')
  await page.click('#stop')
  await expect(page.locator('#status')).toContainText('cancelada')
  expect(await query()).toContain('26 filas')
})
test('Alternativa sin WebAssembly', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'WebAssembly', { value: undefined }))
  await page.goto('sql/')
  await page.click('#run')
  await page.locator('#status a').click()
  await expect(page.locator('#body tr')).toHaveCount(15)
})
test('Diseño móvil y menú por teclado', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  await expect(page.locator('#chart svg')).toBeVisible()
  await snapshot(page, 'movil')
  await page.locator('#menu').press('Enter')
  await expect(page.locator('aside')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('aside')).toBeHidden()
  const urls = await page
    .locator('nav a')
    .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).href))
  for (const url of urls) {
    await page.goto(url)
    await expect(page.locator('h1')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(390)
  }
})
