import type { StrategyDefinition } from '../engine/types'
import { alwaysCooperate } from './always-cooperate'
import { alwaysDefect } from './always-defect'
import { grudger } from './grudger'
import { pavlov } from './pavlov'
import { prober } from './prober'
import { random } from './random'
import {
  generousTitForTat,
  suspiciousTitForTat,
  titForTat,
  titForTwoTats,
} from './tit-for-tat'

/** Registro de estrategias disponibles, indexado por id. */
export const STRATEGIES: Record<string, StrategyDefinition> = Object.fromEntries(
  [
    alwaysCooperate,
    alwaysDefect,
    titForTat,
    generousTitForTat,
    suspiciousTitForTat,
    titForTwoTats,
    grudger,
    pavlov,
    prober,
    random,
  ].map((definition) => [definition.id, definition]),
)

export const STRATEGY_LIST: StrategyDefinition[] = Object.values(STRATEGIES)
