import { contactReducer, initialContactState } from '../src/lib/contact-reducer.ts'
import { generateVCard } from '../src/lib/vcard.ts'

let contact = initialContactState

export function useAlias(enabled: boolean) {
  contact = contactReducer(contact, { type: 'SET_USE_ALIAS', payload: enabled })
}

export function editFirst(value: '' | 'Ada') {
  if (contact.useAlias) return
  contact = contactReducer(contact, {
    type: 'SET_NAME_FIELD',
    payload: { field: 'firstName', value },
  })
}

export function editAlias(value: '' | 'Sky') {
  if (!contact.useAlias) return
  contact = contactReducer(contact, { type: 'SET_NAME_FIELD', payload: { field: 'alias', value } })
}

export function editPhone(value: '' | '555') {
  const phone = contact.phones[0]
  if (!phone.enabled) return
  contact = contactReducer(contact, {
    type: 'UPDATE_MULTI_ENTRY',
    payload: { field: 'phones', id: phone.id, key: 'value', value },
  })
}

export function togglePhone(enabled: boolean) {
  contact = contactReducer(contact, {
    type: 'TOGGLE_MULTI_ENTRY',
    payload: { field: 'phones', id: contact.phones[0].id, enabled },
  })
}

function displayName() {
  return contact.useAlias ? contact.alias : contact.firstName
}

function hasPhone() {
  return contact.phones[0].enabled && contact.phones[0].value !== ''
}

export function requiredNames() {
  if (!displayName() && !hasPhone()) return true
  const lines = generateVCard(contact).split('\r\n')
  const structured = contact.useAlias ? `${contact.alias};;;;` : `;${contact.firstName};;;`
  return lines.includes(`FN:${displayName()}`) && lines.includes(`N:${structured}`)
}

export function onlySelectedValues() {
  const card = generateVCard(contact)
  return (
    card.includes('Ada') === (displayName() === 'Ada') &&
    card.includes('Sky') === (displayName() === 'Sky') &&
    card.includes('555') === hasPhone()
  )
}

export function framing() {
  if (!displayName() && !hasPhone()) return true
  const card = generateVCard(contact)
  return card.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\n') && card.endsWith('\r\nEND:VCARD\r\n')
}
