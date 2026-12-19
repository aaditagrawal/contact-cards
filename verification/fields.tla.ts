import { contactReducer, initialContactState } from '../src/lib/contact-reducer.ts'
import type { SimpleFieldKey } from '../src/lib/contact-types.ts'
import { generateVCard } from '../src/lib/vcard.ts'

// Exercise one independently toggleable field per run from the empty form.
let contact = initialContactState
let selected: SimpleFieldKey | '' = ''
let enabled = false
let value = ''

export function enable(field: SimpleFieldKey) {
  if (selected !== '' && selected !== field) return
  selected = field
  enabled = true
  contact = contactReducer(contact, { type: 'SET_SIMPLE_ENABLED', payload: { field, enabled } })
}

export function disable() {
  if (!selected || !enabled) return
  enabled = false
  contact = contactReducer(contact, {
    type: 'SET_SIMPLE_ENABLED',
    payload: { field: selected, enabled },
  })
}

export function edit(clear: boolean) {
  if (!selected || !enabled) return
  value = clear ? '' : selected === 'birthday' ? '2001-02-03' : 'example'
  contact = contactReducer(contact, {
    type: 'SET_SIMPLE_VALUE',
    payload: { field: selected, value },
  })
}

export function retainsValue() {
  return !selected || (contact[selected].enabled === enabled && contact[selected].value === value)
}

export function onlyEnabledValues() {
  const card = generateVCard(contact)
  return (card.includes('example') || card.includes('2001-02-03')) === (enabled && value !== '')
}
