import {
  $,
  base,
  download,
  el,
  errorMessage,
  load,
  num,
  options,
  sel,
  type Catalog,
  type Matrix,
  type Value,
} from './data'
type Cell = Value | string
type Row = Cell[]
const query = new URLSearchParams(location.search)
const pageSize = 15
const input = (id: string) => $<HTMLInputElement>(id)
const checkboxes = Array.from(document.querySelectorAll<HTMLInputElement>('[name=country]'))
const setCountries = (countries: string[]) =>
  checkboxes.forEach((c) => (c.checked = countries.includes(c.value)))
const fold = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
async function main() {
  const { source, series } = await load<Catalog>('catalog')
  const seriesNode = sel('indicator'),
    view = sel('view'),
    term = input('term')
  const countries = query.get('countries') || query.get('country')
  if (countries) setCountries(countries.split(','))
  for (const key of ['start', 'end', 'view']) {
    const s = query.get(key)
    if (s && Array.from(sel(key).options).some((o) => o.value === s)) sel(key).value = s
  }
  let headers: string[] = [],
    rows: Row[] = [],
    page = 0,
    sortBy = 0,
    direction = -1,
    revision = 0
  function filterSeries() {
    const matches = Object.entries(series).filter(
      ([, m]) =>
        (!sel('domain').value || sel('domain').value === m.domain) &&
        (!sel('unit').value || sel('unit').value === m.unit),
    )
    const old = seriesNode.value
    const list: [string, string][] = matches.map(([k, m]) => [k, m.name])
    if (view.value !== 'pivot') list.unshift(['', 'Todos'])
    options(seriesNode, list, list.find(([k]) => k === old)?.[0] ?? list[0]?.[0])
  }
  filterSeries()
  const id = query.get('id')
  if (id && Object.hasOwn(series, id)) seriesNode.value = id
  function detail(key: string, iso: string, year: number, v: Cell) {
    const meta = series[key],
      box = $('fields')
    box.replaceChildren(
      el('h3', meta.name + ' · ' + source.countries[iso] + ' · ' + year),
      el('p', (v == null ? 'Sin dato' : String(v)) + ' · ' + meta.unit),
      el('p', meta.description),
      el('p', meta.warning),
      el('p', 'Revisión WDI ' + meta.revision + ' · Extracción ' + meta.extracted),
      el('p', 'SHA-256 ' + meta.sha256),
    )
    const a = el('a', 'Ficha y metodología')
    a.href = base + 'fuentes/#' + key
    box.append(a)
    $<HTMLDialogElement>('record').showModal()
  }
  function render() {
    const total = Math.ceil(rows.length / pageSize)
    $('count').textContent = rows.length ? num(rows.length) + ' resultados' : 'Sin resultados'
    $('page').textContent = (total ? page + 1 : 0) + ' / ' + total
    input('previous').disabled = page === 0
    input('next').disabled = page + 1 >= total
    input('csv').disabled = input('json').disabled = !rows.length
    const head = el('tr')
    headers.forEach((h, index) => {
      const cell = el('th'),
        button = el('button', h + (index === sortBy ? (direction > 0 ? ' ↑' : ' ↓') : ''))
      cell.setAttribute(
        'aria-sort',
        index === sortBy ? (direction > 0 ? 'ascending' : 'descending') : 'none',
      )
      button.onclick = () => {
        direction = sortBy === index ? -direction : 1
        sortBy = index
        page = 0
        sort()
      }
      cell.append(button)
      head.append(cell)
    })
    $('head').replaceChildren(head)
    $('body').replaceChildren(
      ...rows.slice(page * pageSize, (page + 1) * pageSize).map((r) => {
        const tr = el('tr')
        r.forEach((v, i) => {
          const td = el('td', typeof v === 'number' && i !== 0 ? num(v, 4) : String(v ?? 'S/D'))
          const click = (fn: () => void) => {
            const b = el('button', td.textContent!, 'textlink')
            b.onclick = fn
            td.replaceChildren(b)
          }
          if (view.value === 'rows' && i === 4)
            click(() => detail(String(r[3]), String(r[2]), Number(r[0]), v))
          if (view.value === 'pivot' && i > 0)
            click(() => detail(seriesNode.value, headers[i], Number(r[0]), v))
          if (view.value === 'rollup' && i === 0)
            click(() => {
              const decade = Number(v)
              sel('start').value = String(Math.max(decade, +sel('start').value))
              sel('end').value = String(Math.min(decade + 9, +sel('end').value))
              setCountries([String(r[1])])
              view.value = 'rows'
              filterSeries()
              seriesNode.value = String(r[2])
              refresh()
            })
          tr.append(td)
        })
        return tr
      }),
    )
  }
  function sort() {
    rows.sort((a, b) => {
      const x = a[sortBy],
        y = b[sortBy]
      if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1
      return (
        direction *
        (typeof x === 'number' && typeof y === 'number'
          ? x - y
          : String(x).localeCompare(String(y), 'es'))
      )
    })
    render()
  }
  async function update() {
    const ticket = ++revision
    filterSeries()
    const keys = Array.from(seriesNode.options)
      .map((o) => o.value)
      .filter((k) => k && (!seriesNode.value || seriesNode.value === k))
    const isos = checkboxes.filter((c) => c.checked).map((c) => c.value)
    const start = +sel('start').value,
      end = +sel('end').value
    const token = fold(term.value.trim())
    const mode = view.value,
      availability = sel('state').value
    $('message').hidden = true
    input('csv').disabled = input('json').disabled = true
    $('count').textContent = 'Cargando…'
    $('body').replaceChildren()
    const matrices = await Promise.all(keys.map((key) => load<Matrix>(key)))
    if (ticket !== revision) return
    page = 0
    sortBy = 0
    direction = -1
    const data: Row[] = [],
      roll = new Map<string, number[]>(),
      pivot = new Map<number, Row>()
    keys.forEach((key, index) => {
      const m = series[key]
      for (let y = start; y <= end; y++) {
        isos.forEach((iso, i) => {
          const v = matrices[index][iso][y - source.start]
          if (token && !fold([key, m.name, iso, source.countries[iso], y].join(' ')).includes(token))
            return
          if (availability && (v == null) !== (availability === 'Sin dato')) return
          if (mode === 'rows')
            data.push([
              y,
              source.countries[iso],
              iso,
              key,
              m.name,
              v,
              m.unit,
              v == null ? 'Ausente' : 'Validado',
              m.revision,
              m.extracted,
              'WDI',
            ])
          if (mode === 'pivot') {
            const row = pivot.get(y) ?? [y, ...isos.map(() => null)]
            row[i + 1] = v
            pivot.set(y, row)
          }
          if (mode === 'rollup') {
            const group = [y - (y % 10), iso, key].join('/')
            const counts = roll.get(group) ?? [0, 0]
            counts[0] += Number(v != null)
            counts[1]++
            roll.set(group, counts)
          }
        })
      }
    })
    const meta = series[seriesNode.value]
    $<HTMLAnchorElement>('metadata').href = base + 'catalogo/' + (meta ? '#' + seriesNode.value : '')
    if (mode === 'rows') {
      headers = [
        'Año',
        'País',
        'ISO3',
        'Código',
        'Indicador',
        'Valor',
        'Unidad',
        'Calidad',
        'Revisión',
        'Extracción UTC',
        'Fuente',
      ]
      rows = data
    } else if (mode === 'pivot') {
      headers = ['Año', ...isos]
      rows = [...pivot.values()]
    } else {
      headers = ['Década', 'ISO3', 'Código', 'Con valor', 'Celdas filtradas', 'Cobertura (%)']
      rows = Array.from(roll, ([group, [present, count]]) => {
        const [year, iso, k] = group.split('/')
        return [Number(year), iso, k, present, count, (present / count) * 100]
      })
    }
    $('instruction').textContent =
      start > end
        ? 'Selecciona un año inicial anterior o igual al final.'
        : !rows.length
          ? 'Ajusta los filtros o restablece la selección.'
          : mode === 'rows'
            ? 'Selecciona el nombre de un indicador para ver el registro y su origen. S/D indica ausencia de dato.'
            : mode === 'pivot'
              ? meta.name +
                ' · ' +
                meta.unit +
                '. Selecciona una celda para consultar su origen. S/D indica ausencia o exclusión por los filtros.'
              : 'La cobertura usa las celdas filtradas. Selecciona una década para desglosar los años.'
    sort()
  }
  function refresh() {
    update().catch(errorMessage)
  }
  document
    .querySelectorAll('main select,main input[type=checkbox]')
    .forEach((s) => s.addEventListener('change', refresh))
  term.oninput = refresh
  $('toggleCountries').onclick = () => {
    const all = checkboxes.every((c) => c.checked)
    checkboxes.forEach((c) => (c.checked = !all))
    refresh()
  }
  $('reset').onclick = () => location.assign(base + 'explorador/')
  $('previous').onclick = () => {
    page--
    render()
  }
  $('next').onclick = () => {
    page++
    render()
  }
  for (const fmt of ['json', 'csv'] as const)
    $(fmt).onclick = () => download(headers, rows, fmt, 'WDI-' + view.value + '-' + seriesNode.value)
  refresh()
}
main().catch(errorMessage)
