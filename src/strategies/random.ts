import type { StrategyDefinition } from '../engine/types'

export const random: StrategyDefinition = {
  id: 'random',
  name: 'Random',
  description: 'Coopera con probabilidad pCooperate, sin mirar el historial.',
  params: [
    { key: 'pCooperate', label: 'Probabilidad de cooperar', min: 0, max: 1, step: 0.05, default: 0.5 },
  ],
  create: (params) => ({
    play: (ctx) => (ctx.rng() < params.pCooperate ? 'C' : 'D'),
  }),
}
