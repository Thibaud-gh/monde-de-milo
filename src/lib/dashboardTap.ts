// Whether a tap is on the button that opens the parent dashboard. The first tap on a page
// readies its sound, and on a phone that stops the music the parent is listening to: this
// one must not, as the dashboard plays nothing.
export function opensDashboard(event?: Event) {
  return !!(event?.target as Partial<Element> | null | undefined)?.closest?.('.parent-link');
}
