# 03 · Pantallas

Cada fila: nombre del menú, identificador de la vista (`show('…')`), quién la ve y qué muestra.
Los permisos salen de `ACCESS` en `index.html`; el menú, de `SIDE`.

## Portada pública (sin sesión)

Secciones: inicio con franja amarilla, «De la señal a la acción, en una semana» (ruta animada), «Tus sistemas ya tienen la
respuesta», «Qué incluye», «Así funciona por dentro», «Cómo acompañamos a cada estudiante», calculadora, asistente de IA
para las familias, contacto y el cuadro de acceso (usuario y contraseña, o Clerk). Botón «Probar demo» abre la demostración.

## Estudiantes

| Menú | Vista | Quién | Qué muestra |
|---|---|---|---|
| Mi aula | `aula` | tutor, admin, rectoría | «Mi aula hoy»: calendario de faltas, estudiantes prioritarios en tarjetas y lista de tareas de la semana |
| A quién acompañar | `resultados` | admin, rectoría, DECE, tutor, inspección, colecturía | Lista de alertas por prioridad |
| Semáforo pedagógico | `estudiantes` | tutor, inspección, DECE, admin, rectoría | Una búsqueda, chips de prioridad con conteos y la ficha al tocar un estudiante |
| DECE e inclusión | `dece` | DECE, admin, rectoría | Prioridad, condición e inclusión (NEE), con una búsqueda general |
| Intervenciones | `casos` | según permiso | Casos abiertos y su estado |
| Seguimiento | `seguimiento` | admin, rectoría, DECE, tutor, inspección | Etapa de cada estudiante y línea de tiempo de notas |
| Evaluaciones | `evaluaciones` | admin, rectoría, DECE, tutor | Resultados por pregunta y qué reforzar |
| Informe | `informe`, `informecurso` | roles pedagógicos | Informe por estudiante o por curso, listo para imprimir en A4 |

### Ficha del estudiante (panel lateral)

Riesgo de dejar el colegio, riesgo de reprobar, «¿Por qué está en alerta?», razones principales y «¿Cómo mitigarlo?» con todas las
opciones ordenadas y la «Mejor opción». Debajo: «Intervención y mensaje a la familia» (borrador editable, equipo y 3 pasos,
canal y destinatario, estado del caso), calendario de asistencia y seguimiento.

## Colegio

| Menú | Vista | Quién | Qué muestra |
|---|---|---|---|
| Resumen de Rectoría | `resumen` | admin, rectoría | Estado del colegio hoy |
| Colecturía | `colecturia` | colecturía, admin, rectoría | Pensiones y cartera por familia |
| Docentes y horarios | `vice` | admin, rectoría, inspección | Notas bajo 7 por docente y primer bloque con más faltas |
| Admisiones | `admisiones` | admisiones y otros | Formulario para evaluar a un postulante |

## Modelos y negocio (pestañas, solo equipo E-Pakty)

CEO (`ceodash`), MLOps «Así piensa PAKTY» (`mlops`), Colegios conectados (`tenants`), Datos sin nombres (`datalake`),
Avisos enviados (`n8nobs`), Cómo se calcula (`modelos`), Zona del colegio (`territorio`) y **Comparar zonas** (`territorios`,
siete escenarios del país desde `data/territorios.json`).

## E-Pakty Admin

| Menú | Vista | Qué muestra |
|---|---|---|
| Carga de datos | `carga` | El colegio sube sus archivos |
| Integraciones | `estado` | Si todo está conectado |
| Colegios y usuarios | `usuarios` | Crear y editar colegios con su logo, grupo y plan; crear cuentas por colegio |
| Mi cuenta | `cuenta` | Datos y cambio de contraseña |

## Demostración

`demo` («Resumen» en demo) muestra a los tres estudiantes más urgentes y el calendario del mes; los roles sin estudiantes
(Colecturía, Admisiones) ven solo los accesos de su rol. En demo no se abren las vistas `LIVE_ONLY`.
