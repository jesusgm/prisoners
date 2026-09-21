import type { PlayerConfig, TournamentConfig } from '../../engine/config'
import { STRATEGIES, STRATEGY_LIST } from '../../strategies'
import styles from './styles.module.css'

interface Props {
  config: TournamentConfig
  onChange: (config: TournamentConfig) => void
  onRun: () => void
}

const PAYOFF_FIELDS: { key: 'T' | 'R' | 'P' | 'S'; label: string }[] = [
  { key: 'T', label: 'T (tentación)' },
  { key: 'R', label: 'R (recompensa)' },
  { key: 'P', label: 'P (castigo)' },
  { key: 'S', label: 'S (pringado)' },
]

export function ConfigForm({ config, onChange, onRun }: Props) {
  const patch = (changes: Partial<TournamentConfig>) => onChange({ ...config, ...changes })

  const patchPlayer = (index: number, player: PlayerConfig) => {
    const players = [...config.players]
    players[index] = player
    patch({ players })
  }

  const addPlayer = (strategyId: string) => {
    if (!strategyId) return
    patch({ players: [...config.players, { strategy: strategyId, params: {} }] })
  }

  return (
    <section className={styles.panel}>
      <h2>Configuración</h2>

      <div className={styles.grid}>
        <label>
          Modo de rondas
          <select
            value={config.rounds.mode}
            onChange={(event) =>
              patch({
                rounds:
                  event.target.value === 'geometric'
                    ? { mode: 'geometric', continuationProb: 0.99, maxRounds: 1000 }
                    : { mode: 'fixed', n: 200 },
              })
            }
          >
            <option value="fixed">Fijo</option>
            <option value="geometric">Aleatorio (geométrico)</option>
          </select>
        </label>

        {config.rounds.mode === 'fixed' ? (
          <label>
            Rondas por partida
            <input
              type="number"
              min={1}
              value={config.rounds.n}
              onChange={(event) =>
                patch({ rounds: { mode: 'fixed', n: Math.max(1, Number(event.target.value)) } })
              }
            />
          </label>
        ) : (
          <>
            <label>
              Prob. de continuar
              <input
                type="number"
                min={0.01}
                max={0.999}
                step={0.01}
                value={config.rounds.continuationProb}
                onChange={(event) =>
                  patch({
                    rounds: {
                      mode: 'geometric',
                      continuationProb: Number(event.target.value),
                      maxRounds: config.rounds.mode === 'geometric' ? config.rounds.maxRounds : 1000,
                    },
                  })
                }
              />
            </label>
            <label>
              Máximo de rondas
              <input
                type="number"
                min={1}
                value={config.rounds.maxRounds}
                onChange={(event) =>
                  patch({
                    rounds: {
                      mode: 'geometric',
                      continuationProb:
                        config.rounds.mode === 'geometric' ? config.rounds.continuationProb : 0.99,
                      maxRounds: Math.max(1, Number(event.target.value)),
                    },
                  })
                }
              />
            </label>
          </>
        )}

        <label>
          Ruido (prob. de error)
          <input
            type="number"
            min={0}
            max={1}
            step={0.01}
            value={config.noise}
            onChange={(event) => patch({ noise: Number(event.target.value) })}
          />
        </label>

        <label>
          Semilla
          <input
            type="number"
            value={config.seed}
            onChange={(event) => patch({ seed: Math.floor(Number(event.target.value)) })}
          />
        </label>

        <label>
          Repeticiones
          <input
            type="number"
            min={1}
            value={config.repetitions}
            onChange={(event) => patch({ repetitions: Math.max(1, Number(event.target.value)) })}
          />
        </label>

        {PAYOFF_FIELDS.map((field) => (
          <label key={field.key}>
            {field.label}
            <input
              type="number"
              value={config.payoff[field.key]}
              onChange={(event) =>
                patch({ payoff: { ...config.payoff, [field.key]: Number(event.target.value) } })
              }
            />
          </label>
        ))}
      </div>

      <div className={styles.toggles}>
        <label>
          <input
            type="checkbox"
            checked={config.includeSelfPlay}
            onChange={(event) => patch({ includeSelfPlay: event.target.checked })}
          />
          Jugar también contra sí mismas
        </label>
        <label>
          <input
            type="checkbox"
            checked={config.knownHorizon}
            onChange={(event) => patch({ knownHorizon: event.target.checked })}
          />
          Las estrategias conocen el número de rondas
        </label>
      </div>

      <h3>Participantes</h3>
      <ul className={styles.players}>
        {config.players.map((player, index) => {
          const definition = STRATEGIES[player.strategy]
          return (
            <li key={`${player.strategy}-${index}`} className={styles.player}>
              <select
                value={player.strategy}
                onChange={(event) => patchPlayer(index, { strategy: event.target.value, params: {} })}
              >
                {STRATEGY_LIST.map((strategy) => (
                  <option key={strategy.id} value={strategy.id}>
                    {strategy.name}
                  </option>
                ))}
              </select>

              {definition?.params.map((spec) => (
                <label key={spec.key} className={styles.param}>
                  {spec.label}
                  <input
                    type="number"
                    min={spec.min}
                    max={spec.max}
                    step={spec.step}
                    value={player.params?.[spec.key] ?? spec.default}
                    onChange={(event) =>
                      patchPlayer(index, {
                        ...player,
                        params: { ...player.params, [spec.key]: Number(event.target.value) },
                      })
                    }
                  />
                </label>
              ))}

              <span className={styles.description}>{definition?.description}</span>

              <button
                type="button"
                className={styles.remove}
                onClick={() =>
                  patch({ players: config.players.filter((_, other) => other !== index) })
                }
              >
                Quitar
              </button>
            </li>
          )
        })}
      </ul>

      <div className={styles.actions}>
        <select
          value=""
          onChange={(event) => {
            addPlayer(event.target.value)
            event.target.value = ''
          }}
        >
          <option value="">Añadir estrategia…</option>
          {STRATEGY_LIST.map((strategy) => (
            <option key={strategy.id} value={strategy.id}>
              {strategy.name}
            </option>
          ))}
        </select>

        <button type="button" className={styles.run} onClick={onRun}>
          Ejecutar torneo
        </button>
      </div>
    </section>
  )
}
