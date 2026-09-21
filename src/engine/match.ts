import type { Move, PayoffMatrix, PlayerBrain } from './types'

export interface RoundRecord {
  round: number
  intendedA: Move
  intendedB: Move
  playedA: Move
  playedB: Move
  /** true si el ruido alteró la jugada de ese lado. */
  noiseA: boolean
  noiseB: boolean
  scoreA: number
  scoreB: number
}

export interface MatchResult {
  rounds: RoundRecord[]
  scoreA: number
  scoreB: number
}

export interface MatchOptions {
  rounds: number
  payoff: PayoffMatrix
  /** Probabilidad de que una jugada intencionada salga invertida. */
  noise: number
  rng: () => number
  /** Si es true, las estrategias conocen el número total de rondas. */
  knownHorizon: boolean
}

/** Puntos que recibe cada lado según sus jugadas realizadas. */
export function score(a: Move, b: Move, payoff: PayoffMatrix): [number, number] {
  if (a === 'C' && b === 'C') return [payoff.R, payoff.R]
  if (a === 'C' && b === 'D') return [payoff.S, payoff.T]
  if (a === 'D' && b === 'C') return [payoff.T, payoff.S]
  return [payoff.P, payoff.P]
}

const flip = (move: Move): Move => (move === 'C' ? 'D' : 'C')

/**
 * Juega una partida completa entre dos instancias de estrategia.
 *
 * El ruido se aplica en un único punto: la estrategia declara su jugada
 * intencionada y el motor la invierte con probabilidad `noise`. La jugada
 * realizada es la que puntúa y la que ambos lados ven en el historial.
 */
export function playMatch(
  brainA: PlayerBrain,
  brainB: PlayerBrain,
  opts: MatchOptions,
): MatchResult {
  const historyA: Move[] = []
  const historyB: Move[] = []
  const rounds: RoundRecord[] = []
  let scoreA = 0
  let scoreB = 0

  for (let round = 0; round < opts.rounds; round++) {
    const base = {
      round,
      rng: opts.rng,
      ...(opts.knownHorizon ? { totalRounds: opts.rounds } : {}),
    }
    const intendedA = brainA.play({ ...base, ownHistory: historyA, opponentHistory: historyB })
    const intendedB = brainB.play({ ...base, ownHistory: historyB, opponentHistory: historyA })

    const noiseA = opts.noise > 0 && opts.rng() < opts.noise
    const noiseB = opts.noise > 0 && opts.rng() < opts.noise
    const playedA = noiseA ? flip(intendedA) : intendedA
    const playedB = noiseB ? flip(intendedB) : intendedB

    const [pointsA, pointsB] = score(playedA, playedB, opts.payoff)
    scoreA += pointsA
    scoreB += pointsB
    historyA.push(playedA)
    historyB.push(playedB)

    rounds.push({
      round,
      intendedA,
      intendedB,
      playedA,
      playedB,
      noiseA,
      noiseB,
      scoreA: pointsA,
      scoreB: pointsB,
    })
  }

  return { rounds, scoreA, scoreB }
}
