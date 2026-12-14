import { execute, stop } from './engine'
import { $, sel, el, base, download, options } from './data'
const examples = [
  [
    'PIB de México',
    `SELECT anio, iso3, round(valor / 1e12, 3) AS billones_usd
FROM fact_observaciones
WHERE indicador = 'NY.GDP.MKTP.CD' AND iso3 = 'MEX'
ORDER BY anio DESC`,
  ],
  [
    'Cobertura por país',
    `SELECT g.pais, count(f.valor) AS disponibles
FROM fact_observaciones f
JOIN dim_geografia g ON g.iso3 = f.iso3
GROUP BY g.pais
HAVING count(f.valor) > 0
ORDER BY disponibles DESC, g.pais`,
  ],
  [
    'Ventana anual',
    `SELECT anio, valor,
  lag(valor) OVER (ORDER BY anio) AS anterior
FROM fact_observaciones
WHERE iso3 = 'MEX' AND indicador = 'SP.POP.TOTL'
ORDER BY anio`,
  ],
  [
    'Último dato de Internet',
    `SELECT iso3, anio, valor, anterior
FROM mart_ultimo
WHERE indicador = 'IT.NET.USER.ZS'
ORDER BY anio DESC, valor DESC`,
  ],
]
const editor = $<HTMLTextAreaElement>('editor')
const run = $<HTMLButtonElement>('run'),
  cancel = $<HTMLButtonElement>('stop')
const status = $('status')
options(
  sel('examples'),
  examples.map(([name], i) => [String(i), name]),
)
editor.value = examples[0][1]
sel('examples').onchange = () => (editor.value = examples[+sel('examples').value][1])
let token = 0,
  timer = 0
function busy(working: boolean) {
  run.disabled = working
  cancel.disabled = !working
  sel('examples').disabled = working
  editor.readOnly = working
}
function abort(message: string) {
  token++
  clearTimeout(timer)
  stop()
  status.textContent = message
  busy(false)
}
cancel.onclick = () => abort('Consulta cancelada. El motor se reiniciará al ejecutar.')
run.onclick = async () => {
  const ticket = ++token
  busy(true)
  $('head').replaceChildren()
  $('body').replaceChildren()
  status.textContent = 'Preparando motor y tablas…'
  for (const id of ['csv', 'json']) $<HTMLButtonElement>(id).disabled = true
  timer = window.setTimeout(
    () => abort('Se agotó el tiempo de carga. Usa el explorador o reintenta.'),
    60000,
  )
  let started = performance.now()
  try {
    const { columns, rows, truncated } = await execute(editor.value, () => {
      if (ticket !== token) return
      started = performance.now()
      clearTimeout(timer)
      timer = window.setTimeout(() => abort('Se alcanzó el límite de 10 segundos.'), 10000)
      status.textContent = 'Ejecutando consulta…'
    })
    if (ticket !== token) return
    const ms = (performance.now() - started).toFixed(1)
    const head = el('tr')
    for (const c of columns) head.append(el('th', c))
    $('head').append(head)
    for (const row of rows) {
      const tr = el('tr')
      for (const v of row) tr.append(el('td', String(v ?? 'NULL')))
      $('body').append(tr)
    }
    status.textContent =
      rows.length +
      ' filas · ' +
      ms +
      ' ms' +
      (truncated ? ' · Vista limitada a las primeras 500 filas' : '')
    for (const fmt of ['csv', 'json'] as const) {
      const btn = $<HTMLButtonElement>(fmt)
      btn.disabled = false
      btn.onclick = () => download(columns, rows, fmt, 'consulta')
    }
  } catch (e) {
    if (ticket !== token) return
    status.textContent =
      'No se pudo ejecutar. Revisa las columnas y la sintaxis. ' + String(e).slice(0, 550) + ' '
    const a = el('a', 'Abrir explorador')
    a.href = base + 'explorador/'
    status.append(a)
    stop()
  } finally {
    if (ticket === token) {
      clearTimeout(timer)
      busy(false)
    }
  }
}
editor.onkeydown = (e) => {
  if (e.ctrlKey && e.key === 'Enter') {
    e.preventDefault()
    run.click()
  }
}
addEventListener('pagehide', stop)
