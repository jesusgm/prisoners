import { describe, expect, it } from 'vitest'
import { playMatch } from './match'
import { createRng } from './rng'
import type { PayoffMatrix, PlayerBrain, RoundContext } from './types'
import { STRATEGIES } from '../strategies'

const payoff: PayoffMatrix = { T: 5, R: 3, P: 1, S: 0 }

const baseOpts = {
  payoff,
  noise: 0,
  knownHorizon: false,
  rng: createRng(1),
}

describe('playMatch', () => {
  it('TitForTat contra AlwaysDefect da la puntuación exacta conocida', () => {
    const tft = STRATEGIES['tit-for-tat'].create({ forgiveness: 0 })
    const ad = STRATEGIES['always-defect'].create({})

    const result = playMatch(tft, ad, { ...baseOpts, rounds: 10 })

    // Ronda 1: C vs D (0 / 5). Rondas 2-10: D vs D (1 / 1).
    expect(result.scoreA).toBe(9)
    expect(result.scoreB).toBe(14)
  })

  it('los puntos por ronda cuadran con los totales y con la matriz de pagos', () => {
    const a = STRATEGIES['pavlov'].create({})
    const b = STRATEGIES['tit-for-two-tats'].create({})

    const result = playMatch(a, b, { ...baseOpts, rounds: 50 })

    const sumA = result.rounds.reduce((acc, round) => acc + round.scoreA, 0)
    const sumB = result.rounds.reduce((acc, round) => acc + round.scoreB, 0)
    expect(sumA).toBe(result.scoreA)
    expect(sumB).toBe(result.scoreB)

    const allowed = [
      [payoff.R, payoff.R],
      [payoff.S, payoff.T],
      [payoff.T, payoff.S],
      [payoff.P, payoff.P],
    ]
    for (const round of result.rounds) {
      expect(allowed).toContainEqual([round.scoreA, round.scoreB])
    }
  })

  it('con ruido 1 toda jugada realizada es la inversa de la intencionada', () => {
    const a = STRATEGIES['always-cooperate'].create({})
    const b = STRATEGIES['always-defect'].create({})

    const result = playMatch(a, b, { ...baseOpts, rounds: 20, noise: 1 })

    for (const round of result.rounds) {
      expect(round.playedA).not.toBe(round.intendedA)
      expect(round.playedB).not.toBe(round.intendedB)
      expect(round.noiseA).toBe(true)
      expect(round.noiseB).toBe(true)
    }
  })

  it('el historial que ven las estrategias contiene jugadas realizadas, no intencionadas', () => {
    const seen: RoundContext[] = []
    const observer: PlayerBrain = {
      play: (ctx) => {
        seen.push({ ...ctx, opponentHistory: [...ctx.opponentHistory], ownHistory: [...ctx.ownHistory] })
        return 'C'
      },
    }
    const cooperator = STRATEGIES['always-cooperate'].create({})

    const result = playMatch(observer, cooperator, { ...baseOpts, rounds: 5, noise: 1 })

    // Con ruido 1 ambos acaban jugando D aunque los dos intentaran cooperar.
    expect(seen[4].ownHistory).toEqual(['D', 'D', 'D', 'D'])
    expect(seen[4].opponentHistory).toEqual(['D', 'D', 'D', 'D'])
    expect(result.scoreA).toBe(payoff.P * 5)
  })

  it('oculta el horizonte salvo que se active knownHorizon', () => {
    const horizons: (number | undefined)[] = []
    const probe: PlayerBrain = {
      play: (ctx) => {
        horizons.push(ctx.totalRounds)
        return 'C'
      },
    }

    playMatch(probe, STRATEGIES['always-cooperate'].create({}), { ...baseOpts, rounds: 3 })
    expect(horizons).toEqual([undefined, undefined, undefined])

    horizons.length = 0
    playMatch(probe, STRATEGIES['always-cooperate'].create({}), {
      ...baseOpts,
      rounds: 3,
      knownHorizon: true,
    })
    expect(horizons).toEqual([3, 3, 3])
  })
})
