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

  // El navegador sólo deja sonar después de la primera interacción (clic, tecla o toque):
  // con ella se habilita el audio para que también suenen las animaciones al bajar.
  const habilitar = () => { if (activo) audio(); };
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => document.addEventListener(ev, habilitar, { once: true, passive: true }));

  // Sonido de las animaciones: una nota por cada paso, justo cuando aparece (usa su retraso --d).
  // «Cómo acompañamos» (Prioriza, Interviene, Acompaña, Mide) sube do-mi-sol-do;
  // «Acompañamiento académico de calidad.» suena con un acorde que se abre palabra por palabra.
  const ANIMADOS = [
    { sel: '.steps3', hijos: '.st3', notas: [523, 659, 784, 1047] },
    { sel: '#ia', hijos: 'p > span', notas: [392, 494, 587], largo: 0.5 },
  ];
  const yaSono = new WeakSet();
  const retraso = (el) => parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0;
  const alAparecer = (bloque, conf) => {
    if (yaSono.has(bloque) || !activo || ctx?.state !== 'running') return;
    yaSono.add(bloque);
    [...bloque.querySelectorAll(conf.hijos)].forEach((hijo, i) => {
      const f = conf.notas[i % conf.notas.length];
      nota(f, retraso(hijo), conf.largo || 0.28, VOLUMEN * 0.9);
      nota(f * 2, retraso(hijo) + 0.02, 0.12, VOLUMEN * 0.25);        // brillo suave
    });
  };
  new MutationObserver((cambios) => {
    for (const c of cambios) {
      const el = c.target;
      if (!el.classList?.contains('is-in')) continue;
      const conf = ANIMADOS.find((a) => el.matches(a.sel));
      if (conf) alAparecer(el, conf);
    }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true });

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
