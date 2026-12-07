// Configuración pública. Sin secretos.
// En producción (Vercel), apiUrl usa el mismo dominio. En local, apunta al backend en 8000.
window.EPAKTI_CONFIG = {
  "apiUrl": location.hostname === 'localhost' || location.hostname === '127.0.0.1'
    ? "http://localhost:8000"
    : location.origin,
  "contactEmail": "paktai_ec@outlook.com",
  "whatsappNumber": "593962719099",

  // Servicios externos (integraciones.js). Vacío = apagado. Son claves PÚBLICAS, pueden ir aquí.
  "entorno": location.hostname === 'ed.paktai-ec.com' ? 'produccion' : 'desarrollo',
  // Clerk → API keys → Publishable key. Hoy: instancia de desarrollo (pk_test_) también en producción;
  // cambiar por la pk_live_ cuando exista la instancia de producción de Clerk.
  "clerkPublishableKey": "pk_test_bGlrZWQtc2hlZXBkb2ctMzQ0Mi5jbGVyay5hY2NvdW50cy5kZXYk",
  "posthogKey": "",                           // PostHog → Project settings → Project API key (phc_…)
  "posthogHost": "https://us.i.posthog.com",  // o https://eu.i.posthog.com si el proyecto está en Europa
  "sentryDsn": ""                             // Sentry → proyecto «e-pakty-web» → Client Keys (DSN)
};
