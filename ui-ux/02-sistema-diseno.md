# 02 · Sistema de diseño

La receta es la de PAKTAI (ver `~/Desktop/PAKTAI/README_INTERFAZ.md`): HTML/CSS/JS sin compilar, fuentes
autoalojadas, acabado tipo Apple, morado como acento y textos cortos en español.

## Regla de oro

Colores, fuentes, sombras y radios **solo** se definen en `frontend-v2/tokens.css`. El resto del CSS usa `var(--…)`.
Hay algunos colores sueltos en `index.html` (heredados); al tocarlos, pásalos a una variable.

## Colores (`tokens.css`)

| Variable | Valor | Uso |
|---|---|---|
| `--teal` / `--teal2` | `#5B36B4` / `#4A2A99` | Morado de marca: acento, enlaces, botones. El nombre «teal» es histórico |
| `--mint` / `--wash` | `#C9B8F5` / `#EDE7FF` | Morado claro y fondo morado suave |
| `--night` | `#24113F` | Bandas oscuras (noche) |
| `--sun` / `--sunsoft` | `#F5C84C` / `#FFF4C7` | Amarillo sol: botones principales, franja, avisos |
| `--paper`, `--paper2`, `--surface` | `#F6F3EE`, `#EEEAE2`, `#FFFFFF` | Fondo papel, fondo secundario, tarjetas |
| `--ink`, `--ink2`, `--muted`, `--line` | `#16122C`, `#4B4763`, `#5C5775`, `#DCD7CD` | Texto principal, secundario, atenuado y filetes |
| `--ROJO`, `--NARANJA`, `--AMARILLO`, `--VERDE` | `#B9384A`, `#A94A06`, `#8A5A00`, `#287A5A` | Semáforo de riesgo (con variante `b` para el fondo) |
| `--crit`, `--high`, `--mid`, `--low` | rojo, naranja, amarillo, verde | Escala de gráficos |

El texto atenuado (`--muted`, `--a-muted`) se oscureció el 7 de diciembre de 2026 para cumplir el contraste AA (4,5:1).

## Tipografía

- Interfaz y texto: fuente del sistema (SF Pro en Apple) con **Inter** autoalojada de respaldo (`fonts/inter-latin.woff2`).
- Datos y cifras: monoespaciada del sistema (`--font-data`).
- Títulos de portada: `--font-display` (E-Pakty Display) con respaldo en la del sistema.
- Nunca se carga nada de Google Fonts.

## Materiales y movimiento

Vidrio (`--glass`), filete (`--hair`), relleno de controles (`--fill`), sombras `--shadow-1/2`, radios `--radius` 16 px y
`--radius-sm` 10 px, foco `--focus`. Curvas: `--ease-out`, `--spring`, `--ease-drawer`. Se respeta `prefers-reduced-motion`.

## Componentes

| Componente | Clases / función | Notas |
|---|---|---|
| Tarjeta | `.card`, `.dcard`, `.kc` (cifra con título) | Borde `--line`, esquinas 14–16 px |
| Etiqueta de semáforo | `sem(color, texto)` | Siempre con texto además del color |
| Ayuda `?` | `ayuda('texto')` → `.ayuda` | El detalle va aquí o en «Ver detalle», no en la portada |
| Panel lateral de ficha | `#drawer`, `openDrawer()` | Ficha del estudiante |
| Calendario de asistencia | `calendarioAsistencia()`, `.cal-d`, `.cal-det` | Cada día es un botón; al tocarlo muestra el motivo |
| Calendario del aula | `.cal-aula` | Mismo diseño que el de asistencia |
| Lista de prioridad | `.pr-list`, `.pr-*` | Tarjetas, no filas de tabla |
| Lista de tareas | `.chk`, `.chk-it`, `.chk-box` | Se guarda en el navegador por paralelo y semana |
| Opciones de mitigación | `opcionesHTML()`, `.wo*` | Todas ordenadas, con «Mejor opción» |
| Mensaje a la familia | `fichaCasoHTML()`, `.fm*` | Mensaje, equipo con 3 pasos y envío |
| Línea de tiempo de seguimiento | `segItem`, `.segtl`, `.sg-*` | Iconos por tipo de evento |
| Tablas de datos | `.tt` | Se desplazan hacia el lado dentro de su tarjeta |
| Colegios | `.col-n`, `.col-logo`, `.kpis3` | Logo o inicial del colegio |

## Reglas de CSS que evitan errores

1. **Prefijo propio por componente.** Hay clases heredadas que rompen cosas si se reutilizan: `.ck` (aviso de cookies,
   `position:fixed`), `.ag` (agenda de la demo), `.cal` (borde y desbordamiento), `.seg`, `.dcard`. Por eso los
   componentes nuevos usan `chk-*`, `pr-*`, `mt-*`, `wo-*`, `sp-*`, `fm-*`, `col-*`.
2. Antes de crear una clase, busca en `index.html` que no exista.
3. Los estilos de `@media print` van **después** de los estilos base del mismo componente, o los pisan.
4. Para imprimir con colores: `print-color-adjust:exact`. El informe usa hoja A4.
5. Responsive: se revisa en 375 px y en escritorio. Las tablas anchas llevan desplazamiento propio.

## Reglas de contenido

- Textos cortos, en español, sin jerga. Si hace falta un término técnico, va en «Ver detalle» o en un `?`.
- **No se muestran advertencias que relativicen el modelo** («no es una promesa», «es solo una estimación»…).
- Preferir tarjetas, chips con conteos y listas ordenadas antes que muchas columnas o barras sin explicar.
- Una sola búsqueda general por pantalla; no repetir filtros que ya se eligieron.
