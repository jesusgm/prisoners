import { it, expect } from 'vitest'
import { playMatch } from '../engine/match'
import { createRng } from '../engine/rng'
import { STRATEGIES } from './index'

it('prober aguanta partidas cortísimas', () => {
  for (const rounds of [1, 2, 3, 4, 5]) {
    for (const rival of ['always-cooperate', 'always-defect', 'grudger', 'pavlov']) {
      const result = playMatch(
        STRATEGIES['prober'].create({}),
        STRATEGIES[rival].create({}),
        { rounds, payoff: { T: 5, R: 3, P: 1, S: 0 }, noise: 0, rng: createRng(3), knownHorizon: false },
      )
      expect(result.rounds).toHaveLength(rounds)
      expect(result.rounds.every((r) => r.playedA === 'C' || r.playedA === 'D')).toBe(true)
    }
  }
})

it('prober explota al que no castiga y copia al que sí', () => {
  const opts = { rounds: 8, payoff: { T: 5, R: 3, P: 1, S: 0 }, noise: 0, rng: createRng(3), knownHorizon: false }
  const vsCoop = playMatch(STRATEGIES['prober'].create({}), STRATEGIES['always-cooperate'].create({}), opts)
  expect(vsCoop.rounds.slice(3).every((r) => r.playedA === 'D')).toBe(true)

  const vsTft = playMatch(STRATEGIES['prober'].create({}), STRATEGIES['tit-for-tat'].create({ forgiveness: 0 }), opts)
  expect(vsTft.rounds.slice(3).map((r) => r.playedA)).toEqual(['C', 'C', 'C', 'C', 'C'])
})
