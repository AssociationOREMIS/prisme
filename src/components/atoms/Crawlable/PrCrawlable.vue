<script lang="ts">
import { defineComponent } from 'vue'

/**
 * The HTML copy of what Prisme components draw from their props, for Blade pages: a hero's title,
 * a button's link, the menu and footer links, the cards of a carousel. The server writes it as the
 * children of `<pr-crawlable>`, so it is in the HTML robots read without running JavaScript (the AI
 * assistants' crawlers, link extractors) and shown to visitors without JavaScript. Once Vue mounts,
 * it renders nothing: the page holds each title and link once, drawn by the real component.
 *
 * Its children are a slot Vue never renders, but Vue still compiles them with the page: text
 * written by someone stays inside a `v-pre` element, as everywhere in a Blade page.
 */
export default defineComponent({
  name: 'PrCrawlable',
  // Nothing to put attributes on.
  inheritAttrs: false,
  render: () => null,
})
</script>
