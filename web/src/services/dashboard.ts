import {
  $,
  sel,
  el,
  num,
  base,
  flag,
  load,
  download,
  errorMessage,
  type Matrix,
  type Catalog,
  type Value,
} from './data'
import { plot } from './chart'

function spark(values: Value[], i: number) {
  const valid = values.filter((v): v is number => v != null)
  const min = Math.min(...valid),
    span = Math.max(...valid) - min || 1
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 100 46')
  const grad = 'gradient' + i
  // La geometría usa exclusivamente coordenadas numéricas locales.
  const segments = values
    .map((v, index) =>
      v === null
        ? '|'
        : (2 + (96 * index) / (values.length - 1 || 1)).toFixed(2) +
          ',' +
          (39 - ((v - min) * 34) / span).toFixed(2),
    )
    .join(' ')
    .split('|')
  svg.innerHTML =
    '<defs><linearGradient id="' +
    grad +
    '" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".27"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>'
  for (const s of segments) {
    const points = s.trim().split(' ')
    if (!points[0]) continue
    const start = points[0].split(',')[0],
      end = points.at(-1)!.split(',')[0]
    svg.innerHTML +=
      '<polygon points="' +
      start +
      ',46 ' +
      s +
      ' ' +
      end +
      ',46" fill="url(#' +
      grad +
      ')"/><polyline fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="' +
      s +
      '"/><circle cx="' +
      end +
      '" cy="' +
      points.at(-1)!.split(',')[1] +
      '" r="2.1" fill="currentColor"/>'
  }
  return svg
}

async function main() {
  const { source, series } = await load<Catalog>('catalog')
  const cards = Array.from(document.querySelectorAll<HTMLButtonElement>('.kpi'))
  const draw = plot($('chart'))
  let request = 0,
    bar = false
  let first = +sel('start').value,
    last = +sel('end').value
  const indicator = sel('indicator')
  const country = sel('country')
  function scale(id: string) {
    if (id === 'NY.GDP.MKTP.CD')
      return { factor: 1e12, unit: 'Billones de USD corrientes', short: 'billones USD' }
    if (id === 'SP.POP.TOTL') return { factor: 1e6, unit: 'Millones de personas', short: 'millones' }
    if (series[id].unit.startsWith('%')) return { factor: 1, unit: series[id].unit, short: '%' }
    return {
      factor: 1,
      unit: series[id].unit,
      short: series[id].unit.startsWith('USD') ? 'USD' : series[id].unit === 'Años' ? 'años' : 'pts.',
    }
  }
  async function update() {
    const ticket = ++request
    const iso = country.value,
      id = indicator.value
    const start = first - source.start,
      finish = last - source.start
    const latam = ['BRA', 'MEX', 'ARG', 'COL', 'CHL']
    if (!latam.includes(iso)) sel('scope').value = 'all'
    sel('scope').options[0].disabled = !latam.includes(iso)
    const countries = Object.keys(source.countries).filter(
      (c) => sel('scope').value === 'all' || latam.includes(c),
    )
    $('message').hidden = true
    $<HTMLButtonElement>('export').disabled = true
    $<HTMLImageElement>('flag').src = flag(iso)
    $('selectedCountry').textContent = source.countries[iso]
    $('period').textContent = first + ' – ' + last
    $('period').parentElement!.parentElement!.removeAttribute('open')
    const data = await Promise.all([id, ...cards.map((c) => c.dataset.key!)].map((k) => load<Matrix>(k)))
    if (ticket !== request) return
    cards.forEach((card, i) => {
      const key = card.dataset.key!,
        values = data[i + 1][iso].slice(start, finish + 1)
      const { factor, short } = scale(key)
      const at = values.findLastIndex((v) => v != null)
      const stamp = card.querySelector<HTMLElement>('.stamp')!
      stamp.textContent = at < 0 ? '' : String(first + at)
      const value = card.querySelector<HTMLElement>('.readout')!
      value.textContent = at < 0 ? 'Sin dato' : num(values[at]! / factor) + ' '
      if (at >= 0) value.append(el('small', short))
      const previous = values[at - 1],
        foot = card.querySelector<HTMLElement>('.footnote')!
      foot.textContent = 'Sin comparación'
      if (previous != null && (short === '%' || previous !== 0)) {
        const d = (values[at]! - previous) * (short === '%' ? 1 : 100 / Math.abs(previous))
        foot.replaceChildren(
          el(
            'b',
            (d > 0 ? '↗ ' : d < 0 ? '↘ ' : '') + num(Math.abs(d)) + (short === '%' ? ' pp' : '%'),
            d < 0 ? 'down' : 'up',
          ),
          el('span', 'vs. ' + (first + at - 1)),
        )
      }
      card.querySelector('.spark')!.replaceChildren(spark(values, i))
      card.disabled = false
      card.setAttribute('aria-pressed', String(key === id))
      card.onclick = () => {
        indicator.value = key
        refresh()
      }
    })
    const { factor, unit } = scale(id),
      meta = series[id]
    const matrix = data[0],
      line = matrix[iso].slice(start, finish + 1).map((v) => (v == null ? null : v / factor))
    const years = line.map((_, i) => first + i)
    const sorted = line.filter((v): v is number => v !== null).sort((a, b) => a - b)
    const label = source.countries[iso] + ' · ' + unit
    $('legend').textContent = label
    $('chart').setAttribute('aria-label', meta.name + ' · ' + label + ' · ' + first + ' a ' + last)
    $('chart').classList.toggle('empty', !sorted.length)
    draw(years, line, bar, unit)
    $<HTMLAnchorElement>('meta').href = base + 'catalogo/#' + id
    $<HTMLAnchorElement>('source').href = base + 'fuentes/#' + id
    const route = base + 'explorador/?id=' + id + '&start=' + first + '&end=' + last
    $<HTMLAnchorElement>('detail').href = route + '&country=' + iso
    $<HTMLAnchorElement>('compareLink').href = route + '&view=pivot&countries=' + countries.join(',')
    let pos = finish
    while (pos >= start && countries.every((c) => matrix[c][pos] == null)) pos--
    if (pos < start) pos = finish
    const ranked = countries
      .map((c) => ({ iso: c, v: matrix[c][pos] }))
      .sort((a, b) => (b.v ?? -Infinity) - (a.v ?? -Infinity))
    const low = Math.min(0, ...ranked.map((r) => r.v ?? 0))
    const high = Math.max(0, ...ranked.map((r) => r.v ?? 0))
    const width = high - low || 1
    $('comparison').textContent = meta.name + ' · ' + (source.start + pos) + ' · ' + unit
    $('ranking').replaceChildren(
      ...ranked.map((r) => {
        const row = el('button', undefined, 'rank' + (r.iso === iso ? ' current' : ''))
        const img = el('img')
        img.src = flag(r.iso)
        img.alt = ''
        const track = el('span', undefined, 'track'),
          fill = el('span')
        if (r.v !== null) {
          fill.style.width = (100 * Math.abs(r.v)) / width + '%'
          fill.style.left = (100 * (Math.min(0, r.v) - low)) / width + '%'
          if (r.v < 0) fill.className = 'negative'
          track.append(fill)
        }
        row.append(
          img,
          el('span', source.countries[r.iso]),
          track,
          el('b', r.v == null ? 'S/D' : num(r.v / factor)),
        )
        row.title = r.v == null ? 'Sin dato' : num(r.v, 6) + ' ' + meta.unit
        row.onclick = () => {
          country.value = r.iso
          refresh()
        }
        return row
      }),
    )
    $('scopeLabel').textContent = meta.name + ' · ' + label + ' · ' + first + ' – ' + last
    const quantile = (p: number) => {
      const x = p * (sorted.length - 1),
        a = Math.floor(x)
      return sorted.length ? num(sorted[a] + (sorted[Math.ceil(x)] - sorted[a]) * (x - a), 3) : 'S/D'
    }
    $('distribution').replaceChildren(
      ...['Mínimo', 'Percentil 25', 'Mediana', 'Percentil 75', 'Máximo'].map((s, i) => {
        const d = el('div')
        d.append(el('small', s), el('b', quantile(i / 4)))
        return d
      }),
    )
    $('warning').textContent = sorted.length + ' años con datos de ' + years.length + '. ' + meta.warning
    const save = $<HTMLButtonElement>('export')
    save.disabled = false
    save.onclick = () =>
      download(
        ['indicador', 'iso3', 'anio', 'valor', 'unidad', 'fuente', 'revision'],
        countries.flatMap((c) =>
          years.map((y) => [
            id,
            c,
            y,
            matrix[c][y - source.start],
            meta.unit,
            meta.origin,
            meta.revision,
          ]),
        ),
        'csv',
        'pulso-' + id,
      )
  }
  function refresh() {
    update().catch(errorMessage)
  }
  for (const node of [indicator, country, sel('scope')]) node.onchange = refresh
  $('apply').onclick = () => {
    first = Math.min(+sel('start').value, +sel('end').value)
    last = Math.max(+sel('start').value, +sel('end').value)
    sel('start').value = String(first)
    sel('end').value = String(last)
    refresh()
  }
  for (const type of ['bars', 'line'])
    $(type).onclick = () => {
      bar = type === 'bars'
      $('bars').setAttribute('aria-pressed', String(bar))
      $('line').setAttribute('aria-pressed', String(!bar))
      refresh()
    }
  addEventListener('palette', refresh)
  refresh()
}
main().catch(errorMessage)
