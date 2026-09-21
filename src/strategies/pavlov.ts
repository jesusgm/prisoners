import type { StrategyDefinition } from '../engine/types'

export const pavlov: StrategyDefinition = {
  id: 'pavlov',
  name: 'Pavlov',
  description:
    'Win-stay / lose-shift: repite su jugada si el rival cooperó y la cambia si le traicionó.',
  params: [],
  create: () => ({
    play: (ctx) => {
      const ownLast = ctx.ownHistory[ctx.ownHistory.length - 1]
      const opponentLast = ctx.opponentHistory[ctx.opponentHistory.length - 1]
      if (ownLast === undefined || opponentLast === undefined) return 'C'
      if (opponentLast === 'C') return ownLast
      return ownLast === 'C' ? 'D' : 'C'
    },
  }),
}
