# 05 · Accesibilidad y calidad

Objetivo: WCAG 2.2 nivel AA. Estado al 7 de diciembre de 2026.

## Qué se midió

| Revisión | Resultado |
|---|---|
| Nombres en botones y enlaces | Sin faltas en las pantallas revisadas |
| Imágenes con texto alternativo | Sin faltas |
| Campos con etiqueta | Sin faltas |
| Un título principal (`h1`) y un `main` por pantalla | Cumple |
| Filas de tabla que abren una ficha | Se alcanzan con Tab y se abren con Enter o Espacio (antes solo con el mouse) |
| Contraste de texto (4,5:1; 3:1 en texto grande) | Cumple en 13 pantallas. Se oscurecieron los grises `--muted`, `--a-muted` y `#8a83a0` (ahora `#6b6482`) |
| Pruebas del backend | 90 pasan, incluidas las de base de datos |

## Cómo repetir la revisión

1. Levanta la vista previa (documento 06) y entra al demo con cada rol.
2. En la consola del navegador, recorre las pantallas con `show('vista')` y mide cada texto: color del texto contra el
   fondo real (sube por los elementos padre hasta encontrar uno opaco), con la fórmula de luminancia de WCAG.
3. Busca elementos sin nombre: `button`, `a[href]` sin texto ni `aria-label`; `img` sin `alt`; `input` sin etiqueta.
4. Revisa en 375 px de ancho que nada se salga de su tarjeta.

## Qué falta

- Medir el contraste de **todos** los estados (hover, foco, desactivado) y del modo impresión.
- Revisar las pantallas que solo abren con la API conectada (carga de datos, integraciones, panel) con datos reales.
- Probar con un lector de pantalla (VoiceOver) el recorrido completo de una ficha.
- Las vistas del equipo de E-Pakty que piden iniciar sesión no se pudieron medir en el demo.

## Reglas al construir

- Todo control tiene nombre; todo campo, etiqueta.
- El color nunca es la única señal: el semáforo siempre lleva texto.
- Foco visible (`--focus`). Respetar `prefers-reduced-motion`.
- Tablas y listas navegables con teclado; filas clicables con `tabindex="0"` y Enter.
- Texto atenuado solo con `--muted` o más oscuro.
