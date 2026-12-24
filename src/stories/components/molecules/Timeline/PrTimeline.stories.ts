import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { BadgeCheck, FilePlus2, Link2, Send, Signature } from '@lucide/vue'
import { expect, within } from 'storybook/test'
import { PrTimeline } from '../../../../components/molecules/Timeline'
import '../../../stories.css'

const meta = {
  title: 'Data display/Timeline',
  component: PrTimeline,
  tags: ['autodocs'],
  args: {
    ariaLabel: 'Journal du document',
    timeZone: 'Europe/Paris',
    seconds: true,
    items: [
      { id: 1, title: 'Document créé', datetime: '2026-12-24T09:58:10+01:00', description: 'Par Alex DURAND', icon: FilePlus2 },
      { id: 2, title: 'Envoyé en signature', datetime: '2026-12-24T10:02:41+01:00', description: 'À Camille MARTIN', icon: Send, tone: 'info' },
      { id: 3, title: 'Lien ouvert', datetime: '2026-12-24T10:31:02+01:00', icon: Link2, tone: 'info', details: [{ label: 'Adresse IP', value: '192.0.2.14' }, { label: 'Navigateur', value: 'Firefox 146, Ubuntu' }] },
      { id: 4, title: 'Signé', datetime: '2026-12-24T10:32:05+01:00', description: 'Par Camille MARTIN', icon: Signature, tone: 'success' },
      { id: 5, title: 'Terminé', dateLabel: 'En attente du PDF final', icon: BadgeCheck },
    ],
  },
} satisfies Meta<typeof PrTimeline>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('list', { name: 'Journal du document' })).toBeVisible()
    await expect(canvas.getAllByRole('listitem')).toHaveLength(5)
    await expect(canvasElement.querySelector('time[datetime="2026-12-24T10:32:05+01:00"]')).toHaveTextContent(/24 décembre 2026.*10:32:05/)
  },
}
