import type { StrategyDefinition } from '../engine/types'

export const grudger: StrategyDefinition = {
  id: 'grudger',
  name: 'Grudger',
  description: 'Coopera hasta la primera traición del rival; a partir de ahí traiciona siempre.',
  params: [],
  create: () => {
    let betrayed = false
    return {
      play: (ctx) => {
        if (ctx.opponentHistory[ctx.opponentHistory.length - 1] === 'D') betrayed = true
        return betrayed ? 'D' : 'C'
      },
    }
  },
}
