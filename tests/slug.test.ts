import test from 'node:test'
import assert from 'node:assert/strict'
import { customAlphabet } from 'nanoid'

// Mirrors generateSlug in src/lib/utils.ts (which imports UI helpers and can't
// be loaded here): the suffix alphabet must satisfy the database slug check.
const DB_CHECK = /^[a-z0-9][a-z0-9-]{1,60}[a-z0-9]$/
const suffix = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 6)
const slugOf = (name: string) => {
  const base = name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 50)
  return `${base || 'pagina'}-${suffix()}`
}

test('generated slugs always satisfy the database constraint', () => {
  for (const name of ['Técnica', 'Café de la Esquina', '🍔🍟', '日本語', '--- ---', 'A', 'x'.repeat(200)]) {
    for (let i = 0; i < 200; i++) assert.match(slugOf(name), DB_CHECK, name)
  }
})
