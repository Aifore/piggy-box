import { expect, test } from 'vitest'
import { isUsedUp, play, REST_MS, settle } from './playtime'

test('累计时长，达到上限才算用完', () => {
  let time = { used: 0, last: 0 }
  for (let s = 1; s < 600; s++) time = play(time, s * 1000, 1000)
  expect(isUsedUp(time, 10)).toBe(false)
  time = play(time, 600_000, 1000)
  expect(isUsedUp(time, 10)).toBe(true)
  expect(isUsedUp(time, 0)).toBe(false)
})

test('短暂退出不会清零，休息够了才清零', () => {
  const time = { used: 600_000, last: 1_000_000 }
  expect(settle(time, time.last + REST_MS - 1).used).toBe(600_000)
  expect(settle(time, time.last + REST_MS).used).toBe(0)
})

test('设备时间被往回调时不会一直睡着', () => {
  expect(settle({ used: 600_000, last: 1_000_000 }, 5).used).toBe(0)
})
