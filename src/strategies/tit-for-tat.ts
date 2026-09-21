import type { PlayerBrain, StrategyDefinition } from '../engine/types'

/** Empieza cooperando y después copia la última jugada observada del rival. */
export function createTitForTat(forgiveness: number): PlayerBrain {
  return {
    play: (ctx) => {
      const last = ctx.opponentHistory[ctx.opponentHistory.length - 1]
      if (last === undefined) return 'C'
      if (last === 'D' && ctx.rng() < forgiveness) return 'C'
      return last
    },
  }
}

export const titForTat: StrategyDefinition = {
  id: 'tit-for-tat',
  name: 'TitForTat',
  description:
    'Empieza cooperando y devuelve la última jugada del rival. Con "forgiveness" > 0 perdona una traición con esa probabilidad.',
  params: [
    { key: 'forgiveness', label: 'Probabilidad de perdonar', min: 0, max: 1, step: 0.05, default: 0 },
  ],
  create: (params) => createTitForTat(params.forgiveness),
}

export const generousTitForTat: StrategyDefinition = {
  id: 'generous-tit-for-tat',
  name: 'GenerousTitForTat',
  description: 'TitForTat que perdona traiciones con una probabilidad fija. Útil frente al ruido.',
  params: [
    { key: 'generosity', label: 'Generosidad', min: 0, max: 1, step: 0.05, default: 0.1 },
  ],
  create: (params) => createTitForTat(params.generosity),
}

export const suspiciousTitForTat: StrategyDefinition = {
  id: 'suspicious-tit-for-tat',
  name: 'SuspiciousTitForTat',
  description: 'Como TitForTat pero empieza traicionando.',
  params: [],
  create: () => ({
    play: (ctx) => {
      const last = ctx.opponentHistory[ctx.opponentHistory.length - 1]
      return last === undefined ? 'D' : last
    },
  }),
}

export const titForTwoTats: StrategyDefinition = {
  id: 'tit-for-two-tats',
  name: 'TitForTwoTats',
  description: 'Sólo traiciona si el rival ha traicionado en las dos últimas rondas.',
  params: [],
  create: () => ({
    play: (ctx) => {
      const history = ctx.opponentHistory
      if (history.length < 2) return 'C'
      return history[history.length - 1] === 'D' && history[history.length - 2] === 'D' ? 'D' : 'C'
    },
  }),
}
