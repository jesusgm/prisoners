import { useMemo, useState } from 'react'
import type { PairingResult, TournamentResult } from '../../engine/tournament'
import type { Move } from '../../engine/types'
import styles from './styles.module.css'

interface Props {
  result: TournamentResult
  selected: PairingResult | null
  onSelect: (pairing: PairingResult | null) => void
}

interface Cell {
  pairing: PairingResult
  /** Puntos del participante de la fila en ese duelo. */
  own: number
  opponent: number
}

const moveClass = (move: Move) => (move === 'C' ? styles.cooperate : styles.defect)

export function MatchDetail({ result, selected, onSelect }: Props) {
  const [repetition, setRepetition] = useState(0)

  const cells = useMemo(() => {
    const map = new Map<string, Cell>()
    for (const pairing of result.pairings) {
      if (pairing.repetition !== repetition) continue
      map.set(`${pairing.aId}|${pairing.bId}`, {
        pairing,
        own: pairing.scoreA,
        opponent: pairing.scoreB,
      })
      if (pairing.aId !== pairing.bId) {
        map.set(`${pairing.bId}|${pairing.aId}`, {
          pairing,
          own: pairing.scoreB,
          opponent: pairing.scoreA,
        })
      }
    }
    return map
  }, [result, repetition])

  return (
    <section className={styles.panel}>
      <div className={styles.head}>
        <h2>Enfrentamientos</h2>
        {result.roundsPerRepetition.length > 1 && (
          <label className={styles.repetition}>
            Repetición
            <select
              value={repetition}
              onChange={(event) => {
                setRepetition(Number(event.target.value))
                onSelect(null)
              }}
            >
              {result.roundsPerRepetition.map((rounds, index) => (
                <option key={index} value={index}>
                  #{index + 1} ({rounds} rondas)
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className={styles.matrixWrapper}>
        <table className={styles.matrix}>
          <thead>
            <tr>
              <th />
              {result.entrants.map((entrant) => (
                <th key={entrant.id} className={styles.vertical}>
                  {entrant.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.entrants.map((row) => (
              <tr key={row.id}>
                <th className={styles.rowLabel}>{row.label}</th>
                {result.entrants.map((column) => {
                  const cell = cells.get(`${row.id}|${column.id}`)
                  if (!cell) return <td key={column.id} className={styles.empty}>—</td>
                  const isSelected = selected === cell.pairing
                  return (
                    <td key={column.id}>
                      <button
                        type="button"
                        className={isSelected ? `${styles.cell} ${styles.selected}` : styles.cell}
                        onClick={() => onSelect(isSelected ? null : cell.pairing)}
                        title={`${row.label} ${cell.own} — ${cell.opponent} ${column.label}`}
                      >
                        {cell.own}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.note}>
        Cada celda son los puntos de la fila contra la columna. Pulsa una celda para ver la partida
        ronda a ronda.
      </p>

      {selected && (
        <div className={styles.detail}>
          <h3>
            {selected.aLabel} <span className={styles.score}>{selected.scoreA}</span> —{' '}
            <span className={styles.score}>{selected.scoreB}</span> {selected.bLabel}
          </h3>
          <div className={styles.rounds}>
            <table>
              <thead>
                <tr>
                  <th>Ronda</th>
                  <th>{selected.aLabel}</th>
                  <th>{selected.bLabel}</th>
                  <th>Puntos</th>
                </tr>
              </thead>
              <tbody>
                {selected.match.rounds.map((round) => (
                  <tr key={round.round}>
                    <td>{round.round + 1}</td>
                    <td className={moveClass(round.playedA)}>
                      {round.playedA}
                      {round.noiseA && (
                        <span className={styles.noise} title={`Ruido: quería jugar ${round.intendedA}`}>
                          ⚡
                        </span>
                      )}
                    </td>
                    <td className={moveClass(round.playedB)}>
                      {round.playedB}
                      {round.noiseB && (
                        <span className={styles.noise} title={`Ruido: quería jugar ${round.intendedB}`}>
                          ⚡
                        </span>
                      )}
                    </td>
                    <td>
                      {round.scoreA} — {round.scoreB}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.note}>⚡ marca las rondas en las que el ruido alteró la jugada.</p>
        </div>
      )}
    </section>
  )
}
