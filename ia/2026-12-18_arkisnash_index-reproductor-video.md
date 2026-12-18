# Contenedor persistente de video y portada en barra inferior (index.html)

**Fecha:** 2026-12-18
**Integrante:** Benjamín Ayala (@arkisnash)
**Herramienta y modelo:** Gemini
**Archivos afectados:** index.html (footer y contenedor oculto de video)

## Objetivo
Actualizar la barra inferior del reproductor global en `index.html` para mostrar la portada de la canción actual, reflejar los tiempos efectivos (`tiempoMostrado` y `duracionMostrada`) y alojar un elemento `<video id="reproductor-medio">` oculto y persistente que permita reproducir audio y video sin interrupciones al cambiar de vista.

## Conversación (texto completo, sin editar)

### Prompt 1
Mira, se me ocurrio hacer que como en youtube music podamos elegir entre reproducir solo la cancion o reproducir el video, quiero que me ayudes con eso q es mas tecnico para poder implementar esa funcion

### Respuesta 1
Vamos a editar primero index.html, aquí tienes el código para actualizar el `<footer>` y agregar el contenedor oculto `#reproductor-oculto` en `index.html`:

```html
  <!-- [IA] inicio ia/2026-12-18_arkisnash_index-reproductor-video.md -->
  <footer x-show="$store.sesion.usuario" class="fixed inset-x-0 bottom-0 z-20 border-t border-borde bg-lateral px-6 py-3 text-sm text-texto md:pl-64">
    <div class="flex items-center justify-between gap-4">
      <!-- Izquierda: Portada y datos de la canción -->
      <div class="flex items-center gap-3 min-w-0 w-1/4">
        <div class="size-11 shrink-0 overflow-hidden rounded-lg bg-superficie border border-borde flex items-center justify-center text-acento font-bold">
          <img x-show="$store.reproductor.actual?.portada"
            :src="$store.reproductor.actual?.portada"
            :alt="$store.reproductor.actual?.titulo || ''"
            onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';"
            onload="this.style.display='block'; this.nextElementSibling.style.display='none';"
            class="size-full object-cover" />
          <span x-text="$store.reproductor.actual ? '♪' : '–'"></span>
        </div>
        <div class="min-w-0">
          <a :href="$store.reproductor.actual ? '#/cancion/' + $store.reproductor.actual.id : '#'"
            class="block font-semibold truncate text-texto hover:text-acento"
            x-text="$store.reproductor.actual?.titulo || 'Sin canción seleccionada'"></a>
          <p class="text-xs text-texto-2 truncate" x-text="$store.reproductor.actual?.artista || 'Elige una pista para reproducir'"></p>
        </div>
      </div>

      <!-- Centro: Controles y barra de progreso -->
      <div class="flex flex-col items-center flex-1 max-w-xl">
        <div class="flex items-center gap-5 mb-1">
          <button type="button" @click="$store.reproductor.anterior()" :disabled="!$store.reproductor.actual" class="text-texto-2 hover:text-texto disabled:opacity-40 cursor-pointer" title="Anterior">⏮</button>
          <button type="button" @click="$store.reproductor.alternar()"
            :disabled="!$store.reproductor.actual"
            class="size-9 rounded-full bg-texto text-fondo flex items-center justify-center font-bold disabled:opacity-40 hover:scale-105 transition cursor-pointer">
            <span x-text="$store.reproductor.sonando ? '⏸' : '▶'"></span>
          </button>
          <button type="button" @click="$store.reproductor.siguiente()" :disabled="!$store.reproductor.actual" class="text-texto-2 hover:text-texto disabled:opacity-40 cursor-pointer" title="Siguiente">⏭</button>
        </div>
        <div class="flex items-center gap-2 w-full text-xs text-texto-2">
          <span class="w-8 text-right" x-text="$store.reproductor.formato($store.reproductor.tiempoMostrado)"></span>
          <input type="range" min="0" :max="$store.reproductor.duracionMostrada || 100" :value="$store.reproductor.tiempoMostrado"
            @input="$store.reproductor.irA($event.target.value)"
            :disabled="!$store.reproductor.actual"
            class="h-1.5 flex-1 cursor-pointer accent-acento" />
          <span class="w-8" x-text="$store.reproductor.formato($store.reproductor.duracionMostrada)"></span>
        </div>
      </div>

      <!-- Derecha: Volumen -->
      <div class="hidden sm:flex items-center justify-end gap-2 w-1/4 text-texto-2">
        <span>🔊</span>
        <input type="range" min="0" max="1" step="0.05" :value="$store.reproductor.volumen"
          @input="$store.reproductor.cambiarVolumen($event.target.value)"
          class="w-24 h-1.5 cursor-pointer accent-acento" />
      </div>
    </div>
  </footer>
  <!-- [IA] fin -->

  <div class="fixed right-4 top-4 z-50 flex flex-col gap-2" role="status" aria-live="polite">
    <template x-for="t in $store.toast.items" :key="t.id">
      <div class="rounded-lg border border-campo bg-superficie px-4 py-2 shadow-lg" x-text="t.texto"></div>
    </template>
  </div>
</div>

<!-- [IA] inicio ia/2026-12-18_arkisnash_index-reproductor-video.md -->
<div id="reproductor-oculto" class="hidden">
  <video id="reproductor-medio" playsinline class="w-full h-full object-cover rounded-xl"></video>
</div>
<!-- [IA] fin -->
</body>
```

## Qué se incorporó al proyecto
- Portada dinámica con fallback (`♪`) y enlace al detalle de la canción en el `<footer>` de `index.html`.
- Barra de progreso vinculada a `tiempoMostrado` y `duracionMostrada` para reflejar el recorte de cinemáticas.
- Contenedor oculto `#reproductor-oculto` con `<video id="reproductor-medio">` para mantener la reproducción global persistente.

## Verificación
Se ejecutó `npm run build` sin errores y se verificó la estructura HTML del reproductor inferior.
