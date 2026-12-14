import { defineConfig } from 'astro/config'
import { createHash } from 'node:crypto'
import { readFileSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs'

const base = process.env.BASE_PATH || '/'
const licenses = [
  'vendor/LICENSE-DuckDB.txt',
  'vendor/LICENSE-Wasm.txt',
  ...[
    'flag-icons/LICENSE',
    '@fontsource-variable/inter/LICENSE',
    'lucide/LICENSE',
    'echarts/LICENSE',
    'echarts/NOTICE',
    'zrender/LICENSE',
    'apache-arrow/LICENSE.txt',
    'apache-arrow/NOTICE.txt',
  ].map((f) => 'node_modules/' + f),
]
writeFileSync(
  'public/credits.txt',
  licenses.map((f) => f + '\n\n' + readFileSync(f, 'utf8')).join('\n\n'),
)
const extension = readFileSync('vendor/parquet.duckdb_extension.wasm')
if (
  createHash('sha256').update(extension).digest('hex') !==
  '0785c6c95d003eff4faa7b3b4b660f02c9c92f6d68d135ddf330d42e3a650600'
)
  throw Error('Extensión incorrecta')
const dir = 'public/engine/v1.4.3/wasm_mvp'
mkdirSync(dir, { recursive: true })
writeFileSync(dir + '/parquet.duckdb_extension.wasm', extension)
if (!/^\/(?:[\w.-]+\/)*$/.test(base) || base.includes('..')) throw Error('BASE_PATH inválida')
const pointer = JSON.parse(readFileSync('../data/current.json', 'utf8'))
if (!/^[0-9a-f]{32}$/.test(pointer.task)) throw Error('Edición inválida')
const path = '../data/releases/' + pointer.task + '/public/'
for (const folder of ['data', 'engine', 'flags']) mkdirSync('public/' + folder, { recursive: true })
for (const [name, hash] of Object.entries(pointer.files)) {
  if (!/^[a-zA-Z0-9_.]+\.(json|parquet)$/.test(name)) throw Error('Ruta inválida')
  const bytes = readFileSync(path + name)
  if (createHash('sha256').update(bytes).digest('hex') !== hash) throw Error('Archivo alterado ' + name)
  writeFileSync('public/data/' + name, bytes)
}
writeFileSync(
  'public/data/build.json',
  JSON.stringify({ completed: pointer.completed, signature: pointer.signature }),
)
for (const file of ['duckdb-browser-mvp.worker.js', 'duckdb-mvp.wasm'])
  copyFileSync('node_modules/@duckdb/duckdb-wasm/dist/' + file, 'public/engine/' + file)
for (const code of ['mx', 'br', 'ar', 'co', 'cl', 'us', 'ca', 'es'])
  copyFileSync('node_modules/flag-icons/flags/4x3/' + code + '.svg', 'public/flags/' + code + '.svg')
export default defineConfig({
  base,
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
})
