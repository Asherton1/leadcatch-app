/**
 * BREAKPOINT ADVICE (tier 1: recommend, never touch)
 *
 * Breakpoint already finds the field people stop on. A diagnosis nobody acts
 * on is worth nothing, so this turns it into a named change and an estimate
 * of what that change is worth.
 *
 * The estimate is arithmetic on the customer's OWN observed numbers and
 * nothing else: if this one field behaved like the rest of their form
 * already behaves, how many more people would have finished. No industry
 * multiplier, no benchmark, no invented lift. The method is stated on screen
 * next to the figure so anybody can check it.
 *
 * This never modifies a customer's form. Applying a change is a separate
 * decision with its own risks.
 */

export interface FieldStat {
  name: string
  reached: number
  stoppedHere: number
  dropRate: number
}

export interface Advice {
  field: string
  /** the change, in the imperative */
  action: string
  /** why this change and not another */
  because: string
  /** extra completions over the same period if this field behaved like the others */
  recoverable: number
  /** the typical drop across the customer's other fields, as a percentage */
  typicalDrop: number
  /** this field's drop, as a percentage */
  thisDrop: number
  /** false when there is not enough data to say anything yet */
  confident: boolean
}

const PHONE = /phone|mobile|cell|tel/i
const EMAIL = /e[-_]?mail/i
const NAME = /name/i
const FREE = /message|comment|detail|describe|tell[-_ ]?us|question|note|how[-_ ]?can/i
const BUDGET = /budget|price|cost|spend|revenue|income/i
const ADDRESS = /address|street|city|zip|postal|state|suite/i
const DATE = /date|time|when|schedule|appointment|dob|birth/i
const UPLOAD = /upload|file|attach|document|photo/i

function median(ns: number[]): number {
  if (ns.length === 0) return 0
  const s = [...ns].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2)
}

export function prettyField(name: string): string {
  return name
    .replace(/^form_fields\[|\]$/g, '')
    .replace(/[_-]/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim()
}

/**
 * @param stats  per-field, in form order
 * @param worst  the field with the worst drop, as the panel already picks it
 */
export function adviseOn(stats: FieldStat[], worst: FieldStat | null): Advice | null {
  if (!worst || stats.length < 2) return null

  const i = stats.findIndex(s => s.name === worst.name)
  const others = stats.filter(s => s.name !== worst.name && s.reached >= 3).map(s => s.dropRate)
  const typicalDrop = median(others)
  const thisDrop = worst.dropRate

  // How many more would have finished if this field were as ordinary as the rest.
  const gap = Math.max(0, thisDrop - typicalDrop)
  const recoverable = Math.round(worst.reached * (gap / 100))

  const label = prettyField(worst.name)
  const isLast = i === stats.length - 1
  const isEarly = i <= 1
  const n = worst.name

  let action: string
  let because: string

  if (UPLOAD.test(n)) {
    action = `Make "${label}" optional, or ask for it after they have submitted.`
    because = 'An upload means leaving the form to go and find a file. Most people do not come back.'
  } else if (BUDGET.test(n)) {
    action = `Move "${label}" to the end, or replace it with a range they can pick.`
    because = 'People will not type a number they think will be used against them before they trust you.'
  } else if (FREE.test(n) && !isLast) {
    action = `Move "${label}" to the end of the form and mark it optional.`
    because = 'A free-text box mid-form turns a thirty-second task into writing. Asked last, it gets skipped rather than abandoned.'
  } else if (ADDRESS.test(n)) {
    action = `Drop "${label}" from the form and collect it when you book them.`
    because = 'A full address is a lot to type on a phone and you do not need it to call somebody back.'
  } else if (DATE.test(n) && !isLast) {
    action = `Move "${label}" after their contact details.`
    because = 'Once you have a name and a number you can reach them even if they stop here. Asked first, a date costs you the lead.'
  } else if (PHONE.test(n) && isEarly) {
    action = `Move "${label}" below the email field.`
    because = 'Asking for a phone number before anything else reads as a sales call. After an email it reads as a callback.'
  } else if (PHONE.test(n)) {
    action = `Mark "${label}" optional, and say what you will use it for.`
    because = 'A required phone number is the most common single reason a service form is abandoned.'
  } else if (EMAIL.test(n) && isEarly) {
    action = `Ask for a first name before "${label}".`
    because = 'An easy first field gets people moving. Starting with an email address asks for commitment before any has been earned.'
  } else if (NAME.test(n) && !isEarly) {
    action = `Move "${label}" to the top of the form.`
    because = 'A name is the easiest thing to type. Late in a form it reads as one more hurdle.'
  } else if (isLast) {
    action = `Make "${label}" optional, or remove it.`
    because = 'This is the last thing between them and submitting, and it is where they stop. It is costing more than it collects.'
  } else {
    action = `Move "${label}" later in the form, or make it optional.`
    because = 'More people stop on this field than any other, and it is not one you need in order to reach them.'
  }

  return {
    field: worst.name,
    action,
    because,
    recoverable,
    typicalDrop,
    thisDrop,
    // Anything less and we would be reading noise. Say so rather than guess.
    confident: worst.reached >= 25 && worst.stoppedHere >= 5 && others.length >= 2,
  }
}
