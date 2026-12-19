import { renders } from './renders.ts'

let enabled = false
let note: keyof typeof renders = 'empty'
let preview = renders.empty.off

export function toggleNotes(next: boolean) {
  enabled = next
  preview = enabled ? renders[note].on : renders[note].off
}

export function editNote(value: 'empty' | 'short' | 'full' | 'over' | 'unicode' | 'unpaired') {
  if (!enabled) return
  note = value
  preview = renders[value].on
}

export const previewSurvives = () => preview.error === ''
export const disabledNoteOmitted = () => enabled || preview.bytes === renders.empty.off.bytes
export const downloadNeedsQr = () => preview.download === preview.qr
export const fitsLevelM = () =>
  preview.qr === ((!enabled || note !== 'unpaired') && preview.bytes <= 2331)
