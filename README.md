# Torneo de Dilema del Prisionero

Motor en TypeScript + interfaz web para enfrentar estrategias del dilema del
prisionero iterado en un torneo round-robin: todas contra todas, por turnos,
durante un número de rondas configurable y acumulando puntos según una matriz de
pagos.

**Stack:** TypeScript 5 · React 18 · Vite 7 · Vitest 3. Sin dependencias de
runtime más allá de React (las gráficas son SVG escrito a mano).

## Uso

| Comando | Qué hace |
| --- | --- |
| `npm install` | Instala dependencias. |
| `npm run dev` | Interfaz web en `http://localhost:5173/prisioners/`. |
| `npm run test` | Tests del motor y de las estrategias (Vitest). |
| `npm run types` | Comprobación de tipos (`tsc --noEmit`). |
| `npm run build` | Comprueba tipos y genera la build en `docs/`. |
| `npm run preview` | Sirve la build generada. |

Ojo con la URL: el `base` de Vite es `/prisioners/`, así que el servidor de
desarrollo **no** responde en la raíz. `npm run build` escribe en `docs/`, que
está en `.gitignore`; si quieres publicarlo en GitHub Pages, quita esa línea y
commitea la carpeta.

En la interfaz se configura el torneo, se pulsa **Ejecutar torneo** y se obtiene:

- **Clasificación**: puntos medios por ronda, puntos totales, rondas, partidas,
  victorias/empates/derrotas y tasa de cooperación.
- **Dos gráficas** (SVG en línea, con tooltip por ratón y por teclado, y su
  equivalente exacto en la tabla): *Puntos medios por ronda* (barras, mismo orden
  que la tabla) y *Cooperación frente a rendimiento* (un punto por participante;
  su eje vertical se ajusta al rango de los datos y no arranca en cero).
- **Matriz de enfrentamientos**: cada celda son los puntos de la fila contra la
  columna; al pulsarla se abre la partida ronda a ronda, con ⚡ en las rondas que
  el ruido alteró.
- **Import/export** de la configuración en JSON.

La interfaz sigue el modo claro u oscuro del sistema.

## Configuración

`tournament.example.json` es una configuración completa de ejemplo:

```jsonc
{
  "rounds": { "mode": "fixed", "n": 200 },   // o { "mode": "geometric", "continuationProb": 0.99, "maxRounds": 1000 }
  "payoff": { "T": 5, "R": 3, "P": 1, "S": 0 },
  "noise": 0,              // probabilidad de que una jugada salga invertida
  "seed": 42,              // misma semilla ⇒ mismo torneo
  "repetitions": 1,        // repeticiones del round-robin completo
  "includeSelfPlay": false,// cada estrategia juega también contra sí misma
  "knownHorizon": false,   // si es true, las estrategias saben cuántas rondas quedan
  "players": [
    { "strategy": "tit-for-tat", "params": { "forgiveness": 0.1 } },
    { "strategy": "always-defect" }
  ]
}
```

Reglas del motor que conviene tener presentes:

- **Determinismo.** Toda la aleatoriedad sale de un PRNG con semilla
  (`src/engine/rng.ts`). Las estrategias reciben `ctx.rng` y nunca llaman a
  `Math.random`.
- **Ruido en un único punto.** La estrategia declara su jugada *intencionada* y
  el motor la invierte con probabilidad `noise`. La jugada *realizada* es la que
  puntúa y la única que ambos lados ven en el historial.
- **Estado limpio por partida.** Se crea una instancia nueva de cada estrategia
  en cada emparejamiento, así que el rencor de `Grudger` no se arrastra.
- **Horizonte oculto.** `RoundContext.totalRounds` sólo existe si
  `knownHorizon: true`.
- **Longitud comparable.** En modo `geometric` se sortea una longitud por
  repetición y se usa en todos los duelos de esa repetición. La clasificación
  ordena por puntos medios por ronda.
- **Participante ≠ estrategia.** `TitForTat(forgiveness=0.1)` y
  `TitForTat(forgiveness=0.3)` son dos participantes distintos, con su fila
  propia en la clasificación.
- **Self-play.** Las partidas contra uno mismo suman puntos y rondas por los dos
  lados, pero no cuentan como victoria ni derrota.
- **Cooperación.** Se mide sobre las jugadas realizadas, es decir, después del
  ruido.
- **Matriz de pagos.** Si no cumple `T > R > P > S` y `2R > T + S` se muestra un
  aviso, pero el torneo se ejecuta igual.

## Estrategias incluidas

| id | Comportamiento |
| --- | --- |
| `always-cooperate` | Coopera siempre. |
| `always-defect` | Traiciona siempre. |
| `tit-for-tat` | Empieza cooperando y copia la última jugada del rival. Param: `forgiveness`. |
| `generous-tit-for-tat` | TitForTat que perdona con probabilidad `generosity`. |
| `suspicious-tit-for-tat` | TitForTat que empieza traicionando. |
| `tit-for-two-tats` | Traiciona sólo tras dos traiciones seguidas. |
| `grudger` | Coopera hasta la primera traición; después traiciona siempre. |
| `pavlov` | Win-stay / lose-shift. |
| `prober` | Sondea con D, C, C y explota al rival que no castiga. |
| `random` | Coopera con probabilidad `pCooperate`. |

## Añadir una estrategia

1. Crea `src/strategies/mi-estrategia.ts` exportando un `StrategyDefinition`:

```ts
import type { StrategyDefinition } from '../engine/types'

export const miEstrategia: StrategyDefinition = {
  id: 'mi-estrategia',
  name: 'MiEstrategia',
  description: 'Qué hace, en una línea.',
  params: [{ key: 'umbral', label: 'Umbral', min: 0, max: 1, step: 0.05, default: 0.5 }],
  create: (params) => {
    let estado = 0 // instancia nueva en cada partida
    return {
      play: (ctx) => (ctx.opponentHistory.length > estado && ctx.rng() < params.umbral ? 'D' : 'C'),
    }
  },
}
```

2. Regístrala en `src/strategies/index.ts`. Aparece automáticamente en la
   interfaz, con inputs generados a partir de `params`.

## Estructura

```
src/engine/       motor puro, sin React ni DOM
  types.ts        Move, PayoffMatrix, RoundContext, PlayerBrain, StrategyDefinition, Entrant
  rng.ts          createRng(seed) — mulberry32
  match.ts        playMatch(a, b, opts) — una partida, ronda a ronda
  tournament.ts   runTournament(config, entrants) + buildStandings(...)
  config.ts       parseConfig(json), buildEntrants(players, registry), validatePayoff(...)
src/strategies/   una estrategia por fichero + registro (STRATEGIES, STRATEGY_LIST)
src/ui/           React: App, ConfigForm, Leaderboard, Charts, MatchDetail
tournament.example.json
```

Punto de entrada típico desde código:

```ts
const { config } = parseConfig(json)
const result = runTournament(config, buildEntrants(config.players, STRATEGIES))
console.table(result.standings)
```

El motor no importa nada de React ni del DOM, así que puede reutilizarse tal
cual desde un CLI o un worker.

## Tests

`npm run test` cubre el motor: puntuación exacta de TitForTat contra
AlwaysDefect, reproducibilidad por semilla, ruido (incluido `noise = 1`),
horizonte oculto, ausencia de estado compartido entre emparejamientos, longitud
común por repetición, agregación de la clasificación, tasa de cooperación y
partidas muy cortas. La interfaz no tiene tests automáticos.

## Aviso

Los resultados son una simulación dependiente de la matriz de pagos, el ruido y
la semilla configurados. Antes de sacar conclusiones "teóricas" de una
clasificación, conviene contrastarlas con la literatura original (Axelrod).
