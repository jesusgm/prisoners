/** Jugada: cooperar o traicionar. */
export type Move = 'C' | 'D'

/**
 * Matriz de pagos clásica del dilema del prisionero.
 * T = tentación (traicionas y el rival coopera), R = recompensa mutua,
 * P = castigo mutuo, S = pringado (cooperas y el rival te traiciona).
 */
export interface PayoffMatrix {
  T: number
  R: number
  P: number
  S: number
}

/**
 * Lo que ve una estrategia al empezar una ronda.
 * Los historiales contienen jugadas REALIZADAS (después del ruido), que es lo
 * único observable. `totalRounds` sólo está presente si el torneo se configura
 * con `knownHorizon: true`.
 */
export interface RoundContext {
  round: number
  ownHistory: readonly Move[]
  opponentHistory: readonly Move[]
  rng: () => number
  totalRounds?: number
}

/** Instancia viva de una estrategia durante una partida. */
export interface PlayerBrain {
  /** Devuelve la jugada INTENCIONADA; el motor le aplica el ruido. */
  play(ctx: RoundContext): Move
}

/** Descripción de un parámetro configurable de una estrategia. */
export interface ParamSpec {
  key: string
  label: string
  min: number
  max: number
  step: number
  default: number
}

/** Entrada del registro de estrategias. */
export interface StrategyDefinition {
  id: string
  name: string
  description: string
  params: ParamSpec[]
  create(params: Record<string, number>): PlayerBrain
}

/**
 * Participante concreto del torneo: una estrategia con unos parámetros dados.
 * Dos participantes pueden compartir estrategia y diferir en parámetros, por eso
 * `id` y `label` son propios del participante, no de la estrategia.
 */
export interface Entrant {
  id: string
  label: string
  strategyId: string
  params: Record<string, number>
  create(): PlayerBrain
}
