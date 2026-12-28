import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { PrButton } from '../../index'

const meta = {
  title: 'Foundations/Motion',
} satisfies Meta

// noinspection JSUnusedGlobalSymbols
export default meta
type Story = StoryObj<typeof meta>

// The halo of a call to action breathes for as long as the button is on screen: only its opacity may
// move (the graphics card does it alone), a moving shadow redrew the page 60 times a second.
// noinspection JSUnusedGlobalSymbols
export const PulseHalo: Story = {
  render: () => ({
    components: { PrButton },
    template: '<div style="padding: 2rem"><PrButton variant="cta" size="lg" href="#don" pulse>Faire un don</PrButton></div>',
  }),
  play: async ({ canvas }) => {
    const button = canvas.getByRole('link', { name: 'Faire un don' })
    const halo = getComputedStyle(button, '::after')
    await expect(halo.boxShadow).toContain('4px')

    const pulse = button.getAnimations({ subtree: true }).find(animation => (animation as CSSAnimation).animationName === 'pr-pulse-glow')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (pulse && !reduced) {
      pulse.pause()
      const opacityAt = (time: number) => {
        pulse.currentTime = time
        return Number(halo.opacity)
      }
      const properties = (pulse.effect as KeyframeEffect).getKeyframes().flatMap(frame => Object.keys(frame))
      await expect(new Set(properties.filter(name => !['offset', 'computedOffset', 'easing', 'composite'].includes(name)))).toEqual(new Set(['opacity']))
      await expect([opacityAt(0), opacityAt(1500)]).toEqual([0, 1])
      // Over (reduced motion plays it once, in 1 ms): no halo left around the button.
      pulse.cancel()
      await expect(halo.opacity).toBe('0')
    }

    // While its form is being sent, the same ::after is the spinner, without the halo.
    button.setAttribute('data-prisme-submitting', '')
    await expect(halo.boxShadow).toBe('none')
    button.removeAttribute('data-prisme-submitting')
  },
}
