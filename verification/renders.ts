import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { runnerImport } from 'vite'
import config from '../vite.config.ts'
import { initialContactState } from '../src/lib/contact-reducer.ts'
import { generateVCard } from '../src/lib/vcard.ts'

const {
  module: { CardPreview },
} = await runnerImport<typeof import('../src/components/card-preview')>(
  './src/components/card-preview.tsx',
  {
    configFile: false,
    resolve: config.resolve,
    plugins: config.plugins?.filter(
      (plugin) => plugin && 'name' in plugin && plugin.name === 'stylex-compiler',
    ),
  },
)

// Size the note from the serialized envelope so both revisions hit the same byte boundaries.
const named = { ...initialContactState, firstName: 'Ada' }
const single = generateVCard({ ...named, notes: { enabled: true, value: 'x' } })
const room = 2331 - (Buffer.byteLength(single) - 1)

function observe(value: string, enabled: boolean) {
  const state = { ...named, notes: { enabled, value } }
  const bytes = Buffer.byteLength(generateVCard(state))
  try {
    const html = renderToStaticMarkup(createElement(CardPreview, { state, accentColor: '#111111' }))
    const button = html
      .match(/<button\b[^>]*>.*?<\/button>/gs)
      ?.find((tag) => tag.includes('Download PNG'))
    if (!button) throw new Error('Missing download button')
    return {
      bytes,
      error: '',
      qr: /<svg\b[^>]*role="img"/.test(html),
      download: !button.includes('disabled='),
    }
  } catch (error) {
    if (!(error instanceof RangeError || error instanceof URIError)) throw error
    return { bytes, error: error.message, qr: false, download: false }
  }
}

function sample(value: string) {
  return { on: observe(value, true), off: observe(value, false) }
}

export const renders = {
  empty: sample(''),
  short: sample('Hi'),
  full: sample('a'.repeat(room)),
  over: sample('a'.repeat(room + 1)),
  unicode: sample('⭐'.repeat(800)),
  unpaired: sample('\ud800'),
}
