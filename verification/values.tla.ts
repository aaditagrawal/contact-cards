import { contactReducer, initialContactState } from '../src/lib/contact-reducer.ts'
import { generateVCard } from '../src/lib/vcard.ts'

// Independent single edits. Keep the serialized result in the trace, including line breaks.
const named = { ...initialContactState, firstName: 'Ada' }
const linkedIn = contactReducer(named, { type: 'ADD_SOCIAL', payload: { platform: 'LinkedIn' } })
let card = generateVCard(named)
let sample = ''

export function update(field: 'phones' | 'emails' | 'websites') {
  sample = field
  const value =
    field === 'phones'
      ? '555,12;3'
      : field === 'emails'
        ? '"a,b"@test.org'
        : 'https://test.org/a;b,c'
  card = generateVCard(
    contactReducer(named, {
      type: 'UPDATE_MULTI_ENTRY',
      payload: { field, id: named[field][0].id, key: 'value', value },
    }),
  )
}

export function addProfile(value: 'HTTPS://test.org/me' | 'https://test.org/me' | '@ada') {
  sample = value
  card = generateVCard(
    contactReducer(linkedIn, {
      type: 'UPDATE_SOCIAL',
      payload: { id: linkedIn.socials[0].id, key: 'value', value },
    }),
  )
}

// The serializer also accepts programmatic contacts, independent of HTML input sanitization.
export function multiline(field: 'phones' | 'emails' | 'websites' | 'socials' | 'birthday') {
  sample = `multiline ${field}`
  const state = { ...named }
  const value = 'a\r\nNOTE:b'
  if (field === 'birthday') state.birthday = { enabled: true, value }
  else if (field === 'socials')
    state.socials = [{ id: '1', platform: 'LinkedIn', enabled: true, value }]
  else state[field] = [{ ...state[field][0], value }]
  card = generateVCard(state)
}

export const onePropertyPerValue = () => !card.includes('\r\nNOTE:')
export const telephoneText = () =>
  sample !== 'phones' || card.includes('TEL;TYPE=CELL:555\\,12\\;3\r\n')
export const emailText = () =>
  sample !== 'emails' || card.includes('EMAIL;TYPE=HOME:"a\\,b"@test.org\r\n')
export const websiteUri = () =>
  sample !== 'websites' || card.includes('\r\nURL:https://test.org/a;b,c\r\n')
export const profileUrl = () =>
  !sample.includes('test.org/me') || card.includes(`X-SOCIALPROFILE;TYPE=LinkedIn:${sample}\r\n`)
export const profileHandle = () =>
  sample !== '@ada' ||
  card.includes('X-SOCIALPROFILE;TYPE=LinkedIn:https://linkedin.com/in/ada\r\n')
