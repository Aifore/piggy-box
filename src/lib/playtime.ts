/** 休息这么久之后，游戏时长重新计算 */
export const REST_MS = 30 * 60_000

export interface PlayTime {
  /** 已经玩了多久（毫秒） */
  used: number
  /** 上次在玩的时间戳 */
  last: number
}

/** 休息够了就清零；设备时间被往回调也清零，避免一直醒不过来 */
export function settle(time: PlayTime, now: number): PlayTime {
  const idle = now - time.last
  return idle >= REST_MS || idle < 0 ? { used: 0, last: now } : time
}

export function play(time: PlayTime, now: number, elapsed: number): PlayTime {
  return { used: settle(time, now).used + elapsed, last: now }
}

export function isUsedUp(time: PlayTime, limitMinutes: number): boolean {
  return limitMinutes > 0 && time.used >= limitMinutes * 60_000
}
