import { expect, test } from 'vitest'
import { pages } from './pages'

test('第一关是白纸，后面每一关都有几页可以换', () => {
  expect(pages[0]).toHaveLength(1)
  expect(pages[0][0].lines).toBe('')
  for (const level of pages.slice(1)) {
    expect(level.length).toBeGreaterThanOrEqual(3)
    for (const { title, lines } of level) {
      expect(title).toBeTruthy()
      expect(lines).toMatch(/^</)
      expect(lines).not.toMatch(/NaN|undefined/)
    }
  }
})
