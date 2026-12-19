// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { initialContactState } from '@/lib/contact-reducer'
import { generateVCard } from '@/lib/vcard'
import { CardPreview } from './card-preview'

afterEach(cleanup)

describe('QR export', () => {
  const named = { ...initialContactState, firstName: 'Ada' }
  const single = generateVCard({ ...named, notes: { enabled: true, value: 'x' } })
  const room = 2331 - (Buffer.byteLength(single) - 1)

  it.each([
    ['one byte over capacity', 'x'.repeat(room + 1)],
    ['a short but oversized UTF-8 note', '⭐'.repeat(800)],
    ['an unpaired surrogate', '\ud800'],
  ])('blocks %s and recovers when the note fits', (_, value) => {
    const state = { ...named, notes: { enabled: true, value } }
    const { rerender } = render(<CardPreview state={state} accentColor="#111111" />)
    const download = screen.getByRole('button', { name: 'Download PNG' })
    expect(screen.getByRole('alert').textContent).toContain('QR code')
    expect(screen.queryByRole('img')).toBeNull()
    expect(download.hasAttribute('disabled')).toBe(true)

    const atLimit = { ...named, notes: { enabled: true, value: '😀' + 'x'.repeat(room - 4) } }
    expect(Buffer.byteLength(generateVCard(atLimit))).toBe(2331)
    rerender(<CardPreview state={atLimit} accentColor="#111111" />)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('img').tagName).toBe('svg')
    expect(download.hasAttribute('disabled')).toBe(false)
  })
})
