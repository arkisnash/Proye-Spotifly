// [IA] inicio ia/2026-11-05_arkisnash_esqueleto-base.md
import Alpine from 'alpinejs';
import './css/app.css';
import { api } from './api/index.js';
import { iniciarRouter } from './router.js';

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
// Notificaciones: Alpine.store('toast').mostrar('Playlist creada')
Alpine.store('toast', {
  items: [],
  mostrar(texto) {
    const t = { id: Date.now() + Math.random(), texto };
    this.items.push(t);
    setTimeout(() => { this.items = this.items.filter((i) => i.id !== t.id); }, 3500);
  },
});

// Estado del router: vista actual, parámetro de la URL (#/cancion/3 -> '3') y texto del buscador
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
  cola: [],
  actual: null,
  sonando: false,
  modoVideo: false,
  tiempo: 0,
  duracion: 0,
  volumen: 0.8,

  init() {
    this.media = document.getElementById('reproductor-medio');
    this.media.volume = this.volumen;

    // Rescata el <video> antes de que el router reemplace <main> al cambiar de vista
    window.addEventListener('hashchange', () => this.desmontarVideo());

    this.media.addEventListener('timeupdate', () => {
      this.tiempo = this.media.currentTime;
      if (!this.modoVideo && this.actual && !this.actual.audioUrl && this.actual.finAudio) {
        if (this.tiempo >= Number(this.actual.finAudio)) {
          this.siguiente();
        }
      }
    });

    this.media.addEventListener('loadedmetadata', () => {
      this.duracion = this.media.duration || 0;
    });

    this.media.addEventListener('ended', () => {
      if (this.cola.length > 1) this.siguiente();
      else this.sonando = false;
    });
  },

  get usaRecorteAudio() {
    return Boolean(
      !this.modoVideo &&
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

  obtenerFuente(cancion, enVideo) {
    if (enVideo && cancion.videoUrl) return cancion.videoUrl;
    if (cancion.audioUrl) return cancion.audioUrl;
    if (cancion.videoUrl) return cancion.videoUrl;
    const idx = (Number(cancion.id) || 1) % pistasDemo.length;
    return pistasDemo[idx];
  },

  async asegurarCola() {
    if (this.cola.length > 0) return;
    const res = await api.canciones.listar();
    if (res.ok && Array.isArray(res.data)) this.cola = res.data;
  },

  async reproducir(cancion, lista = null) {
    if (!cancion) return;
    if (Array.isArray(lista) && lista.length > 0) this.cola = lista;
    else if (this.cola.length === 0) await this.asegurarCola();

    if (!cancion.videoUrl) this.modoVideo = false;

    if (this.actual?.id !== cancion.id) {
      this.actual = cancion;
      this.media.src = this.obtenerFuente(cancion, this.modoVideo);
      this.tiempo = 0;

      const inicio = Number(cancion.inicioAudio || 0);
      if (!this.modoVideo && !cancion.audioUrl && inicio > 0) {
        this.media.addEventListener('loadedmetadata', () => {
          this.media.currentTime = inicio;
        }, { once: true });
      }
    }

    await this.media.play();
    this.sonando = true;
  },

  async cambiarModo(activarVideo) {
    if (!this.actual || !this.actual.videoUrl) return;
    if (this.modoVideo === activarVideo) return;

    const tieneDoblePista = Boolean(this.actual.audioUrl && this.actual.videoUrl);
    this.modoVideo = activarVideo;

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
        await this.media.play();
        this.sonando = true;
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
    this.reproducir(this.cola[sigIdx]);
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
    this.reproducir(this.cola[antIdx]);
  },

  alternar() {
    if (!this.actual) return;
    if (this.sonando) {
      this.media.pause();
      this.sonando = false;
    } else {
      this.media.play();
      this.sonando = true;
    }
  },

  irA(segundos) {
    if (!this.actual) return;
    const offset = this.usaRecorteAudio ? Number(this.actual.inicioAudio || 0) : 0;
    this.media.currentTime = Number(segundos) + offset;
    this.tiempo = this.media.currentTime;
  },

  cambiarVolumen(v) {
    this.volumen = Number(v);
    this.media.volume = this.volumen;
  },

  formato(seg) {
    if (!seg || isNaN(seg)) return '0:00';
    const m = Math.floor(seg / 60);
    const s = Math.floor(seg % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }
});
// [IA] fin
// [IA] fin

// En las plantillas se usa $api (ej.: $api.canciones.listar())
Alpine.magic('api', () => api);

// Cada src/vistas/*.js puede registrar su lógica con Alpine.data (ver inicio.js)
Object.values(import.meta.glob('./vistas/*.js', { eager: true })).forEach((m) => m.default?.(Alpine));

Alpine.start();
iniciarRouter(Alpine);
// [IA] fin