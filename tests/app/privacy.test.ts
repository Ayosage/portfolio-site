import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const files = ['src', 'content'].flatMap((dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.(tsx?|mdx|css)$/.test(f.name))
    .map((f) => join(f.parentPath, f.name)),
)

// The repo is public, so this covers the source as well as the pages.
test('nothing in the source names an employer, a school, a home city or a private inbox', () => {
  expect(files.length).toBeGreaterThan(20)
  const personal = /@gmail\.com|mailto:|linkedin\.com|JP ?Morgan|Philadelphia|Kutztown|Heavy Seas|open to work|resume\.pdf/i
  expect(files.filter((f) => personal.test(readFileSync(f, 'utf8')))).toEqual([])
})
