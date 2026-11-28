import axe from 'axe-core'

/**
 * Runs axe-core on rendered markup and fails with a readable list of
 * violations. jsdom has no layout, so rules that need real rendering are off:
 * colour contrast (checked in the browser and by Lighthouse instead) and
 * landmark coverage (a lone page has no app shell around it).
 */
export async function expectNoAxeViolations(container: Element) {
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false },
    },
  })
  const violations = results.violations.map(
    (violation) =>
      `${violation.id}: ${violation.help}\n  ${violation.nodes.map((node) => node.html).join('\n  ')}`,
  )
  expect(violations).toEqual([])
}
