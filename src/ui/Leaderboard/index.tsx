import type { TournamentResult } from '../../engine/tournament'
import { CooperationChart, RankingChart } from '../Charts'
import styles from './styles.module.css'

interface Props {
  result: TournamentResult
}

export function Leaderboard({ result }: Props) {
  const totalRounds = result.roundsPerRepetition.reduce((acc, rounds) => acc + rounds, 0)

  return (
    <section className={styles.panel}>
      <h2>Clasificación</h2>
      <p className={styles.meta}>
        {result.pairings.length} partidas · {result.roundsPerRepetition.length} repetición(es) ·
        rondas por repetición: {result.roundsPerRepetition.join(', ')} ({totalRounds} en total)
      </p>

      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Estrategia</th>
            <th>Media/ronda</th>
            <th>Cooperación</th>
            <th>Puntos</th>
            <th>Rondas</th>
            <th>Partidas</th>
            <th>V</th>
            <th>E</th>
            <th>D</th>
          </tr>
        </thead>
        <tbody>
          {result.standings.map((row, index) => (
            <tr key={row.entrantId}>
              <td>{index + 1}</td>
              <td className={styles.label}>{row.label}</td>
              <td className={styles.strong}>{row.avgPerRound.toFixed(3)}</td>
              <td className={styles.number}>{(row.cooperationRate * 100).toFixed(1)} %</td>
              <td>{row.totalPoints}</td>
              <td>{row.totalRounds}</td>
              <td>{row.matches}</td>
              <td>{row.wins}</td>
              <td>{row.draws}</td>
              <td>{row.losses}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.note}>
        Se ordena por puntos medios por ronda. Las partidas contra uno mismo suman puntos por los
        dos lados pero no cuentan como victoria ni derrota. La cooperación se mide sobre las jugadas
        realizadas, es decir, después del ruido.
      </p>

      <div className={styles.charts}>
        <figure className={styles.figure}>
          <figcaption>
            <h3>Puntos medios por ronda</h3>
            <p>Mismo orden que la tabla. Pasa el ratón o tabula por las barras para ver el detalle.</p>
          </figcaption>
          <RankingChart standings={result.standings} />
        </figure>

        <figure className={styles.figure}>
          <figcaption>
            <h3>Cooperación frente a rendimiento</h3>
            <p>
              Cada punto es un participante: cuánto cooperó y cuánto sacó. El eje vertical se ajusta
              al rango de los datos (no arranca en cero). Sólo se etiquetan los extremos; el resto,
              al pasar por encima.
            </p>
          </figcaption>
          <CooperationChart standings={result.standings} />
        </figure>
      </div>
    </section>
  )
}
