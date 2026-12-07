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
    const ANIMADOS = [
    { sel: '.steps3', hijos: '.st3', notas: [523, 659, 784, 1047] },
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
  // «De la señal a la acción, en una semana»: el punto recorre la semana y enciende cada día.
  // Una nota por día que se enciende (escala que sube) y un acorde al llegar al ✓.
  // Sólo suena si esa sección está a la vista (cambia de pestaña sola cada pocos segundos).
  let rutaSono = false;
  const RUTA_NOTAS = [523, 587, 659, 784, 880, 1047];
  const visible = (el) => {
    // «A la vista» = la ruta ocupa el centro de la pantalla (no basta con asomarse por abajo).
    const ruta = el?.closest('#ruta') || el;
    const r = ruta?.getBoundingClientRect();
    if (!r) return false;
    const visibleAlto = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5 && visibleAlto > Math.min(r.height, innerHeight) * 0.6;
  };
  const puedeSonar = () => activo && ctx?.state === 'running';
  const encendido = (c, clase) => c.target.classList?.contains(clase) && !(c.oldValue || '').split(/\s+/).includes(clase);

  new MutationObserver((cambios) => {
    for (const c of cambios) {
      const el = c.target;
      if (!el.classList) continue;
      if (!el.classList.contains('is-in') && yaSono.has(el)) yaSono.delete(el);   // al volver a verse, vuelve a sonar
      if (el.classList.contains('is-in')) {
        const conf = ANIMADOS.find((a) => el.matches(a.sel));
        if (conf) alAparecer(el, conf);
      }
      if (!puedeSonar()) continue;
      if (encendido(c, 'on') && el.matches('#rutaStops .rs') && visible(el) && !rutaSono) {
        const i = [...el.parentElement.children].indexOf(el);
        const f = RUTA_NOTAS[Math.min(i, RUTA_NOTAS.length - 1)];
        nota(f, 0, 0.22, VOLUMEN * 0.7);
        nota(f * 2, 0.015, 0.1, VOLUMEN * 0.2);
      }
      if (encendido(c, 'done') && el.id === 'ruta' && visible(el) && !rutaSono) {
        rutaSono = true;   // sólo el primer recorrido; los ciclos automáticos siguientes van en silencio
        nota(784, 0, 0.35, VOLUMEN * 0.7); nota(988, 0.05, 0.35, VOLUMEN * 0.6); nota(1175, 0.1, 0.45, VOLUMEN * 0.6);
      }
    }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'], attributeOldValue: true, subtree: true });

  // Clic en cualquier botón o enlace: el amarillo (principal) suena distinto.
  document.addEventListener('click', (e) => {
    const el = e.target.closest('button, a, [role=button]');
    if (!el || el.classList.contains('snd')) return;
    if (document.body.classList.contains('appmode')) return;   // en el demo y el portal no suena cada clic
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
