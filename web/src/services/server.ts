import { readFileSync } from 'node:fs'
import type { Catalog } from './data'
export const catalog: Catalog = JSON.parse(readFileSync('public/data/catalog.json', 'utf8'))
export const build = JSON.parse(readFileSync('public/data/build.json', 'utf8'))
