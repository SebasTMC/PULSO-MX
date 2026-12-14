export const base = import.meta.env.BASE_URL
export type Value = number | null
export type Matrix = Record<string, Value[]>
type RecordInfo = { url: string; sha256: string; extracted: string }
export type Series = RecordInfo & {
  name: string
  official: string
  domain: string
  unit: string
  description: string
  warning: string
  authors: string
  method: string
  origin: string
  metadata: RecordInfo
  revision: string
  start: number
  end: number
  count: number
}
export type Catalog = {
  source: {
    name: string
    institution: string
    license: string
    updates: string
    terms: string
    notes: string
    licenceURL: string
    start: number
    end: number
    countries: Record<string, string>
  }
  series: Record<string, Series>
  tables: Record<string, { grain: string; rows: number; columns: Record<string, string> }>
  stats: Record<string, number>
  samples: { key: string; iso: string; year: number; original: number; parquet: number }[]
  checks: string[]
  extracted: string
}
export const flags: Record<string, string> = {
  MEX: 'mx',
  BRA: 'br',
  ARG: 'ar',
  COL: 'co',
  CHL: 'cl',
  USA: 'us',
  CAN: 'ca',
  ESP: 'es',
}
export const flag = (iso: string) => base + 'flags/' + flags[iso] + '.svg'
export const num = (v: number, digits = 2) =>
  v.toLocaleString('es-MX', { maximumFractionDigits: digits })
export const longDate = (s: string) =>
  new Date(s).toLocaleString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'America/Mexico_City',
  })
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const sel = (id: string) => $<HTMLSelectElement>(id)
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, cls = '') {
  const n = document.createElement(tag)
  if (text !== undefined) n.textContent = text
  if (cls) n.className = cls
  return n
}
export function options(node: HTMLSelectElement, entries: [string, string][], value?: string) {
  node.replaceChildren(...entries.map(([k, v]) => new Option(v, k)))
  if (value !== undefined) node.value = value
}
const cache = new Map<string, Promise<unknown>>()
export function load<T>(id: string): Promise<T> {
  if (!cache.has(id))
    cache.set(
      id,
      fetch(base + 'data/' + id + '.json')
        .then((r) => {
          if (!r.ok) throw Error('No se pudo cargar ' + id)
          return r.json()
        })
        .catch((e) => {
          cache.delete(id)
          throw e
        }),
    )
  return cache.get(id) as Promise<T>
}
export function download(columns: string[], rows: unknown[][], format: 'csv' | 'json', name: string) {
  function cell(value: unknown) {
    let s = value == null ? '' : String(value)
    if (typeof value === 'string' && /^\s*[=+@-]/.test(s)) s = "'" + s
    return '"' + s.replaceAll('"', '""') + '"'
  }
  const output =
    format === 'csv'
      ? '\uFEFF' + [columns, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')
      : JSON.stringify(
          rows.map((row) => Object.fromEntries(columns.map((c, i) => [c, row[i]]))),
          null,
          2,
        )
  const a = el('a')
  a.href = URL.createObjectURL(
    new Blob([output], { type: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json' }),
  )
  a.download = name + '.' + format
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
export function errorMessage(e: unknown) {
  $('message').hidden = false
  $('message').textContent =
    'No se puede mostrar esta vista. ' +
    (e instanceof Error ? e.message : String(e)) +
    '. Recarga la página para volver a intentar.'
}
