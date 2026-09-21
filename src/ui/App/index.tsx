import { useMemo, useState } from 'react'
import { buildEntrants, ConfigError, parseConfig, type TournamentConfig } from '../../engine/config'
import { runTournament, type PairingResult, type TournamentResult } from '../../engine/tournament'
import { STRATEGIES } from '../../strategies'
import { ConfigForm } from '../ConfigForm'
import { Leaderboard } from '../Leaderboard'
import { MatchDetail } from '../MatchDetail'
import styles from './styles.module.css'

const INITIAL_CONFIG: TournamentConfig = {
  rounds: { mode: 'fixed', n: 200 },
  payoff: { T: 5, R: 3, P: 1, S: 0 },
  noise: 0,
  seed: 42,
  repetitions: 1,
  includeSelfPlay: false,
  knownHorizon: false,
  players: [
    { strategy: 'always-cooperate' },
    { strategy: 'always-defect' },
    { strategy: 'tit-for-tat', params: { forgiveness: 0 } },
    { strategy: 'tit-for-two-tats' },
    { strategy: 'grudger' },
    { strategy: 'pavlov' },
    { strategy: 'prober' },
    { strategy: 'random', params: { pCooperate: 0.5 } },
  ],
}

export function App() {
  const [config, setConfig] = useState<TournamentConfig>(INITIAL_CONFIG)
  const [result, setResult] = useState<TournamentResult | null>(null)
  const [selected, setSelected] = useState<PairingResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [json, setJson] = useState('')

  const configJson = useMemo(() => JSON.stringify(config, null, 2), [config])

  const handleRun = () => {
    try {
      if (config.players.length < 2) {
        throw new ConfigError('Hacen falta al menos 2 participantes para jugar un torneo')
      }
      const entrants = buildEntrants(config.players, STRATEGIES)
      setResult(runTournament(config, entrants))
      setSelected(null)
      setError(null)
    } catch (cause) {
      setResult(null)
      setError(cause instanceof Error ? cause.message : String(cause))
    }
  }

  const handleImport = () => {
    try {
      const { config: parsed } = parseConfig(JSON.parse(json))
      buildEntrants(parsed.players, STRATEGIES) // valida las estrategias antes de aplicar
      setConfig(parsed)
      setResult(null)
      setSelected(null)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>Torneo de Dilema del Prisionero</h1>
        <p className={styles.subtitle}>
          Round-robin entre estrategias configurables, con ruido y horizonte oculto opcionales.
          Misma semilla, mismo resultado.
        </p>
      </header>

      <ConfigForm config={config} onChange={setConfig} onRun={handleRun} />

      {error && <p className={styles.error}>{error}</p>}

      {result && result.warnings.length > 0 && (
        <ul className={styles.warnings}>
          {result.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}

      {result && (
        <>
          <Leaderboard result={result} />
          <MatchDetail result={result} selected={selected} onSelect={setSelected} />
        </>
      )}

      <details className={styles.json}>
        <summary>Configuración en JSON</summary>
        <div className={styles.jsonBody}>
          <div>
            <h3>Exportar</h3>
            <textarea readOnly rows={12} value={configJson} />
          </div>
          <div>
            <h3>Importar</h3>
            <textarea
              rows={12}
              value={json}
              placeholder="Pega aquí un tournament.json"
              onChange={(event) => setJson(event.target.value)}
            />
            <button type="button" onClick={handleImport}>
              Cargar configuración
            </button>
          </div>
        </div>
      </details>
    </div>
  )
}
