/**
 * Size of a form field. `md` (default): the fields of the apps. `lg`: the forms of a public site,
 * filled by people who may write on a phone, upset, or with a visual impairment: 50 px high fields,
 * 17 px text, 16 px labels.
 */
export type PrFieldSize = 'md' | 'lg'

/** Text of a label (field, option of a radio group, checkbox). */
export const fieldLabelSizeClass: Record<PrFieldSize, string> = {
  md: 'pr:text-[length:var(--pr-font-size-sm)]',
  lg: 'pr:text-[length:var(--pr-font-size-lg)]',
}

/** Height of a one-line control, for a box around its text field (combobox, number, tags). */
export const fieldControlHeightClass: Record<PrFieldSize, string> = {
  md: 'pr:min-h-[2.375rem]',
  lg: 'pr:min-h-[3.125rem]',
}

/** Text of a one-line control. */
export const fieldControlTextClass: Record<PrFieldSize, string> = {
  md: 'pr:text-[length:var(--pr-font-size-field)]',
  lg: 'pr:text-[1.0625rem]',
}

/** Height and text of a one-line control (text field, select trigger). */
export const fieldControlSizeClass: Record<PrFieldSize, string> = {
  md: `${fieldControlHeightClass.md} ${fieldControlTextClass.md}`,
  lg: `${fieldControlHeightClass.lg} ${fieldControlTextClass.lg}`,
}

/**
 * Row of a field's control and its `append` slot (a button next to the field): the button lines up with
 * the control, not with the hint or the error below it. Without the slot the row is `display: contents`,
 * so the field lays out as before.
 */
export function fieldRowClass(hasAppend: boolean): string {
  return hasAppend ? 'pr-field__row pr:flex pr:items-center pr:gap-[var(--pr-space-2)]' : 'pr:contents'
}

/** Inline padding of a one-line control without icon. */
export const fieldControlPaddingClass: Record<PrFieldSize, string> = {
  md: 'pr:px-[var(--pr-space-3)]',
  lg: 'pr:px-[var(--pr-space-4)]',
}
