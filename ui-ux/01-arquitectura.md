# 01 · Arquitectura de la interfaz

## Archivos (`frontend-v2/`)

| Archivo | Qué contiene |
|---|---|
| `index.html` | La aplicación completa: portada pública, portal por rol, CSS y JavaScript en línea (~3.800 líneas) |
| `tokens.css` | **Único** lugar con colores, tipografía, sombras, radios y curvas de movimiento |
| `config.js` | Configuración pública: URL de la API, correo y WhatsApp de contacto, claves públicas de Clerk, PostHog y Sentry. Sin secretos |
| `integraciones.js` | Carga Sentry, PostHog (solo con permiso de cookies) y Clerk (inicio de sesión) |
| `mlops-flujo.js` / `mlops-flujo.css` | Pantalla «Así piensa PAKTY»: catálogo de modelos, la red neuronal animada, métricas y detalle técnico |
| `mlops-fichas.js` | Datos de las fichas de los modelos (variables y auditorías). Generado desde `KIT_INTEGRACION_EPAKTI` |
| `sonidos.js` | Sonidos suaves de interfaz generados en el navegador. No hay botón para silenciarlos |
| `data/demo-bundle.json`, `demo-modelo.json` | Datos ficticios del modo demostración |
| `data/territorios.json` | Las 7 zonas del país para «Comparar zonas» |
| `fonts/` | Inter y Instrument Sans autoalojadas |
| `docs/documentacion_interna.html` | Documentación interna: vive solo en el repositorio, no se publica |
| `epakty-logo*.svg/png`, `epakty-mark.svg` | Logo de E-Pakty |

Orden de carga: `tokens.css` → `<style>` de `index.html` → `config.js` → `integraciones.js` → `sonidos.js` → scripts de MLOps → el script principal.

## Cómo se navega

- Hay una sola página. `show(vista)` dibuja la pantalla en `#app`. No hay recarga ni rutas del navegador.
- `ACCESS` dice qué roles ven cada vista y `can(vista)` lo consulta. El menú lateral (`SIDE`, `buildSide()`) solo muestra lo que el rol puede abrir.
- Las pantallas internas de E-Pakty viven en una sola entrada del menú, «Modelos y negocio», con pestañas (`MOD_TABS`).
- El administrador puede «Ver como» otro rol (`VER_COMO`): su inicio, su menú y sus permisos, para revisar lo que ve cada persona.
- Una ficha de estudiante se abre en un panel lateral (`#drawer`), no en otra página.

## Roles

`admin`, `rectoria`, `dece`, `tutor`, `inspeccion`, `colecturia`, `admisiones` son los del colegio. Los de E-Pakty son
`epakti_ceo`, `epakti_mlops`, `epakti_ds`, `epakti_cs`. Los nombres que ve la gente salen de `ROLE_NAME`.
Un docente tutor además tiene curso y paralelo, y solo ve a sus estudiantes.

## Demo y modo real

- `live()` es verdadero cuando hay API y sesión y no se está en demo. En ese caso los datos vienen de `/api/v1/...`.
- En demo (`conn.mock`, guardado en `sessionStorage` como `api_mock`), `demoApi` responde con el JSON de `data/`.
- Hay pantallas solo para el modo real (`LIVE_ONLY`: estado, panel, usuarios, cuenta). En demo no se abren.
- Quien ya tiene sesión puede entrar a la demo con «Probar demo» y volver con «Volver al portal».
- Las llamadas se guardan en memoria 60 segundos (`MEMO`) para que cambiar de pantalla sea rápido.

## Datos y separación por colegio

- `api(método, ruta, cuerpo)` agrega la sesión y llama a la API. La API decide qué colegio es según la sesión.
- Cada colegio tiene su fila en `colegios` (nombre, logo, provincia, plan, grupo). La base separa los datos por colegio.
- Al entrar, `getMe()` trae el colegio de la persona y `pintaColegio()` pone su nombre y su logo en la barra lateral.

## Sesión

Dos vías: usuario y contraseña (la API entrega una sesión firmada) o Clerk (la API cambia el token de Clerk por la misma sesión).
La sesión se guarda en `sessionStorage`. Una contraseña temporal obliga a cambiarla al entrar.

## Código compartido

`esc()` escapa todo texto antes de ponerlo en HTML. `guard()` envuelve cada acción para mostrar errores. `toast()` avisa.
`sem()` dibuja la etiqueta de semáforo. `ayuda()` dibuja el signo `?` con su explicación. `ico()` dibuja los iconos.
