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

/** Height, padding and text of a one-line control (text field, select trigger). */
export const fieldControlSizeClass: Record<PrFieldSize, string> = {
  md: 'pr:min-h-[2.375rem] pr:text-[length:var(--pr-font-size-md)]',
  lg: 'pr:min-h-[3.125rem] pr:text-[1.0625rem]',
}

/** Inline padding of a one-line control without icon. */
export const fieldControlPaddingClass: Record<PrFieldSize, string> = {
  md: 'pr:px-[var(--pr-space-3)]',
  lg: 'pr:px-[var(--pr-space-4)]',
}
