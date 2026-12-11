# 07 · Prompts y decisiones de diseño

Cómo pedirle cambios de interfaz a Claude para que salgan bien a la primera, y las decisiones que ya se tomaron
(no hace falta volver a explicarlas).

## Contexto que Claude ya conoce

- `CLAUDE.md` del proyecto: usar primero el skill `frontend-styles`, tokens solo en `tokens.css`, Inter autoalojada,
  vista previa con `portal-estatico`, sin advertencias que relativicen el modelo, publicar solo con visto bueno.
- Skills instaladas en `.claude/skills`: `frontend-styles`, `frontend-design`, `clean-code-javascript` y las de ECC
  (`frontend-patterns`, `frontend-design-direction`, `accessibility`, `browser-qa`, `api-design`, `fastapi-patterns`,
  `postgres-patterns`, `database-migrations`, `tdd-workflow`, `e2e-testing`, `verification-loop`, `coding-standards`,
  `python-patterns`, `python-testing`, `deployment-patterns`, `docker-patterns`).

## Plantillas de prompt

**Rediseñar una pantalla**
> Mejora cómo se presenta `<pantalla>`. Hoy tiene mucho ruido visual: `<qué sobra>`. Quiero tarjetas y menos texto,
> sin repetir filtros que ya elegí, con una sola búsqueda general. Usa los tokens de `tokens.css` y prefijo propio para las
> clases nuevas (`xx-`). Pruébalo en el demo con todos los roles y no lo publiques hasta que yo lo vea.

**Quitar un texto**
> Quita «`<texto>`» de toda la web, y todo lo que diga algo parecido. Búscalo en `index.html` y en `mlops-*.js`.

**Pantalla nueva**
> Crea la pantalla `<nombre>` para el rol `<rol>`. Debe mostrar `<qué>` con datos de `<endpoint>`. Agrégala a `ACCESS`, `SIDE`
> y, si es del equipo de E-Pakty, a `MOD_TABS`. Haz que funcione también en el demo con datos de `data/demo-bundle.json`.

**Revisar accesibilidad**
> Aplica el skill `accessibility` a `<pantalla>`: nombres de controles, teclado, foco y contraste 4,5:1 medido en el
> navegador. Corrige lo que falle y dime qué no pudiste medir.

**Corregir un error**
> En `<pantalla>` aparece: «`<mensaje exacto>`». Reprodúcelo en el demo con cada rol, encuentra la causa, corrígelo y
> comprueba todas las pantallas de todos los roles antes de decirme que está listo.

**Publicar**
> Publica. Copia solo los archivos cambiados a una copia limpia de la rama, despliega, apunta `ed.paktai-ec.com` y comprueba
> que el sitio en vivo es idéntico al local.

## Decisiones de diseño ya tomadas

1. **Menos texto, menos ruido.** Si una pantalla está llena, se reduce: una búsqueda general, chips con conteos, pocas columnas.
2. **Sin advertencias limitantes.** No se escribe «es solo una estimación», «no es una promesa», «no causas probadas»,
   «no una decisión de admisión», «una persona debe aprobar». Lo metodológico va plegado en «Ver detalle».
3. **Tarjetas antes que barras sin explicación.** «¿Cómo mitigarlo?» muestra todas las opciones ordenadas por cuánto
   bajan el riesgo, con «Mejor opción»; no se seleccionan.
4. **Los calendarios se parecen.** El de faltas del aula sigue el diseño del calendario de asistencia; al tocar un día
   se ve el motivo (justificación o falta).
5. **Lista de tareas que se puede marcar**, guardada por paralelo y semana (`epakty_agenda_<aula>_<lunes>`).
6. **El nombre del colegio va en la barra lateral** (con su logo), no duplicado en el encabezado ni en el saludo.
7. **Palabras sencillas.** «Contexto macro y meso» en lugar de etiquetas con siglas largas; «Acierto al ordenar» en lugar de AUC.
8. **Seguimiento como línea de tiempo** con iconos por tipo de evento y fechas claras.
9. **El informe se imprime bien**: hoja A4, colores exactos, sin cortes.
10. **El demo debe funcionar siempre**, para todos los roles, incluso para quien ya tiene sesión real («Probar demo»).
11. **No mostrar nada que el usuario no entienda**: si un término no se explica solo, se quita o se explica con `?`.

## Errores que ya ocurrieron (para no repetirlos)

- Reutilizar una clase heredada (`.ck`, `.ag`, `.cal`) rompió el diseño: usar siempre un prefijo nuevo.
- Estilos de impresión puestos antes de los base se perdían: van después.
- Una acción del demo daba error para roles sin estudiantes (Colecturía y Admisiones) porque se asumía que siempre había uno.
  Probar el demo con **todos** los roles.
- Publicar sin apuntar `ed.paktai-ec.com` al nuevo despliegue deja la versión anterior en línea.
- Pegar una contraseña de la base en un chat: no hacerlo; si pasa, cambiarla.
