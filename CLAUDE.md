# E-Pakty

## Front end
Para cualquier trabajo de UI/web/landing/portal, usa primero el skill `frontend-styles`
(`.claude/skills/frontend-styles`): elige entre los 67 estilos `design-*` y los combina con
`frontend-design` y `clean-code-javascript`. Es la misma receta de PAKTAI Geo
(ver `~/Desktop/PAKTAI/README_INTERFAZ.md`).

- Colores, fuentes, sombras y materiales: **sólo** en `frontend-v2/tokens.css`. El resto del CSS usa `var(--…)`.
- Tipografía: fuente del sistema (SF Pro) con **Inter** autoalojada de respaldo (`frontend-v2/fonts/`). Nunca Google Fonts.
- Vista previa: `preview_start` con `portal-estatico` (puerto 8805). Revisar móvil 375 px y escritorio.
- En la interfaz no se muestran advertencias que relativicen el modelo; lo metodológico va plegado en «Ver detalle».

## Seguridad
- Nunca escribir ni guardar claves secretas; las públicas van en `frontend-v2/config.js`, las secretas en Vercel.
- `vercel --prod` sube la carpeta tal cual: publicar sólo con visto bueno y sin cambios ajenos sin revisar.
  `ed.paktai-ec.com` está fijado a mano: después de publicar, `vercel alias set <deploy> ed.paktai-ec.com`.
