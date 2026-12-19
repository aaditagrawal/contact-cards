import { contactReducer, initialContactState } from '../src/lib/contact-reducer.ts'
import type { MultiFieldKey } from '../src/lib/contact-types.ts'
import { generateVCard } from '../src/lib/vcard.ts'

type List = MultiFieldKey | 'addresses' | 'socials' | 'customFields'

let contact = initialContactState
let list: List | '' = ''
let expected = [
  { value: 'alpha', enabled: true },
  { value: 'bravo', enabled: true },
]

// Prepare two populated siblings once. Then allow either row to be hidden or removed first.
export function populate(field: List) {
  if (list) return
  list = field
  for (const { value } of expected) {
    if (field === 'addresses') {
      contact = contactReducer(contact, { type: 'ADD_ADDRESS', payload: { entryType: 'Home' } })
      const id = contact.addresses[contact.addresses.length - 1].id
      contact = contactReducer(contact, {
        type: 'UPDATE_ADDRESS',
        payload: { id, key: 'city', value },
      })
    } else if (field === 'socials') {
      contact = contactReducer(contact, { type: 'ADD_SOCIAL', payload: { platform: 'GitHub' } })
      const id = contact.socials[contact.socials.length - 1].id
      contact = contactReducer(contact, {
        type: 'UPDATE_SOCIAL',
        payload: { id, key: 'value', value },
      })
    } else if (field === 'customFields') {
      contact = contactReducer(contact, { type: 'ADD_CUSTOM_FIELD' })
      const id = contact.customFields[contact.customFields.length - 1].id
      contact = contactReducer(contact, {
        type: 'UPDATE_CUSTOM_FIELD',
        payload: { id, field: 'label', value: 'Code' },
      })
      contact = contactReducer(contact, {
        type: 'UPDATE_CUSTOM_FIELD',
        payload: { id, field: 'value', value },
      })
    } else {
      if (contact[field][0].value) {
        contact = contactReducer(contact, {
          type: 'ADD_MULTI_ENTRY',
          payload: { field, entryType: 'Work' },
        })
      }
      const id = contact[field][contact[field].length - 1].id
      contact = contactReducer(contact, {
        type: 'UPDATE_MULTI_ENTRY',
        payload: { field, id, key: 'value', value },
      })
    }
  }
}

export function toggle(index: 0 | 1) {
  if (!list || index >= expected.length) return
  const id = contact[list][index].id
  const enabled = !expected[index].enabled
  expected[index].enabled = enabled
  if (list === 'addresses')
    contact = contactReducer(contact, { type: 'TOGGLE_ADDRESS', payload: { id, enabled } })
  else if (list === 'socials')
    contact = contactReducer(contact, { type: 'TOGGLE_SOCIAL', payload: { id, enabled } })
  else if (list === 'customFields')
    contact = contactReducer(contact, {
      type: 'SET_CUSTOM_FIELD_ENABLED',
      payload: { id, enabled },
    })
  else
    contact = contactReducer(contact, {
      type: 'TOGGLE_MULTI_ENTRY',
      payload: { field: list, id, enabled },
    })
}

export function remove(index: 0 | 1) {
  if (!list || expected.length < 2) return
  const id = contact[list][index].id
  expected.splice(index, 1)
  if (list === 'addresses')
    contact = contactReducer(contact, { type: 'REMOVE_ADDRESS', payload: id })
  else if (list === 'socials')
    contact = contactReducer(contact, { type: 'REMOVE_SOCIAL', payload: id })
  else if (list === 'customFields')
    contact = contactReducer(contact, { type: 'REMOVE_CUSTOM_FIELD', payload: id })
  else
    contact = contactReducer(contact, { type: 'REMOVE_MULTI_ENTRY', payload: { field: list, id } })
}

export function isolatedRows() {
  if (!list) return true
  const rows = contact[list]
  if (rows.length !== expected.length) return false
  const card = generateVCard(contact)
  for (const value of ['alpha', 'bravo']) {
    if (card.includes(value) !== expected.some((row) => row.enabled && row.value === value))
      return false
  }
  return rows.every(
    (row, i) =>
      row.enabled === expected[i].enabled &&
      ('city' in row ? row.city : row.value) === expected[i].value,
  )
}
