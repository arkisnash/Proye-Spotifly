# Reproductor unificado de video y corte de cinemáticas (src/main.js)

**Fecha:** 2026-12-18
**Integrante:** Benjamín Ayala (@arkisnash)
**Herramienta y modelo:** Gemini
**Archivos afectados:** src/main.js (Alpine.store('reproductor'))

## Objetivo
Migrar `Alpine.store('reproductor')` en `src/main.js` desde `new Audio()` hacia el elemento `<video id="reproductor-medio">` persistente para reproducir tanto `.mp3` como `.mp4`, alternar entre **Solo música** y **Video** (`cambiarModo`, `montarVideo`, `desmontarVideo`), recortar cinemáticas mediante `inicioAudio`/`finAudio` y mantener la sincronización en canciones con audio extendido y videoclip separado.

## Conversación (texto completo, sin editar)

### Prompt 1
Solo modificando el index no esta listo no? hay q modificar el main o me equivoco?
### Respuesta 1
Sí, hay que modificar el `src/main.js`, aqui tienes el código para reemplazar `Alpine.store('reproductor')` en `src/main.js`:

```js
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
```

## Qué se incorporó al proyecto
- Reemplazo de `new Audio()` por el elemento `<video id="reproductor-medio">` compartido en `src/main.js`.
- Lógica de recorte automático de cinemáticas (`usaRecorteAudio`, `tiempoMostrado`, `duracionMostrada`) cuando se reproduce un `.mp4` en modo **Solo música**.
- Alternancia fluida entre audio y video (`cambiarModo`, `montarVideo`, `desmontarVideo`) y rescate del elemento en `hashchange` al navegar entre vistas.

## Verificación
Se ejecutó `npm run build` sin errores y se verificó que el store compila correctamente.
