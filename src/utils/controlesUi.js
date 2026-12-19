// [IA] inicio ia/2026-12-19_TrashcodingUDP_atajos-y-compartir.md
let atajosRegistrados = false;

const TIPOS_INPUT_NO_EDITABLES = new Set([
  'range',
  'button',
  'submit',
  'reset',
  'checkbox',
  'radio',
  'image',
  'color',
  'file',
]);

export function esElementoEditable(target) {
  if (!target || typeof target !== 'object') return false;
  if (target.isContentEditable) return true;
  const el =
    typeof target.closest === 'function'
      ? target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')
      : target;
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = String(el.tagName || '').toUpperCase();
  if (tag === 'INPUT') {
    const tipo = String(el.getAttribute?.('type') || el.type || 'text').toLowerCase();
    return !TIPOS_INPUT_NO_EDITABLES.has(tipo);
  }
  return tag === 'TEXTAREA' || tag === 'SELECT';
}

function esControlDeslizante(target) {
  if (!target || typeof target !== 'object') return false;
  const tag = String(target.tagName || '').toUpperCase();
  if (tag !== 'INPUT') return false;
  const tipo = String(target.getAttribute?.('type') || target.type || '').toLowerCase();
  return tipo === 'range';
}

function estaEnfocadoPorTeclado(el) {
  try {
    return Boolean(el?.matches?.(':focus-visible'));
  } catch {
    return false;
  }
}

export function tieneModificador(evento) {
  return Boolean(evento?.ctrlKey || evento?.altKey || evento?.metaKey);
}

export function hayModalAbierto() {
  if (typeof document === 'undefined') return false;
  const modales = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
  for (const modal of modales) {
    const estilo = window.getComputedStyle(modal);
    if (estilo.display !== 'none' && estilo.visibility !== 'hidden') {
      return true;
    }
  }
  return false;
}

export function construirUrlPlaylist(id) {
  return window.location.origin + window.location.pathname + '#/playlist/' + id;
}

export async function copiarTextoAlPortapapeles(texto) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(texto);
      return { ok: true, metodo: 'clipboard' };
    }
  } catch {
    // Continúa al fallback con textarea temporal
  }

  try {
    const previo = document.activeElement;
    const area = document.createElement('textarea');
    area.value = texto;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-9999px';
    area.style.left = '-9999px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, texto.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    if (previo && typeof previo.focus === 'function') {
      previo.focus();
    }
    return { ok: Boolean(ok), metodo: ok ? 'execCommand' : 'ninguno' };
  } catch {
    return { ok: false, metodo: 'ninguno' };
  }
}

export async function copiarEnlacePlaylist(playlist, toast) {
  if (!playlist || playlist.id == null) return { ok: false, url: '' };
  if (playlist.visibilidad === 'privada') {
    toast?.mostrar('Esta playlist es privada. Cambia su visibilidad para compartir el enlace.');
    return { ok: false, motivo: 'privada', url: '' };
  }

  const url = construirUrlPlaylist(playlist.id);
  const res = await copiarTextoAlPortapapeles(url);

  if (res.ok) {
    const mensaje =
      playlist.visibilidad === 'no_listada'
        ? 'Enlace copiado (no listada: solo quienes tengan el enlace pueden verla)'
        : 'Enlace copiado al portapapeles';
    toast?.mostrar(mensaje);
  } else {
    toast?.mostrar('No se pudo copiar automáticamente. Enlace: ' + url);
  }

  return { ...res, url };
}

export function registrarAtajosReproductor(Alpine, { pasoSegundos = 5 } = {}) {
  if (atajosRegistrados) return () => {};

  const manejarKeydown = (e) => {
    if (tieneModificador(e)) return;

    const sesion = Alpine.store('sesion');
    if (!sesion?.usuario) return;

    const rep = Alpine.store('reproductor');
    if (!rep) return;

    if (e.key === 'Escape') {
      if (hayModalAbierto()) return;
      if (esElementoEditable(e.target)) return;
      if (rep.panelAbierto) rep.cerrarPanel();
      window.dispatchEvent(new CustomEvent('bst-cerrar-menu'));
      return;
    }

    if (esElementoEditable(e.target) || hayModalAbierto()) return;
    if (!rep.actual) return;

    const esEspacio = e.code === 'Space' || e.key === ' ';
    if (esEspacio) {
      const boton = e.target?.closest?.('button, summary');
      if (boton && estaEnfocadoPorTeclado(boton)) return;
      e.preventDefault();
      rep.alternar();
      return;
    }

    if (e.key === 'ArrowLeft') {
      if (esControlDeslizante(e.target)) return;
      e.preventDefault();
      const nuevo = Math.max(0, (rep.tiempoMostrado || 0) - pasoSegundos);
      rep.irA(nuevo);
      return;
    }

    if (e.key === 'ArrowRight') {
      if (esControlDeslizante(e.target)) return;
      e.preventDefault();
      const dur = Number(rep.duracionMostrada || 0);
      const base = rep.tiempoMostrado || 0;
      const nuevo = dur > 0 ? Math.min(dur, base + pasoSegundos) : base + pasoSegundos;
      rep.irA(nuevo);
      return;
    }

    if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      rep.alternarMute();
    }
  };

  window.addEventListener('keydown', manejarKeydown);
  atajosRegistrados = true;

  return () => {
    window.removeEventListener('keydown', manejarKeydown);
    atajosRegistrados = false;
  };
}
// [IA] fin
