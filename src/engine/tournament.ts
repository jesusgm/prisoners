import type { RoundsConfig, TournamentConfig } from './config'
import { validatePayoff } from './config'
import { playMatch, type MatchResult } from './match'
import { createRng } from './rng'
import type { Entrant } from './types'

export interface PairingResult {
  repetition: number
  rounds: number
  aId: string
  bId: string
  aLabel: string
  bLabel: string
  scoreA: number
  scoreB: number
  selfPlay: boolean
  match: MatchResult
}

export interface StandingRow {
  entrantId: string
  label: string
  totalPoints: number
  totalRounds: number
  avgPerRound: number
  /** Rondas en las que jugó C (jugada realizada, después del ruido). */
  cooperations: number
  /** Proporción de rondas cooperando, entre 0 y 1. */
  cooperationRate: number
  wins: number
  draws: number
  losses: number
  matches: number
}

export interface TournamentResult {
  entrants: Entrant[]
  pairings: PairingResult[]
  standings: StandingRow[]
  warnings: string[]
  /** Longitud de partida usada en cada repetición. */
  roundsPerRepetition: number[]
}

/** Sortea la longitud de una repetición (fija, o geométrica compartida por todos los duelos). */
function drawRounds(rounds: RoundsConfig, rng: () => number): number {
  if (rounds.mode === 'fixed') return rounds.n
  let n = 1
  while (n < rounds.maxRounds && rng() < rounds.continuationProb) n++
  return n
}

/**
 * Ejecuta un torneo round-robin.
 *
 * La longitud de partida se sortea una vez por repetición y se aplica a todos
 * los emparejamientos de esa repetición, para que los totales sean comparables
 * entre duelos. Aun así, la clasificación ordena por puntos medios por ronda.
 */
export function runTournament(config: TournamentConfig, entrants: Entrant[]): TournamentResult {
  const rng = createRng(config.seed)
  const warnings = validatePayoff(config.payoff)
  const pairings: PairingResult[] = []
  const roundsPerRepetition: number[] = []

  for (let repetition = 0; repetition < config.repetitions; repetition++) {
    const rounds = drawRounds(config.rounds, rng)
    roundsPerRepetition.push(rounds)

    for (let i = 0; i < entrants.length; i++) {
      for (let j = config.includeSelfPlay ? i : i + 1; j < entrants.length; j++) {
        const a = entrants[i]
        const b = entrants[j]
        // Instancias nuevas en cada partida: el estado interno (rencor,
        // contadores) nunca se filtra entre emparejamientos.
        const match = playMatch(a.create(), b.create(), {
          rounds,
          payoff: config.payoff,
          noise: config.noise,
          rng,
          knownHorizon: config.knownHorizon,
        })
        pairings.push({
          repetition,
          rounds,
          aId: a.id,
          bId: b.id,
          aLabel: a.label,
          bLabel: b.label,
          scoreA: match.scoreA,
          scoreB: match.scoreB,
          selfPlay: i === j,
          match,
        })
      }
    }
  }

  return {
    entrants,
    pairings,
    standings: buildStandings(entrants, pairings),
    warnings,
    roundsPerRepetition,
  }
}

/**
 * Clasificación agregada. Las partidas contra uno mismo suman puntos y rondas
 * por los dos lados, pero no cuentan como victoria ni derrota.
 */
export function buildStandings(entrants: Entrant[], pairings: PairingResult[]): StandingRow[] {
  const rows = new Map<string, StandingRow>()
  for (const entrant of entrants) {
    rows.set(entrant.id, {
      entrantId: entrant.id,
      label: entrant.label,
      totalPoints: 0,
      totalRounds: 0,
      avgPerRound: 0,
      cooperations: 0,
      cooperationRate: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      matches: 0,
    })
  }

  for (const pairing of pairings) {
    const rowA = rows.get(pairing.aId)
    const rowB = rows.get(pairing.bId)
    if (!rowA || !rowB) continue

    let cooperationsA = 0
    let cooperationsB = 0
    for (const round of pairing.match.rounds) {
      if (round.playedA === 'C') cooperationsA += 1
      if (round.playedB === 'C') cooperationsB += 1
    }

    if (pairing.selfPlay) {
      rowA.totalPoints += pairing.scoreA + pairing.scoreB
      rowA.totalRounds += pairing.rounds * 2
      rowA.cooperations += cooperationsA + cooperationsB
      rowA.matches += 1
      continue
    }

    rowA.cooperations += cooperationsA
    rowB.cooperations += cooperationsB

    rowA.totalPoints += pairing.scoreA
    rowB.totalPoints += pairing.scoreB
    rowA.totalRounds += pairing.rounds
    rowB.totalRounds += pairing.rounds
    rowA.matches += 1
    rowB.matches += 1

    if (pairing.scoreA > pairing.scoreB) {
      rowA.wins += 1
      rowB.losses += 1
    } else if (pairing.scoreA < pairing.scoreB) {
      rowA.losses += 1
      rowB.wins += 1
    } else {
      rowA.draws += 1
      rowB.draws += 1
    }
  }

  return [...rows.values()]
    .map((row) => ({
      ...row,
      avgPerRound: row.totalRounds === 0 ? 0 : row.totalPoints / row.totalRounds,
      cooperationRate: row.totalRounds === 0 ? 0 : row.cooperations / row.totalRounds,
    }))
    .sort((a, b) => b.avgPerRound - a.avgPerRound || b.totalPoints - a.totalPoints)
}
