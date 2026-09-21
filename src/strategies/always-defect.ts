import type { StrategyDefinition } from '../engine/types'

export const alwaysDefect: StrategyDefinition = {
  id: 'always-defect',
  name: 'AlwaysDefect',
  description: 'Traiciona siempre, pase lo que pase.',
  params: [],
  create: () => ({ play: () => 'D' }),
}
