# UI/UX de E-Pakty

Todo lo que hay que saber de la interfaz de E-Pakty: cómo está construida, cómo se ve, cómo se personaliza
y cómo pedirle cambios a Claude sin romperla. Se publica en https://ed.paktai-ec.com.

Revisión: 7 de diciembre de 2026. Código: [`frontend-v2/`](../frontend-v2/).

| # | Documento | Para qué sirve |
|---|---|---|
| 01 | [Arquitectura](01-arquitectura.md) | Qué archivos hay, cómo carga la web, cómo se navega, demo y modo real |
| 02 | [Sistema de diseño](02-sistema-diseno.md) | Colores, tipografía, componentes y las reglas de CSS que evitan errores |
| 03 | [Pantallas](03-pantallas.md) | Cada pantalla: para quién es, qué muestra y de dónde salen sus datos |
| 04 | [Personalización](04-personalizacion.md) | Colegios, logo, roles, textos, colores, claves públicas |
| 05 | [Accesibilidad y calidad](05-accesibilidad-y-calidad.md) | Qué se midió, cómo repetirlo y qué falta |
| 06 | [Publicar](06-publicar.md) | Cómo ver cambios en tu computador y cómo llevarlos a producción |
| 07 | [Prompts](07-prompts.md) | Plantillas para pedir cambios y las decisiones de diseño ya tomadas |

## Resumen en diez líneas

1. Es **HTML + CSS + JavaScript sin compilar**: no hay React ni `npm`. Se abre con un servidor estático.
2. La web vive casi toda en un solo archivo, `frontend-v2/index.html` (CSS y JS dentro), más cuatro scripts de apoyo.
3. Los colores, la tipografía y las sombras se definen **solo** en `frontend-v2/tokens.css`.
4. La marca es **morado + noche + amarillo sol** sobre neutros cálidos tipo papel.
5. La tipografía es la del sistema (SF Pro) con **Inter** autoalojada de respaldo. Nunca Google Fonts.
6. Cada persona entra con un rol y ve solo lo que ese rol permite. El menú se arma según el rol.
7. Hay un **modo demostración** con datos ficticios (`data/demo-bundle.json`) y un **modo real** que habla con la API.
8. Cada colegio tiene su nombre y su logo, y sus datos están separados de los demás colegios.
9. En pantalla no se muestran advertencias que relativicen el modelo; lo técnico va plegado en «Ver detalle».
10. Los textos son cortos, en español y para público general.
