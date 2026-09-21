import type { Move, StrategyDefinition } from '../engine/types'

const OPENING: Move[] = ['D', 'C', 'C']

export const prober: StrategyDefinition = {
  id: 'prober',
  name: 'Prober',
  description:
    'Sondea con D, C, C: si el rival no castigó la traición inicial, le explota traicionando siempre; si castigó, juega TitForTat.',
  params: [],
  create: () => ({
    play: (ctx) => {
      if (ctx.round < OPENING.length) return OPENING[ctx.round]
      const punished = ctx.opponentHistory[1] === 'D' || ctx.opponentHistory[2] === 'D'
      if (!punished) return 'D'
      const last = ctx.opponentHistory[ctx.opponentHistory.length - 1]
      return last ?? 'C'
    },
  }),
}
