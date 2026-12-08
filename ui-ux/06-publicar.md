# 06 · Ver cambios y publicar

## Ver cambios en tu computador

```bash
cd ~/Desktop/HACKEATON
python3 -m http.server 8805 --bind 127.0.0.1 --directory frontend-v2
```

Abre http://localhost:8805. También funciona con `preview_start` y la configuración `portal-estatico` de `.claude/launch.json`.
Si no ves un cambio, el navegador guardó la versión anterior: recarga sin caché.

Para probar con la API local (puerto 8000), usa `.env.dev` y la base local de Docker (`epakty-dev-db`, puerto 5544).
La base local **no** es la de producción.

## Probar antes de publicar

1. Demo con cada rol: que ninguna pantalla muestre «No se pudo abrir esta pantalla».
2. Consola del navegador sin errores.
3. 375 px y escritorio.
4. Pruebas del backend: `TEST_DATABASE_URL="$DATABASE_URL" .venv/bin/python -m pytest -q backend/tests`
   (con la base local; sin esa variable se omiten las de base de datos).

## Publicar (Vercel)

La web y la API se publican juntas desde la rama `interfaz-paktai-epakty`. `ed.paktai-ec.com` está fijado a mano, así que
**después de cada despliegue hay que apuntarlo**:

1. Copia solo los archivos cambiados a una copia limpia de la rama (un `git worktree`), para no subir cambios ajenos.
2. Commit y push a `interfaz-paktai-epakty`.
3. `vercel --prod --yes` y toma la dirección que termina en `.vercel.app`.
4. `vercel alias set https://<esa-direccion> ed.paktai-ec.com`
5. Comprueba que los archivos en vivo son idénticos a los locales y que `/health` responde 200.

Solo se publica con el visto bueno de quien administra el proyecto.

## Base de datos

Las tablas nuevas se crean con `./scripts/supabase_migrate.sh`: pide la contraseña de administrador de la base de Supabase
(no se ve al escribir) y aplica `sql/04_schema_base_datos.sql`, `sql/11_colegios.sql` y `sql/12_piloto_y_purga.sql`.
**Antes de publicar cambios que usan columnas nuevas, corre la migración**: la API las necesita. La contraseña no se comparte con
nadie ni se pega en un chat; si pasa, se cambia en Supabase.

## Qué corre en producción

Vercel no tiene procesos en segundo plano. Por eso los envíos a n8n (borradores de la IA, avisos al docente, mensajes a
las familias) se hacen al terminar la acción que los crea, y quedan pendientes con reintento si n8n no responde.
