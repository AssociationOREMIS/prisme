import type { Component } from 'vue'
import { CalendarDays, Mail, PenLine, Signature, SquareCheck, Type, UserRound } from '@lucide/vue'
import type { PrPdfFieldType } from './fields'

export const pdfFieldIcons: Record<PrPdfFieldType, Component> = {
  signature: Signature,
  initials: PenLine,
  date: CalendarDays,
  name: UserRound,
  email: Mail,
  text: Type,
  checkbox: SquareCheck,
}
