import type { Entrant, PayoffMatrix, StrategyDefinition } from './types'

export type RoundsConfig =
  | { mode: 'fixed'; n: number }
  /** Longitud aleatoria: tras cada ronda la partida continúa con probabilidad `continuationProb`. */
  | { mode: 'geometric'; continuationProb: number; maxRounds: number }

export interface PlayerConfig {
  strategy: string
  params?: Record<string, number>
}

export interface TournamentConfig {
  rounds: RoundsConfig
  payoff: PayoffMatrix
  noise: number
  seed: number
  repetitions: number
  includeSelfPlay: boolean
  /** Si es true, las estrategias reciben el número total de rondas. */
  knownHorizon: boolean
  players: PlayerConfig[]
}

export const DEFAULT_CONFIG: TournamentConfig = {
  rounds: { mode: 'fixed', n: 200 },
  payoff: { T: 5, R: 3, P: 1, S: 0 },
  noise: 0,
  seed: 42,
  repetitions: 1,
  includeSelfPlay: false,
  knownHorizon: false,
  players: [],
}

export class ConfigError extends Error {}

const num = (value: unknown, field: string, fallback: number): number => {
  if (value === undefined) return fallback
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ConfigError(`"${field}" debe ser un número`)
  }
  return value
}

/**
 * Comprueba las desigualdades que hacen que la matriz sea realmente un dilema
 * del prisionero iterado. No aborta: devuelve avisos.
 */
export function validatePayoff(payoff: PayoffMatrix): string[] {
  const warnings: string[] = []
  if (!(payoff.T > payoff.R && payoff.R > payoff.P && payoff.P > payoff.S)) {
    warnings.push('La matriz no cumple T > R > P > S: no es un dilema del prisionero estándar.')
  }
  if (!(2 * payoff.R > payoff.T + payoff.S)) {
    warnings.push('La matriz no cumple 2R > T + S: alternar traiciones rendiría más que cooperar.')
  }
  return warnings
}

/** Normaliza un JSON arbitrario a una configuración completa, con avisos. */
export function parseConfig(raw: unknown): { config: TournamentConfig; warnings: string[] } {
  if (typeof raw !== 'object' || raw === null) {
    throw new ConfigError('La configuración debe ser un objeto JSON')
  }
  const input = raw as Record<string, unknown>
  const warnings: string[] = []

  const payoffInput = (input.payoff ?? {}) as Record<string, unknown>
  const payoff: PayoffMatrix = {
    T: num(payoffInput.T, 'payoff.T', DEFAULT_CONFIG.payoff.T),
    R: num(payoffInput.R, 'payoff.R', DEFAULT_CONFIG.payoff.R),
    P: num(payoffInput.P, 'payoff.P', DEFAULT_CONFIG.payoff.P),
    S: num(payoffInput.S, 'payoff.S', DEFAULT_CONFIG.payoff.S),
  }
  warnings.push(...validatePayoff(payoff))

  let rounds: RoundsConfig = DEFAULT_CONFIG.rounds
  if (input.rounds !== undefined) {
    const r = input.rounds as Record<string, unknown>
    if (r.mode === 'geometric') {
      const continuationProb = num(r.continuationProb, 'rounds.continuationProb', 0.99)
      if (continuationProb <= 0 || continuationProb >= 1) {
        throw new ConfigError('"rounds.continuationProb" debe estar entre 0 y 1 (excluidos)')
      }
      rounds = {
        mode: 'geometric',
        continuationProb,
        maxRounds: num(r.maxRounds, 'rounds.maxRounds', 1000),
      }
    } else {
      const n = num(r.n, 'rounds.n', 200)
      if (n < 1) throw new ConfigError('"rounds.n" debe ser al menos 1')
      rounds = { mode: 'fixed', n: Math.floor(n) }
    }
  }

  const noise = num(input.noise, 'noise', DEFAULT_CONFIG.noise)
  if (noise < 0 || noise > 1) throw new ConfigError('"noise" debe estar entre 0 y 1')

  const repetitions = Math.floor(num(input.repetitions, 'repetitions', DEFAULT_CONFIG.repetitions))
  if (repetitions < 1) throw new ConfigError('"repetitions" debe ser al menos 1')

  const players = Array.isArray(input.players) ? (input.players as PlayerConfig[]) : []
  if (players.length < 2) {
    throw new ConfigError('Hacen falta al menos 2 participantes en "players"')
  }

  return {
    config: {
      rounds,
      payoff,
      noise,
      seed: Math.floor(num(input.seed, 'seed', DEFAULT_CONFIG.seed)),
      repetitions,
      includeSelfPlay: input.includeSelfPlay === true,
      knownHorizon: input.knownHorizon === true,
      players,
    },
    warnings,
  }
}

/** Etiqueta legible de un participante: "TitForTat(forgiveness=0.1)". */
export function entrantLabel(
  definition: StrategyDefinition,
  params: Record<string, number>,
): string {
  const parts = definition.params
    .map((spec) => `${spec.key}=${params[spec.key]}`)
    .join(', ')
  return parts ? `${definition.name}(${parts})` : definition.name
}

/**
 * Convierte la lista de `players` en participantes con id único, resolviendo
 * parámetros contra sus valores por defecto.
 */
export function buildEntrants(
  players: PlayerConfig[],
  registry: Record<string, StrategyDefinition>,
): Entrant[] {
  return players.map((player, index) => {
    const definition = registry[player.strategy]
    if (!definition) {
      throw new ConfigError(`Estrategia desconocida: "${player.strategy}"`)
    }
    const params: Record<string, number> = {}
    for (const spec of definition.params) {
      const value = player.params?.[spec.key]
      params[spec.key] = typeof value === 'number' ? value : spec.default
    }
    return {
      id: `${index}:${player.strategy}`,
      label: entrantLabel(definition, params),
      strategyId: definition.id,
      params,
      create: () => definition.create(params),
    }
  })
}
