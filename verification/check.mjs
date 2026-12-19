import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { renders } from './renders.ts'

const dir = mkdtempSync(join(tmpdir(), 'contact-cards-'))
try {
  mkdirSync(join(dir, 'src/lib'), { recursive: true })
  mkdirSync(join(dir, 'verification'))
  for (const file of ['src/lib/contact-types.ts', 'src/lib/vcard.ts']) {
    copyFileSync(file, join(dir, file))
  }

  // JS.tla has no host crypto. Give each added row a fresh, deterministic ID.
  const reducer = 'src/lib/contact-reducer.ts'
  writeFileSync(
    join(dir, reducer),
    'let serial = 0; const crypto = { randomUUID: () => String(++serial) }\n' +
      readFileSync(reducer, 'utf8'),
  )
  // React, StyleX and the QR encoder run in Node. Only their observations enter the model.
  writeFileSync(
    join(dir, 'verification/renders.ts'),
    `export const renders = ${JSON.stringify(renders)}`,
  )

  const models = ['identity', 'values', 'fields', 'entries', 'preview'].map((name) => {
    const file = `verification/${name}.tla.ts`
    copyFileSync(file, join(dir, file))
    return join(dir, file)
  })
  const result = spawnSync(
    'tla',
    ['-frame', '-strictThrows', '-checkDeadlock', '-noTE', ...models, ...process.argv.slice(2)],
    { stdio: 'inherit' },
  )
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
} finally {
  rmSync(dir, { recursive: true, force: true })
}
