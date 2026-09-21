import { describe, expect, it } from 'vitest'
import { buildEntrants, parseConfig, type TournamentConfig } from './config'
import { runTournament } from './tournament'
import { STRATEGIES } from '../strategies'

const baseConfig: TournamentConfig = {
  rounds: { mode: 'fixed', n: 20 },
  payoff: { T: 5, R: 3, P: 1, S: 0 },
  noise: 0,
  seed: 7,
  repetitions: 1,
  includeSelfPlay: false,
  knownHorizon: false,
  players: [],
}

const run = (config: TournamentConfig) =>
  runTournament(config, buildEntrants(config.players, STRATEGIES))

describe('runTournament', () => {
  it('con la misma semilla produce exactamente el mismo torneo', () => {
    const config: TournamentConfig = {
      ...baseConfig,
      noise: 0.1,
      players: [
        { strategy: 'tit-for-tat' },
        { strategy: 'random', params: { pCooperate: 0.5 } },
        { strategy: 'grudger' },
      ],
    }

    expect(run(config).standings).toEqual(run(config).standings)
    expect(run({ ...config, seed: 8 }).standings).not.toEqual(run(config).standings)
  })

  it('no arrastra estado entre emparejamientos: Grudger llega limpio a cada duelo', () => {
    const config: TournamentConfig = {
      ...baseConfig,
      players: [{ strategy: 'grudger' }, { strategy: 'always-defect' }, { strategy: 'always-cooperate' }],
    }

    const result = run(config)
    const vsCooperator = result.pairings.find(
      (pairing) => pairing.aId.endsWith('grudger') && pairing.bId.endsWith('always-cooperate'),
    )

    // Grudger ya se ha enfrentado a AlwaysDefect antes; si guardara rencor,
    // aquí traicionaría y no sacaría R en todas las rondas.
    expect(vsCooperator?.scoreA).toBe(config.payoff.R * 20)
    expect(vsCooperator?.match.rounds.every((round) => round.playedA === 'C')).toBe(true)
  })

  it('genera un duelo por pareja y repetición, y añade los propios con includeSelfPlay', () => {
    const players = [{ strategy: 'tit-for-tat' }, { strategy: 'always-defect' }, { strategy: 'pavlov' }]

    expect(run({ ...baseConfig, players }).pairings).toHaveLength(3)
    expect(run({ ...baseConfig, players, repetitions: 4 }).pairings).toHaveLength(12)
    expect(run({ ...baseConfig, players, includeSelfPlay: true }).pairings).toHaveLength(6)
  })

  it('usa la misma longitud de partida para todos los duelos de una repetición', () => {
    const result = run({
      ...baseConfig,
      rounds: { mode: 'geometric', continuationProb: 0.9, maxRounds: 1000 },
      repetitions: 3,
      players: [{ strategy: 'tit-for-tat' }, { strategy: 'always-defect' }, { strategy: 'grudger' }],
    })

    for (let repetition = 0; repetition < 3; repetition++) {
      const lengths = new Set(
        result.pairings.filter((p) => p.repetition === repetition).map((p) => p.rounds),
      )
      expect(lengths).toEqual(new Set([result.roundsPerRepetition[repetition]]))
    }
  })

  it('la clasificación agrega puntos, rondas y resultados de cada participante', () => {
    const result = run({
      ...baseConfig,
      players: [{ strategy: 'always-cooperate' }, { strategy: 'always-defect' }],
    })

    const [first, second] = result.standings
    expect(first.label).toBe('AlwaysDefect')
    expect(first.totalPoints).toBe(5 * 20)
    expect(first.avgPerRound).toBe(5)
    expect(first.wins).toBe(1)
    expect(second.label).toBe('AlwaysCooperate')
    expect(second.totalPoints).toBe(0)
    expect(second.losses).toBe(1)
  })
})

describe('tasa de cooperación', () => {
  it('cuenta las jugadas realizadas, no las intencionadas', () => {
    const players = [{ strategy: 'always-cooperate' }, { strategy: 'always-defect' }]

    const limpio = run({ ...baseConfig, players })
    const porLabel = new Map(limpio.standings.map((row) => [row.label, row]))
    expect(porLabel.get('AlwaysCooperate')?.cooperationRate).toBe(1)
    expect(porLabel.get('AlwaysDefect')?.cooperationRate).toBe(0)

    // Con ruido 1 toda jugada sale invertida: los papeles se intercambian.
    const ruidoso = run({ ...baseConfig, players, noise: 1 })
    const ruidosoPorLabel = new Map(ruidoso.standings.map((row) => [row.label, row]))
    expect(ruidosoPorLabel.get('AlwaysCooperate')?.cooperationRate).toBe(0)
    expect(ruidosoPorLabel.get('AlwaysDefect')?.cooperationRate).toBe(1)
  })
})

describe('parseConfig', () => {
  it('rellena los valores por defecto y exige al menos dos participantes', () => {
    const { config } = parseConfig({ players: [{ strategy: 'tit-for-tat' }, { strategy: 'grudger' }] })
    expect(config.rounds).toEqual({ mode: 'fixed', n: 200 })
    expect(config.payoff).toEqual({ T: 5, R: 3, P: 1, S: 0 })
    expect(() => parseConfig({ players: [{ strategy: 'tit-for-tat' }] })).toThrow()
  })

  it('avisa si la matriz de pagos no es un dilema del prisionero', () => {
    const { warnings } = parseConfig({
      payoff: { T: 2, R: 3, P: 1, S: 0 },
      players: [{ strategy: 'tit-for-tat' }, { strategy: 'grudger' }],
    })
    expect(warnings.length).toBeGreaterThan(0)
  })

  it('resuelve los parámetros por defecto y distingue participantes de la misma estrategia', () => {
    const entrants = buildEntrants(
      [
        { strategy: 'tit-for-tat', params: { forgiveness: 0.1 } },
        { strategy: 'tit-for-tat', params: { forgiveness: 0.3 } },
        { strategy: 'grudger' },
      ],
      STRATEGIES,
    )

    expect(entrants.map((entrant) => entrant.label)).toEqual([
      'TitForTat(forgiveness=0.1)',
      'TitForTat(forgiveness=0.3)',
      'Grudger',
    ])
    expect(new Set(entrants.map((entrant) => entrant.id)).size).toBe(3)
  })
})
