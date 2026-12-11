// Servicios externos del navegador: Sentry (errores), PostHog (analítica) y Clerk (inicio de sesión).
// Cada uno queda APAGADO mientras su clave pública esté vacía en config.js. Ninguna clave aquí es secreta.
// PostHog sólo arranca si la persona aceptó «Medición» en el aviso de cookies (LOPDP).
(() => {
  const CFG = window.EPAKTI_CONFIG || {};
  const COOKIES = 'epakty_cookies';
  const cargar = (src, attrs = {}) => new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.crossOrigin = 'anonymous';
    Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v));
    s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar ' + src));
    document.head.append(s);
  });
  const quitarDatos = (texto) => String(texto || '')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[correo]').replace(/\b\d{10}\b/g, '[cedula]');

  // ── Sentry: errores del navegador, sin datos personales ──
  if (CFG.sentryDsn) {
    cargar('https://browser.sentry-cdn.com/8.55.0/bundle.min.js').then(() => {
      window.Sentry.init({
        dsn: CFG.sentryDsn,
        environment: CFG.entorno || 'produccion',
        sendDefaultPii: false,
        beforeSend(evento) {
          delete evento.user;
          if (evento.request) { delete evento.request.cookies; delete evento.request.headers; }
          if (evento.message) evento.message = quitarDatos(evento.message);
          (evento.exception?.values || []).forEach(v => { v.value = quitarDatos(v.value); });
          return evento;
        },
      });
    }).catch(e => console.warn(e.message));
  }

  // ── PostHog: analítica de uso, sólo con consentimiento ──
  let posthogListo = false;
  const iniciarPosthog = () => {
    if (posthogListo || !CFG.posthogKey) return;
    posthogListo = true;
    const host = (CFG.posthogHost || 'https://us.i.posthog.com').replace(/\/$/, '');
    cargar(host.replace('.i.posthog.com', '-assets.i.posthog.com') + '/static/array.js').then(() => {
      window.posthog.init(CFG.posthogKey, {
        api_host: host,
        person_profiles: 'identified_only',
        capture_pageview: true,
        autocapture: true,
        mask_all_text: false,
        mask_all_element_attributes: false,
        session_recording: { maskAllInputs: true },   // nunca graba lo que se escribe
        property_denylist: ['$ip'],
      });
    }).catch(e => console.warn(e.message));
  };
  const consentimiento = (valor) => {
    if (valor === 'todas') iniciarPosthog();
    else if (posthogListo && window.posthog?.opt_out_capturing) window.posthog.opt_out_capturing();
  };
  try { consentimiento(localStorage.getItem(COOKIES)); } catch {}

  // Evento de producto (no envía nada si PostHog no está activo o no hay consentimiento).
  const evento = (nombre, props = {}) => { try { if (posthogListo) window.posthog?.capture(nombre, props); } catch {} };

  // ── Clerk: inicio de sesión. Devuelve un token de Clerk que la API cambia por una sesión E-Pakty ──
  let clerkListo = null;
  const iniciarClerk = () => {
    if (!CFG.clerkPublishableKey) return Promise.reject(new Error('Clerk no está configurado'));
    if (clerkListo) return clerkListo;
    const dominio = atob(CFG.clerkPublishableKey.split('_')[2] || '').replace(/\$$/, '');
    // Clerk Core 3: la interfaz (@clerk/ui) se carga aparte y se le pasa a Clerk.load().
    clerkListo = cargar(`https://${dominio}/npm/@clerk/ui@1/dist/ui.browser.js`)
      .then(() => cargar(`https://${dominio}/npm/@clerk/clerk-js@6/dist/clerk.browser.js`,
        { 'data-clerk-publishable-key': CFG.clerkPublishableKey }))
      .then(() => import('https://cdn.jsdelivr.net/npm/@clerk/localizations@4.29.2/es-ES/+esm').then(m => m.esES).catch(() => undefined))
      .then((esES) => window.Clerk.load({ ui: { ClerkUI: window.__internal_ClerkUICtor }, localization: esES }))
      .then(() => window.Clerk);
    return clerkListo;
  };
  const entrarConClerk = async () => {
    const clerk = await iniciarClerk();
    if (!clerk.session) {
      await new Promise((ok) => {
        const quitar = clerk.addListener(({ session }) => { if (session) { quitar(); ok(); } });
        clerk.openSignIn({ afterSignInUrl: location.href, afterSignUpUrl: location.href });
      });
      clerk.closeSignIn();
    }
    return clerk.session.getToken();
  };
  const salirDeClerk = async () => { try { if (clerkListo) await (await clerkListo).signOut(); } catch {} };

  window.EPAKTI_INT = {
    consentimiento, evento, entrarConClerk, salirDeClerk,
    clerkActivo: !!CFG.clerkPublishableKey,
    identificar: (rol) => { try { if (posthogListo) window.posthog?.register({ rol }); } catch {} },
    reiniciar: () => { try { if (posthogListo) window.posthog?.reset(); } catch {} },
  };
})();
