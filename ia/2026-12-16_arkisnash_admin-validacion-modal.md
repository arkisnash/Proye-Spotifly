# Validación por campo, toasts y modal de confirmación en Admin

**Fecha:** 2026-12-16
**Integrante:** Benjamín Ayala (@arkisnash)
**Herramienta y modelo:** Gemini
**Archivos afectados:** src/vistas/admin.html (completo)

## Objetivo
Corregir las observaciones de la Entrega 2 en el panel de administración: agregar validación por campo (título, artista, año y duración), deshabilitar el botón mientras se envía, asociar todos los labels con for/id y reemplazar alert/confirm por toasts y un modal de confirmación.

## Conversación (texto completo, sin editar)

### Prompt 1
Necesito corregir los problemas que me marcaron en la Entrega 2 dentro de `src/vistas/admin.html`. Quiero agregar validación por campo (título, artista, año y duración), deshabilitar el botón mientras se guarda la canción, asociar cada label con su input usando for/id y cambiar los alert() y confirm() por toasts y un modal propio de confirmación para eliminar canciones.

### Respuesta 1
Aquí tienes los bloques para actualizar `src/vistas/admin.html`:

```html
<section class="p-6 max-w-5xl mx-auto" x-data="{
  canciones: [],
  generos: [],
  cargando: true,
  enviando: false,
  error: '',
  errores: {},
  titulo: '',
  artista: '',
  album: '',
  anio: 2026,
  duracionInput: '3.00',
  generoId: '',
  cancionAEliminar: null,
  eliminando: false,

  async init() {
    await this.cargar();
  },

  async cargar() {
    this.cargando = true;
    this.error = '';
    const [resC, resG] = await Promise.all([
      this.$api.canciones.listar(),
      this.$api.generos.listar()
    ]);
    if (resC.ok && resG.ok) {
      this.canciones = resC.data;
      this.generos = resG.data;
      if (this.generos.length > 0 && !this.generoId) {
        this.generoId = this.generos[0].id;
      }
    } else {
      this.error = resC.error || resG.error || 'No se pudo cargar la información.';
    }
    this.cargando = false;
  },

  validar() {
    this.errores = {};
    if (!this.titulo.trim()) this.errores.titulo = 'El título es obligatorio.';
    if (!this.artista.trim()) this.errores.artista = 'El artista es obligatorio.';
    const anioNum = Number(this.anio);
    if (!anioNum || anioNum < 1900 || anioNum > 2030) {
      this.errores.anio = 'Ingresa un año válido (1900 - 2030).';
    }
    if (!/^\d+(\.\d{1,2})?$/.test(String(this.duracionInput).trim())) {
      this.errores.duracion = 'Usa formato min.seg (ej. 3.15).';
    }
    return Object.keys(this.errores).length === 0;
  },

  async crear() {
    if (!this.validar()) return;
    this.enviando = true;
    try {
      const partes = String(this.duracionInput).split('.');
      const minutos = parseInt(partes[0], 10) || 0;
      const segundos = parseInt((partes[1] || '0').padEnd(2, '0'), 10) || 0;
      const duracionSegundos = (minutos * 60) + segundos;

      const res = await this.$api.canciones.crear({
        titulo: this.titulo.trim(),
        artista: this.artista.trim(),
        album: this.album.trim(),
        anio: Number(this.anio),
        duracion: duracionSegundos,
        generoId: Number(this.generoId)
      });

      if (res.ok) {
        this.titulo = '';
        this.artista = '';
        this.album = '';
        this.duracionInput = '3.00';
        this.$store.toast.mostrar('Canción agregada al catálogo');
        await this.cargar();
      } else {
        if (res.errores) this.errores = res.errores;
        this.$store.toast.mostrar(res.error || 'No se pudo guardar la canción');
      }
    } finally {
      this.enviando = false;
    }
  },

  pedirConfirmacion(cancion) {
    this.cancionAEliminar = cancion;
  },

  async confirmarEliminar() {
    if (!this.cancionAEliminar) return;
    this.eliminando = true;
    try {
      const res = await this.$api.canciones.eliminar(this.cancionAEliminar.id);
      if (res.ok) {
        this.$store.toast.mostrar('Canción eliminada del sistema');
        this.cancionAEliminar = null;
        await this.cargar();
      } else {
        this.$store.toast.mostrar(res.error || 'No se pudo eliminar la canción');
      }
    } finally {
      this.eliminando = false;
    }
  }
}">
```

```html
  <!-- Modal de confirmación para eliminar canción -->
  <div x-show="cancionAEliminar" x-cloak
    @keydown.escape.window="cancionAEliminar = null"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    role="dialog" aria-modal="true" aria-labelledby="modal-admin-eliminar-titulo">
    <div @click.outside="cancionAEliminar = null"
      class="w-full max-w-sm rounded-2xl border border-borde bg-superficie p-6 shadow-2xl">
      <h2 id="modal-admin-eliminar-titulo" class="text-lg font-bold text-texto">Eliminar canción</h2>
      <p class="mt-2 text-sm text-texto-2">
        ¿Seguro que deseas eliminar <strong class="text-texto" x-text="cancionAEliminar?.titulo"></strong> del catálogo?
      </p>
      <div class="mt-5 flex justify-end gap-2">
        <button type="button" @click="cancionAEliminar = null" :disabled="eliminando"
          class="rounded-lg border border-borde bg-fondo px-4 py-2 text-xs font-medium text-texto hover:border-acento cursor-pointer">
          Cancelar
        </button>
        <button type="button" @click="confirmarEliminar()" :disabled="eliminando"
          class="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer">
          <span x-text="eliminando ? 'Eliminando...' : 'Sí, eliminar'"></span>
        </button>
      </div>
    </div>
  </div>
```

## Qué se incorporó al proyecto
- Validación por campo y deshabilitación del botón de envío en `src/vistas/admin.html`.
- Asociación de todos los `label` con sus `input` mediante `for`/`id`.
- Reemplazo de `alert()` y `confirm()` por `$store.toast.mostrar()` y modal propio de confirmación.

## Verificación
Se probó el formulario de administración con campos vacíos (muestra errores por campo), agregando una canción válida (muestra toast y actualiza la tabla) y eliminando una canción mediante el modal.