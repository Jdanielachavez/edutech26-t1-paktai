# 04 · Personalización

## Un colegio nuevo, con su nombre y su logo

1. Entra como **E-Pakty Admin** y abre «Colegios y usuarios».
2. «Crear un colegio»: nombre, provincia, plan, grupo (opcional: red, zona o fundación) y logo.
3. El logo es un **enlace `https://`** a una imagen (PNG, SVG o JPG). Si el enlace falla, se muestra la inicial del colegio.
4. «Crear una cuenta»: elige el colegio, el rol y, si es tutor, su paralelo. Si dejas la contraseña vacía, se genera una temporal.
5. Esa persona entra con su usuario: ve **solo los datos de su colegio** y, en la barra lateral, **su nombre y su logo**.

Detalles:

- El usuario es único en toda la plataforma (no se puede repetir entre colegios).
- «Editar» permite cambiar nombre, provincia, grupo, logo y activar o desactivar el colegio.
- «Datos que sube»: sintéticos, o reales (piloto autorizado / producción). Con datos reales hay que anotar la autorización del colegio (acta, convenio o documento); queda registrado quién la anotó y cuándo. Sin ella, la carga se rechaza.
- «Ver cuentas de» filtra la lista de cuentas por colegio.
- Los datos de estudiantes de un colegio nuevo se cargan en «Carga de datos». Esa parte aún no está pensada para varios colegios.
- Dónde está en el código: `usuarios()` y `pintaColegio()` en `index.html`; en la API, `/api/v1/admin/colegios` y `/api/v1/me`; en la base, la tabla `paktai_edu.colegios` (`sql/11_colegios.sql`).

## Colores, tipografía y sombras

Cambia solo `frontend-v2/tokens.css`. Ejemplo: para otro morado, cambia `--teal` y `--teal2`; todo el portal lo usa.
Después revisa el contraste (documento 05): el texto debe tener 4,5:1 sobre su fondo.

## Textos

Los textos están en `index.html`. Reglas: cortos, en español, sin jerga, sin advertencias que resten confianza al modelo.
Descripciones de servicios: `SERV` y `SVC4`. Franja amarilla de la portada: `TICK`. Nombres de rol: `ROLE_NAME`.
Nombres de modelos y métricas de MLOps: `mlops-flujo.js`.

## Roles y permisos

- Quién ve qué: `ACCESS`. Menú: `SIDE`. Pestañas internas: `MOD_TABS`. Roles que se pueden asignar: `ASSIGN`.
- Para dar una pantalla a otro rol, agrégalo en `ACCESS`. La API tiene su propia lista de permisos: cámbiala también,
  porque la web solo esconde pantallas, la API es la que protege los datos.

## Claves públicas y servicios (`config.js`)

| Clave | Qué es |
|---|---|
| `apiUrl` | En producción, el mismo dominio; en local, `http://localhost:8000` |
| `contactEmail`, `whatsappNumber` | Contacto de la portada |
| `clerkPublishableKey` | Inicio de sesión con Clerk. Hoy es la instancia de desarrollo (`pk_test_`); pasar a `pk_live_` cuando exista la de producción |
| `posthogKey`, `sentryDsn` | Analítica y errores; vacío = apagado |

Nunca pongas claves secretas aquí. Las secretas van en las variables de Vercel. Ver `docs/INTEGRACIONES.md`.

## Sonidos

`sonidos.js` genera notas suaves al hacer clic y al animarse la portada. No hay botón en la barra. Para apagarlos,
cambia `let activo = true` a `false`.
