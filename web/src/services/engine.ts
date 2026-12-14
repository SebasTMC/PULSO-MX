import type { AsyncDuckDBConnection } from '@duckdb/duckdb-wasm'
const base = import.meta.env.BASE_URL
let worker: Worker | undefined
let generation = 0
let connection: Promise<AsyncDuckDBConnection> | undefined

export function stop() {
  generation++
  worker?.terminate()
  worker = undefined
  connection = undefined
}

async function open(id: number) {
  if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined')
    throw Error('Este navegador requiere el explorador de datos.')
  const duck = await import('@duckdb/duckdb-wasm')
  if (id !== generation) throw Error('Cancelada')
  worker = new Worker(base + 'engine/duckdb-browser-mvp.worker.js')
  const db = new duck.AsyncDuckDB(new duck.VoidLogger(), worker)
  await db.instantiate(new URL(base + 'engine/duckdb-mvp.wasm', location.href).href)
  await db.open({ maximumThreads: 1, allowUnsignedExtensions: false })
  const con = await db.connect()
  const repo = new URL(base + 'engine', location.href).href
  await con.query("SET custom_extension_repository = '" + repo + "'")
  await con.query('LOAD parquet')
  const catalog = await fetch(base + 'data/catalog.json').then((r) => r.json())
  for (const [table, spec] of Object.entries(catalog.tables) as [
    string,
    { bytes: number; sha256: string },
  ][]) {
    if (!/^(dim|mart|fact)_[a-z_]+$/.test(table) || spec.bytes > 5000000)
      throw Error('Tabla no admitida')
    const file = table + '.parquet'
    const buffer = await (await fetch(base + 'data/' + file)).arrayBuffer()
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buffer)), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('')
    if (hash !== spec.sha256) throw Error('Fallo de integridad de ' + file)
    await db.registerFileBuffer(file, new Uint8Array(buffer))
    await con.query('CREATE TABLE ' + table + " AS SELECT * FROM read_parquet('" + file + "')")
  }
  for (const setting of [
    "memory_limit='128MB'",
    'threads=1',
    'autoinstall_known_extensions=false',
    'autoload_known_extensions=false',
    'enable_external_access=false',
    'lock_configuration=true',
  ])
    await con.query('SET ' + setting)
  return con
}

export function validate(text: string) {
  const sql = text.trim().replace(/;$/, '')
  if (sql.length > 4000 || !/^select\s/i.test(sql) || /[;\\$]|--|\/\*|\*\//.test(sql))
    throw Error('Se admite una consulta SELECT de hasta 4,000 caracteres sin comentarios.')
  if (
    /["`]|\b(?:attach|copy|pragma|install|load|export|import|call|set|create|alter|drop|delete|insert|update|unload|recursive|pivot|unpivot|pragma|duckdb_\w+|information_schema|pg_catalog)\b/i.test(
      sql,
    )
  )
    throw Error('Usa únicamente las tablas públicas y funciones del laboratorio.')
  const functions = new Set(
    'avg min max count sum round abs floor ceil coalesce nullif cast lag lead dense_rank rank row_number over as in median stddev_pop lower upper length year filter from select where and or by on'.split(
      ' ',
    ),
  )
  for (const m of sql.matchAll(/([\w]+)\s*\(/gi))
    if (!functions.has(m[1].toLowerCase())) throw Error('Función no admitida en el laboratorio.')
  return sql
}

export async function execute(input: string, ready: () => void) {
  const sql = validate(input)
  const con = await (connection ??= open(generation))
  ready()
  const result = await con.query('SELECT * FROM (' + sql + ') AS consulta LIMIT 501')
  const columns = result.schema.fields.map((f) => f.name)
  if (columns.length > 64) throw Error('Selecciona 64 columnas o menos.')
  const rows = result
    .toArray()
    .slice(0, 500)
    .map((row) =>
      columns.map((c, i) => {
        const v = row[c]
        if (v == null) return null
        const type = String(result.schema.fields[i].type)
        if (type.startsWith('Date') || type.startsWith('Timestamp')) {
          const time = new Date(Number(v)).toISOString()
          return type.startsWith('Date') ? time.slice(0, 10) : time
        }
        return typeof v === 'bigint' ? String(v) : v
      }),
    )
  return { columns, rows, truncated: result.numRows > 500 }
}
