import { expect, test } from 'vitest'
import { animalIds } from '../../art/animals'
import { band, pitches, songs } from './band'

test('八只动物都上台，乐器不重复', () => {
  expect(band.map((p) => p.animal).sort()).toEqual([...animalIds].sort())
  expect(new Set(band.map((p) => p.instrument)).size).toBe(band.length)
})

test('每首歌的每个音都正好有一只动物负责', () => {
  for (const note of new Set(songs.flatMap((s) => s.notes))) {
    expect(band.filter((p) => p.note === note)).toHaveLength(1)
    expect(pitches[note]).toBeGreaterThan(0)
  }
})
