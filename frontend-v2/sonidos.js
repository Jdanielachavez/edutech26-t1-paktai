// Sonidos suaves de interfaz, generados en el navegador (sin archivos de audio).
// Sólo suenan al hacer clic (los navegadores no permiten sonido sin una acción de la persona).
// Botón 🔊 en la barra superior para activarlos o silenciarlos; la elección se guarda en el navegador.
(() => {
  const CLAVE = 'epakty_sonido';
  const VOLUMEN = 0.05;
  let ctx = null;
  let activo = true;
  try { activo = localStorage.getItem(CLAVE) !== '0'; } catch {}

  const audio = () => {
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };

  // Una nota corta con caída suave.
  const nota = (frecuencia, inicio, duracion, volumen = VOLUMEN, forma = 'sine') => {
    const a = audio();
    if (!a) return;
    const t = a.currentTime + inicio;
    const osc = a.createOscillator();
    const gan = a.createGain();
    osc.type = forma;
    osc.frequency.setValueAtTime(frecuencia, t);
    gan.gain.setValueAtTime(0.0001, t);
    gan.gain.exponentialRampToValueAtTime(volumen, t + 0.01);
    gan.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
    osc.connect(gan).connect(a.destination);
    osc.start(t);
    osc.stop(t + duracion + 0.02);
  };

  const SONIDOS = {
    clic: () => nota(740, 0, 0.07, VOLUMEN * 0.8, 'triangle'),
    principal: () => { nota(659, 0, 0.16); nota(988, 0.07, 0.22); },          // mi → si: botón amarillo
    activar: () => { nota(523, 0, 0.12); nota(659, 0.06, 0.12); nota(784, 0.12, 0.2); },
  };
  const sonar = (nombre) => { if (activo) SONIDOS[nombre]?.(); };

  // Clic en cualquier botón o enlace: el amarillo (principal) suena distinto.
  document.addEventListener('click', (e) => {
    const el = e.target.closest('button, a, [role=button]');
    if (!el || el.classList.contains('snd')) return;
    sonar(el.matches('.btn.y') ? 'principal' : 'clic');
  }, true);

  // Botón para activar o silenciar.
  const ICONO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<path d="M11 5 6 9H3v6h3l5 4V5z"/>'
    + '<path class="on" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'
    + '<path class="off" d="m16 9 6 6M22 9l-6 6"/></svg>';
  const pintar = (b) => {
    b.setAttribute('aria-pressed', String(activo));
    b.setAttribute('aria-label', activo ? 'Silenciar sonidos' : 'Activar sonidos');
    b.title = activo ? 'Sonido activado' : 'Sonido silenciado';
  };
  const ponerBoton = () => {
    const barra = document.querySelector('header.top');
    if (!barra || barra.querySelector('.snd')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'snd';
    b.innerHTML = ICONO;
    pintar(b);
    b.addEventListener('click', () => {
      activo = !activo;
      try { localStorage.setItem(CLAVE, activo ? '1' : '0'); } catch {}
      pintar(b);
      if (activo) SONIDOS.activar();
    });
    const antes = barra.querySelector('#out, #backSite');
    antes ? antes.before(b) : barra.append(b);
  };
  ponerBoton();
  // La barra se vuelve a dibujar al entrar o salir del portal: volver a ponerlo si falta.
  new MutationObserver(ponerBoton).observe(document.body, { childList: true, subtree: true });
})();
