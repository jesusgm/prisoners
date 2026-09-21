import type { StrategyDefinition } from '../engine/types'

export const alwaysCooperate: StrategyDefinition = {
  id: 'always-cooperate',
  name: 'AlwaysCooperate',
  description: 'Coopera siempre, pase lo que pase.',
  params: [],
  create: () => ({ play: () => 'C' }),
}
