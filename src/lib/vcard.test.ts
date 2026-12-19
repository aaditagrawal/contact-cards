import { describe, expect, it } from 'vitest'
import { initialContactState } from './contact-reducer'
import { generateVCard } from './vcard'

describe('vCard contact text', () => {
  it('keeps the real name private when an enabled alias is empty', () => {
    const card = generateVCard({
      ...initialContactState,
      firstName: 'Private',
      lastName: 'Person',
      useAlias: true,
      alias: '',
      emails: [{ id: '1', type: 'Work', enabled: true, value: 'person@example.com' }],
    })
    expect(card).not.toContain('Private')
    expect(card).not.toContain('Person')
    expect(card).toContain('EMAIL;TYPE=WORK:person@example.com')
  })
  it('escapes newlines and structured text delimiters', () => {
    const card = generateVCard({
      ...initialContactState,
      firstName: 'A;B',
      lastName: 'C,D',
      company: { enabled: true, value: 'A;B' },
      department: { enabled: true, value: 'C,D' },
      notes: { enabled: true, value: 'first\r\nsecond\\third' },
    })
    expect(card).toContain('N:C\\,D;A\\;B;;;')
    expect(card).toContain('ORG:A\\;B;C\\,D')
    expect(card).toContain('NOTE:first\\nsecond\\\\third')
    expect(card.split('\r\n').every((line) => !line.includes('\n'))).toBe(true)
  })

  it('includes both required name properties on a phone-only card', () => {
    const card = generateVCard({
      ...initialContactState,
      phones: [{ ...initialContactState.phones[0], value: '555' }],
    })
    expect(card).toContain('\r\nFN:\r\nN:;;;;\r\nTEL;TYPE=CELL:555\r\n')
  })

  it('terminates the vCard with a single CRLF', () => {
    const card = generateVCard({ ...initialContactState, firstName: 'Ada' })
    expect(card).toBe('BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Ada\r\nN:;Ada;;;\r\nEND:VCARD\r\n')
  })

  it('escapes text in phone and email values without escaping the fax type list', () => {
    const card = generateVCard({
      ...initialContactState,
      phones: [{ id: '1', type: 'Work Fax', enabled: true, value: '555,12;3' }],
      emails: [{ id: '2', type: 'Personal', enabled: true, value: '"a,b"@test.org' }],
    })
    expect(card).toContain('TEL;TYPE=WORK,FAX:555\\,12\\;3\r\n')
    expect(card).toContain('EMAIL;TYPE=HOME:"a\\,b"@test.org\r\n')
  })

  it('keeps website URIs intact without URL parameters', () => {
    const card = generateVCard({
      ...initialContactState,
      websites: [{ id: '1', type: 'Work', enabled: true, value: 'https://test.org/a;b,c' }],
    })
    expect(card).toContain('\r\nURL:https://test.org/a;b,c\r\n')
  })

  it('keeps full social URLs regardless of scheme case and still expands handles', () => {
    const card = generateVCard({
      ...initialContactState,
      socials: [
        { id: '1', enabled: true, platform: 'LinkedIn', value: 'HTTPS://test.org/me' },
        { id: '2', enabled: true, platform: 'GitHub', value: '@ada' },
      ],
    })
    expect(card).toContain('X-SOCIALPROFILE;TYPE=LinkedIn:HTTPS://test.org/me\r\n')
    expect(card).toContain('X-SOCIALPROFILE;TYPE=GitHub:https://github.com/ada\r\n')
  })

  it.each(['\r', '\n', '\r\n'])('keeps embedded %j from adding a property', (newline) => {
    const entry = { id: '1', enabled: true, type: 'Work', value: `a${newline}NOTE:b` }
    const card = generateVCard({
      ...initialContactState,
      phones: [entry],
      emails: [entry],
      websites: [entry],
      socials: [{ ...entry, platform: 'Other' }],
      birthday: entry,
    })
    expect(card).not.toMatch(/[\r\n]NOTE:/)
    expect(card).toContain('TEL;TYPE=WORK:a\\nNOTE:b\r\n')
    expect(card).toContain('EMAIL;TYPE=WORK:a\\nNOTE:b\r\n')
    expect(card).not.toMatch(/\r\n(?:URL|BDAY|X-SOCIALPROFILE)[:;]/)
  })
})
