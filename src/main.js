// [IA] inicio ia/2026-11-05_arkisnash_esqueleto-base.md
import Alpine from 'alpinejs';
import './css/app.css';
import { api } from './api/index.js';
import { iniciarRouter } from './router.js';
// [IA] inicio ia/2026-12-19_TrashcodingUDP_atajos-y-compartir.md
import { copiarEnlacePlaylist, registrarAtajosReproductor } from './utils/controlesUi.js';
// [IA] fin

window.Alpine = Alpine;

// Tema claro/oscuro (se recuerda en localStorage; por defecto, oscuro)
Alpine.store('tema', {
  oscuro: localStorage.getItem('bst:tema') !== 'claro',
  init() { this.aplicar(); },
  alternar() { this.oscuro = !this.oscuro; this.aplicar(); },
  aplicar() {
    document.documentElement.classList.toggle('dark', this.oscuro);
    localStorage.setItem('bst:tema', this.oscuro ? 'oscuro' : 'claro');
  },
});

// Sesión con token JWT persistido en localStorage
Alpine.store('sesion', {
  usuario: JSON.parse(localStorage.getItem('bst:sesion') || 'null'),
  get token() { return this.usuario?.token || null; },
  entrar(u) { this.usuario = u; localStorage.setItem('bst:sesion', JSON.stringify(u)); },
  salir() { this.usuario = null; localStorage.removeItem('bst:sesion'); location.hash = '#/login'; },
});

// [IA] inicio ia/2026-12-17_arkisnash_api-fetch-jwt.md
window.addEventListener('bst:sesion-expirada', () => {
  if (Alpine.store('sesion').usuario) {
    Alpine.store('toast').mostrar('Tu sesión expiró, vuelve a iniciar sesión');
    Alpine.store('sesion').salir();
  }
});
// [IA] fin

Alpine.store('toast', {
  items: [],
  mostrar(texto) {
    const t = { id: Date.now() + Math.random(), texto };
    this.items.push(t);
    setTimeout(() => { this.items = this.items.filter((i) => i.id !== t.id); }, 3500);
  },
});

Alpine.store('router', { html: '', ruta: '', param: null, busqueda: '' });

// [IA] inicio ia/2026-11-12_arkisnash_reproductor-global.md
const pistasDemo = [
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
];

// [IA] inicio ia/2026-12-18_arkisnash_main-reproductor-video.md
Alpine.store('reproductor', {
  media: null,
  catalogo: [],
  cola: [],
  colaOrigen: 'Cola aleatoria',
  actual: null,
  sonando: false,
  modoVideo: true,
  panelAbierto: false,
  repetir: 'off', // 'off' | 'lista' | 'cancion'
  tiempo: 0,
  duracion: 0,
  volumen: 0.8,
  // [IA] inicio ia/2026-12-19_TrashcodingUDP_atajos-y-compartir.md
  silenciado: false,
  volumenPrevio: 0.8,
  // [IA] fin

  init() {
    this.media = document.getElementById('reproductor-medio');
    this.media.volume = this.volumen;

    // Rescata el <video> antes de que el router reemplace <main>
    window.addEventListener('hashchange', () => {
      if (this.panelAbierto) this.panelAbierto = false;
      this.desmontarVideo();
    });

    this.media.addEventListener('timeupdate', () => {
      this.tiempo = this.media.currentTime;
      if (!this.viendoVideo && this.actual && !this.actual.audioUrl && this.actual.finAudio) {
        if (this.tiempo >= Number(this.actual.finAudio)) {
          this.alTerminar();
        }
      }
    });

    this.media.addEventListener('loadedmetadata', () => {
      this.duracion = this.media.duration || 0;
    });

    this.media.addEventListener('ended', () => {
      this.alTerminar();
    });
  },

  get tituloRepeticion() {
    if (this.repetir === 'lista') return 'Repetir lista activado (clic para repetir esta canción)';
    if (this.repetir === 'cancion') return 'Repetir canción activado (clic para desactivar)';
    return 'Repetición apagada (clic para repetir lista)';
  },

  cambiarRepeticion() {
    const modos = ['off', 'lista', 'cancion'];
    this.repetir = modos[(modos.indexOf(this.repetir) + 1) % modos.length];
    const texto =
      this.repetir === 'lista' ? 'Bucle: repetir lista' :
      this.repetir === 'cancion' ? 'Bucle: repetir esta canción' :
      'Bucle desactivado';
    Alpine.store('toast').mostrar(texto);
  },

  alTerminar() {
    if (!this.actual) return;
    if (this.repetir === 'cancion') {
      const inicio = this.usaRecorteAudio ? Number(this.actual.inicioAudio || 0) : 0;
      this.media.currentTime = inicio;
      this.tiempo = inicio;
      this.media.play().then(() => { this.sonando = true; }).catch(() => {});
      return;
    }
    if (this.cola.length === 0) {
      this.sonando = false;
      return;
    }
    const idx = this.cola.findIndex((c) => c.id === this.actual.id);
    if (idx >= 0 && idx + 1 < this.cola.length) {
      this.reproducir(this.cola[idx + 1], null, { mantenerCola: true, abrirPanel: this.panelAbierto });
    } else if (this.repetir === 'lista') {
      this.reproducir(this.cola[0], null, { mantenerCola: true, abrirPanel: this.panelAbierto });
    } else {
      this.sonando = false;
    }
  },

  get puedeVerVideo() {
    return Boolean(this.actual?.videoUrl);
  },

  get viendoVideo() {
    return Boolean(this.modoVideo && this.actual?.videoUrl);
  },

  get indiceActual() {
    if (!this.actual || this.cola.length === 0) return -1;
    return this.cola.findIndex((c) => c.id === this.actual.id);
  },

  get usaRecorteAudio() {
    return Boolean(
      !this.viendoVideo &&
      this.actual &&
      !this.actual.audioUrl &&
      (this.actual.inicioAudio > 0 || this.actual.finAudio > 0)
    );
  },

  get tiempoMostrado() {
    if (!this.usaRecorteAudio) return this.tiempo;
    return Math.max(0, this.tiempo - Number(this.actual.inicioAudio || 0));
  },

  get duracionMostrada() {
    if (!this.usaRecorteAudio) return this.duracion;
    const inicio = Number(this.actual.inicioAudio || 0);
    const fin = Number(this.actual.finAudio || this.duracion);
    return Math.max(0, fin - inicio);
  },

  mezclar(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  },

  async asegurarCatalogo() {
    if (this.catalogo.length > 0) return this.catalogo;
    const res = await api.canciones.listar();
    if (res.ok && Array.isArray(res.data)) this.catalogo = res.data;
    return this.catalogo;
  },

  obtenerFuente(cancion, enVideo) {
    if (enVideo && cancion.videoUrl) return cancion.videoUrl;
    if (cancion.audioUrl) return cancion.audioUrl;
    if (cancion.videoUrl) return cancion.videoUrl;
    const idx = (Number(cancion.id) || 1) % pistasDemo.length;
    return pistasDemo[idx];
  },

  sincronizarVideoPanel() {
    if (this.panelAbierto && this.viendoVideo) {
      const cont = document.getElementById('reproductor-panel-video');
      if (cont) this.montarVideo(cont);
    } else if (this.media?.parentElement?.id === 'reproductor-panel-video') {
      this.desmontarVideo();
    }
  },

  abrirPanel() {
    if (!this.actual) return;
    this.panelAbierto = true;
    this.sincronizarVideoPanel();
  },

  cerrarPanel() {
    if (!this.panelAbierto) return;
    this.panelAbierto = false;
    this.sincronizarVideoPanel();
  },

  alternarPanel() {
    if (!this.actual) return;
    this.panelAbierto = !this.panelAbierto;
    this.sincronizarVideoPanel();
  },

  mezclarColaActual() {
    if (!this.actual || this.cola.length <= 1) return;
    const otras = this.cola.filter((c) => c.id !== this.actual.id);
    this.cola = [this.actual, ...this.mezclar(otras)];
  },

  async reproducir(cancion, lista = null, opciones = {}) {
    if (!cancion) return;
    const { mantenerCola = false, abrirPanel = true } = opciones;

    if (!mantenerCola) {
      if (Array.isArray(lista) && lista.length > 0) {
        this.cola = [...lista];
        this.colaOrigen = 'Playlist';
      } else {
        const todas = await this.asegurarCatalogo();
        const otras = todas.filter((c) => c.id !== cancion.id);
        this.cola = [cancion, ...this.mezclar(otras)];
        this.colaOrigen = 'Cola aleatoria';
      }
    } else if (this.cola.length === 0) {
      const todas = await this.asegurarCatalogo();
      const otras = todas.filter((c) => c.id !== cancion.id);
      this.cola = [cancion, ...this.mezclar(otras)];
      this.colaOrigen = 'Cola aleatoria';
    }

    if (this.actual?.id !== cancion.id) {
      this.actual = cancion;
      const enVideo = Boolean(this.modoVideo && cancion.videoUrl);
      this.media.src = this.obtenerFuente(cancion, enVideo);
      this.tiempo = 0;

      const inicio = Number(cancion.inicioAudio || 0);
      if (!enVideo && !cancion.audioUrl && inicio > 0) {
        this.media.addEventListener('loadedmetadata', () => {
          this.media.currentTime = inicio;
        }, { once: true });
      }
    }

    if (abrirPanel) this.panelAbierto = true;
    this.sincronizarVideoPanel();

    try {
      await this.media.play();
      this.sonando = true;
    } catch {
      this.sonando = false;
    }
  },

  reproducirDeCola(cancion) {
    return this.reproducir(cancion, null, { mantenerCola: true, abrirPanel: this.panelAbierto });
  },

  async cambiarModo(activarVideo) {
    if (!this.actual) return;
    if (activarVideo && !this.actual.videoUrl) return;
    if (this.modoVideo === activarVideo) {
      this.sincronizarVideoPanel();
      return;
    }

    const tieneDoblePista = Boolean(this.actual.audioUrl && this.actual.videoUrl);
    this.modoVideo = activarVideo;
    this.sincronizarVideoPanel();

    if (!tieneDoblePista) {
      if (!activarVideo && this.actual.finAudio && this.tiempo >= Number(this.actual.finAudio)) {
        this.siguiente();
      }
      return;
    }

    const segundoActual = this.tiempo;
    const estabaSonando = this.sonando;
    this.media.src = this.obtenerFuente(this.actual, activarVideo);

    this.media.addEventListener('loadedmetadata', async () => {
      if (segundoActual < this.media.duration) {
        this.media.currentTime = segundoActual;
      }
      if (estabaSonando) {
        try {
          await this.media.play();
          this.sonando = true;
        } catch {
          this.sonando = false;
        }
      }
    }, { once: true });
  },

  montarVideo(contenedor) {
    if (contenedor && this.media && this.media.parentElement !== contenedor) {
      contenedor.appendChild(this.media);
    }
  },

  desmontarVideo() {
    const oculto = document.getElementById('reproductor-oculto');
    if (oculto && this.media && this.media.parentElement !== oculto) {
      oculto.appendChild(this.media);
    }
  },

  siguiente() {
    if (!this.actual || this.cola.length === 0) return;
    const idx = this.cola.findIndex((c) => c.id === this.actual.id);
    const sigIdx = idx >= 0 ? (idx + 1) % this.cola.length : 0;
    this.reproducir(this.cola[sigIdx], null, { mantenerCola: true, abrirPanel: this.panelAbierto });
  },

  anterior() {
    if (!this.actual) return;
    const inicio = this.usaRecorteAudio ? Number(this.actual.inicioAudio || 0) : 0;
    if (this.tiempo - inicio > 5) {
      this.media.currentTime = inicio;
      return;
    }
    if (this.cola.length === 0) {
      this.media.currentTime = inicio;
      return;
    }
    const idx = this.cola.findIndex((c) => c.id === this.actual.id);
    const antIdx = idx > 0 ? idx - 1 : this.cola.length - 1;
    this.reproducir(this.cola[antIdx], null, { mantenerCola: true, abrirPanel: this.panelAbierto });
  },

  alternar() {
    if (!this.actual) return;
    if (this.sonando) {
      this.media.pause();
      this.sonando = false;
    } else {
      this.media.play().then(() => { this.sonando = true; }).catch(() => {});
    }
  },

  irA(segundos) {
    if (!this.actual) return;
    const offset = this.usaRecorteAudio ? Number(this.actual.inicioAudio || 0) : 0;
    this.media.currentTime = Number(segundos) + offset;
    this.tiempo = this.media.currentTime;
  },

  // [IA] inicio ia/2026-12-19_TrashcodingUDP_atajos-y-compartir.md
  cambiarVolumen(v) {
    const val = Math.max(0, Math.min(1, Number(v)));
    this.volumen = val;
    this.media.volume = val;
    if (val > 0) {
      this.volumenPrevio = val;
      this.silenciado = false;
      this.media.muted = false;
    } else {
      this.silenciado = true;
      this.media.muted = true;
    }
  },

  alternarMute() {
    if (this.silenciado || this.volumen === 0) {
      const restaurar = this.volumenPrevio > 0 ? this.volumenPrevio : 0.8;
      this.volumen = restaurar;
      this.media.volume = restaurar;
      this.silenciado = false;
      this.media.muted = false;
    } else {
      this.volumenPrevio = this.volumen > 0 ? this.volumen : 0.8;
      this.volumen = 0;
      this.media.volume = 0;
      this.silenciado = true;
      this.media.muted = true;
    }
  },
  // [IA] fin

  formato(seg) {
    if (!seg || isNaN(seg)) return '0:00';
    const m = Math.floor(seg / 60);
    const s = Math.floor(seg % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }
});
// [IA] fin
// [IA] fin

Alpine.magic('api', () => api);
// [IA] inicio ia/2026-12-19_TrashcodingUDP_atajos-y-compartir.md
Alpine.magic('copiarEnlacePlaylist', () => (playlist) => copiarEnlacePlaylist(playlist, Alpine.store('toast')));
// [IA] fin
Object.values(import.meta.glob('./vistas/*.js', { eager: true })).forEach((m) => m.default?.(Alpine));

Alpine.start();
iniciarRouter(Alpine);
// [IA] inicio ia/2026-12-19_TrashcodingUDP_atajos-y-compartir.md
registrarAtajosReproductor(Alpine);
// [IA] fin
// [IA] fin
