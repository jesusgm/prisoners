import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import type { StandingRow } from '../../engine/tournament'
import styles from './styles.module.css'

interface Tip {
  /** Posición en unidades del viewBox. */
  x: number
  y: number
  title: string
  rows: string[]
}

interface Scale {
  top: number
  ticks: number[]
}

/** Escala "bonita": tope redondeado y ticks en pasos legibles. */
function niceScale(max: number, target = 5): Scale {
  if (!(max > 0)) return { top: 1, ticks: [0, 1] }
  const raw = max / target
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step =
    [1, 2, 2.5, 5, 10].map((multiplier) => multiplier * pow).find((candidate) => candidate >= raw) ??
    10 * pow
  const top = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let value = 0; value <= top + step / 1000; value += step) {
    ticks.push(Number(value.toFixed(10)))
  }
  return { top, ticks }
}

/** Rango "bonito" que no arranca en cero: para nubes de puntos con poco recorrido. */
function niceRange(min: number, max: number, target = 4): { lo: number; hi: number; ticks: number[] } {
  if (!(max > min)) {
    const scale = niceScale(max)
    return { lo: 0, hi: scale.top, ticks: scale.ticks }
  }
  const pad = (max - min) * 0.15
  const raw = (max - min + 2 * pad) / target
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step =
    [1, 2, 2.5, 5, 10].map((multiplier) => multiplier * pow).find((candidate) => candidate >= raw) ??
    10 * pow
  const lo = Math.floor((min - pad) / step) * step
  const hi = Math.ceil((max + pad) / step) * step
  const ticks: number[] = []
  for (let value = lo; value <= hi + step / 1000; value += step) {
    ticks.push(Number(value.toFixed(10)))
  }
  return { lo, hi, ticks }
}

/** Barra con el extremo de datos redondeado (4px) y cuadrado en la línea base. */
function barPath(x: number, y: number, width: number, height: number, radius = 4): string {
  const r = Math.max(0, Math.min(radius, width, height / 2))
  if (width <= r) return `M${x},${y} h${width} v${height} h${-width} z`
  return [
    `M${x},${y}`,
    `h${width - r}`,
    `a${r},${r} 0 0 1 ${r},${r}`,
    `v${height - 2 * r}`,
    `a${r},${r} 0 0 1 ${-r},${r}`,
    `h${-(width - r)}`,
    'z',
  ].join(' ')
}

const truncate = (text: string, max: number) =>
  text.length <= max ? text : `${text.slice(0, max - 1)}…`

const percent = (rate: number) => `${(rate * 100).toFixed(1)} %`

/** Ancho real del contenedor, para dibujar el SVG a escala 1:1 (1 unidad = 1 px). */
function useContainerWidth(fallback: number): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(fallback)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    setWidth(node.getBoundingClientRect().width || fallback)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(node)
    return () => observer.disconnect()
  }, [fallback])

  return [ref, width]
}

interface PlotProps {
  containerRef: RefObject<HTMLDivElement | null>
  width: number
  height: number
  tip: Tip | null
  ariaLabel: string
  children: ReactNode
}

/** Envoltorio con el tooltip posicionado en coordenadas del dibujo. */
function Plot({ containerRef, width, height, tip, ariaLabel, children }: PlotProps) {
  return (
    <div className={styles.plot} ref={containerRef}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
      >
        {children}
      </svg>
      {tip && (
        <div
          // Se voltea hacia abajo si no cabe arriba, y se sujeta a los bordes del dibujo.
          className={tip.y < 64 ? `${styles.tooltip} ${styles.below}` : styles.tooltip}
          style={{ left: `${Math.min(Math.max(tip.x, 70), width - 70)}px`, top: `${tip.y}px` }}
        >
          {/* El valor manda; el nombre de la serie va detrás. */}
          <strong>{tip.rows[0]}</strong>
          <span>{tip.title}</span>
          {tip.rows.slice(1).map((row) => (
            <span key={row}>{row}</span>
          ))}
        </div>
      )}
    </div>
  )
}

const RANKING = { rowHeight: 30, bar: 18, top: 10, right: 70, bottom: 30 }

/** Ranking por puntos medios por ronda: una sola serie, un solo color. */
export function RankingChart({ standings }: { standings: StandingRow[] }) {
  const [tip, setTip] = useState<Tip | null>(null)
  const [containerRef, width] = useContainerWidth(680)

  const chartWidth = Math.max(320, width)
  const labelWidth = Math.min(200, Math.max(96, chartWidth * 0.3))
  const labelChars = Math.floor(labelWidth / 6.2)
  const height = RANKING.top + standings.length * RANKING.rowHeight + RANKING.bottom
  const plotWidth = chartWidth - labelWidth - RANKING.right
  const plotBottom = RANKING.top + standings.length * RANKING.rowHeight
  const scale = useMemo(
    () => niceScale(Math.max(...standings.map((row) => row.avgPerRound), 0), plotWidth < 320 ? 3 : 5),
    [standings, plotWidth],
  )
  const toX = (value: number) => labelWidth + (value / scale.top) * plotWidth

  return (
    <Plot
      containerRef={containerRef}
      width={chartWidth}
      height={height}
      tip={tip}
      ariaLabel="Puntos medios por ronda de cada estrategia"
    >
      {scale.ticks.map((tick) => (
        <g key={tick}>
          <line className={styles.grid} x1={toX(tick)} x2={toX(tick)} y1={RANKING.top} y2={plotBottom} />
          <text className={styles.tick} x={toX(tick)} y={plotBottom + 18} textAnchor="middle">
            {tick}
          </text>
        </g>
      ))}

      <line className={styles.axis} x1={labelWidth} x2={labelWidth} y1={RANKING.top} y2={plotBottom} />

      {standings.map((row, index) => {
        const y = RANKING.top + index * RANKING.rowHeight + (RANKING.rowHeight - RANKING.bar) / 2
        const barWidth = Math.max(0, toX(row.avgPerRound) - labelWidth)
        const show = () =>
          setTip({
            x: labelWidth + barWidth,
            y: y - 4,
            title: row.label,
            rows: [
              `${row.avgPerRound.toFixed(3)} puntos/ronda`,
              `${row.totalPoints} puntos en ${row.totalRounds} rondas`,
              `Cooperación: ${percent(row.cooperationRate)}`,
            ],
          })

        return (
          <g
            key={row.entrantId}
            tabIndex={0}
            role="img"
            aria-label={`${row.label}: ${row.avgPerRound.toFixed(3)} puntos por ronda, cooperación ${percent(row.cooperationRate)}`}
            className={styles.mark}
            onMouseEnter={show}
            onFocus={show}
            onMouseLeave={() => setTip(null)}
            onBlur={() => setTip(null)}
          >
            <rect
              className={styles.hit}
              x={0}
              y={RANKING.top + index * RANKING.rowHeight}
              width={chartWidth}
              height={RANKING.rowHeight}
            />
            <text
              className={styles.rowLabel}
              x={labelWidth - 10}
              y={y + RANKING.bar / 2}
              textAnchor="end"
              dominantBaseline="central"
            >
              {truncate(row.label, labelChars)}
            </text>
            <path className={styles.bar} d={barPath(labelWidth, y, barWidth, RANKING.bar)} />
            <text
              className={styles.value}
              x={labelWidth + barWidth + 8}
              y={y + RANKING.bar / 2}
              dominantBaseline="central"
            >
              {row.avgPerRound.toFixed(2)}
            </text>
          </g>
        )
      })}

      <text
        className={styles.axisTitle}
        x={labelWidth + plotWidth / 2}
        y={height - 2}
        textAnchor="middle"
      >
        Puntos por ronda
      </text>
    </Plot>
  )
}

const SCATTER = { height: 320, top: 14, right: 28, bottom: 46, left: 54 }

/** Cooperación frente a rendimiento: un punto por participante. */
export function CooperationChart({ standings }: { standings: StandingRow[] }) {
  const [tip, setTip] = useState<Tip | null>(null)
  const [containerRef, width] = useContainerWidth(680)

  const chartWidth = Math.max(320, width)
  const plotWidth = chartWidth - SCATTER.left - SCATTER.right
  const plotHeight = SCATTER.height - SCATTER.top - SCATTER.bottom
  const plotBottom = SCATTER.top + plotHeight
  const scale = useMemo(() => {
    const values = standings.map((row) => row.avgPerRound)
    return niceRange(Math.min(...values), Math.max(...values))
  }, [standings])
  const toX = (rate: number) => SCATTER.left + rate * plotWidth
  const toY = (value: number) =>
    plotBottom - ((value - scale.lo) / (scale.hi - scale.lo)) * plotHeight

  // Sólo se etiquetan los extremos; el resto se lee en el tooltip y en la tabla.
  const labelled = useMemo(() => {
    const byScore = [...standings].sort((a, b) => b.avgPerRound - a.avgPerRound)
    const byCooperation = [...standings].sort((a, b) => b.cooperationRate - a.cooperationRate)
    return new Set(
      [
        byScore[0],
        byScore[byScore.length - 1],
        byCooperation[0],
        byCooperation[byCooperation.length - 1],
      ]
        .filter(Boolean)
        .map((row) => row.entrantId),
    )
  }, [standings])

  return (
    <Plot
      containerRef={containerRef}
      width={chartWidth}
      height={SCATTER.height}
      tip={tip}
      ariaLabel="Relación entre la tasa de cooperación y los puntos medios por ronda"
    >
      {scale.ticks.map((tick) => (
        <g key={tick}>
          <line
            className={styles.grid}
            x1={SCATTER.left}
            x2={SCATTER.left + plotWidth}
            y1={toY(tick)}
            y2={toY(tick)}
          />
          <text
            className={styles.tick}
            x={SCATTER.left - 8}
            y={toY(tick)}
            textAnchor="end"
            dominantBaseline="central"
          >
            {tick}
          </text>
        </g>
      ))}

      {[0, 0.25, 0.5, 0.75, 1].map((rate) => (
        <text key={rate} className={styles.tick} x={toX(rate)} y={plotBottom + 18} textAnchor="middle">
          {rate * 100}
        </text>
      ))}

      <line
        className={styles.axis}
        x1={SCATTER.left}
        x2={SCATTER.left + plotWidth}
        y1={plotBottom}
        y2={plotBottom}
      />

      {standings.map((row) => {
        const x = toX(row.cooperationRate)
        const y = toY(row.avgPerRound)
        const anchorEnd = x > SCATTER.left + plotWidth * 0.75
        const show = () =>
          setTip({
            x,
            y: y - 10,
            title: row.label,
            rows: [
              `${row.avgPerRound.toFixed(3)} puntos/ronda`,
              `Cooperación: ${percent(row.cooperationRate)}`,
            ],
          })

        return (
          <g
            key={row.entrantId}
            tabIndex={0}
            role="img"
            aria-label={`${row.label}: cooperación ${percent(row.cooperationRate)}, ${row.avgPerRound.toFixed(3)} puntos por ronda`}
            className={styles.mark}
            onMouseEnter={show}
            onFocus={show}
            onMouseLeave={() => setTip(null)}
            onBlur={() => setTip(null)}
          >
            <circle className={styles.hit} cx={x} cy={y} r={16} />
            <circle className={styles.dot} cx={x} cy={y} r={5} />
            {labelled.has(row.entrantId) && (
              <text
                className={styles.pointLabel}
                x={anchorEnd ? x - 11 : x + 11}
                y={y}
                textAnchor={anchorEnd ? 'end' : 'start'}
                dominantBaseline="central"
              >
                {truncate(row.label, 22)}
              </text>
            )}
          </g>
        )
      })}

      <text
        className={styles.axisTitle}
        x={SCATTER.left + plotWidth / 2}
        y={SCATTER.height - 6}
        textAnchor="middle"
      >
        Cooperación (% de rondas jugando C)
      </text>
      <text
        className={styles.axisTitle}
        transform={`translate(14, ${SCATTER.top + plotHeight / 2}) rotate(-90)`}
        textAnchor="middle"
      >
        Puntos por ronda
      </text>
    </Plot>
  )
}
