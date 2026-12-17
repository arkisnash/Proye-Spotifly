# Validación, reintentar y modal de confirmación en Biblioteca

**Fecha:** 2026-12-16
**Integrante:** Benjamín Ayala (@arkisnash)
**Herramienta y modelo:** Gemini
**Archivos afectados:** src/vistas/biblioteca.html (completo)

## Objetivo
Corregir las observaciones de la Entrega 2 en la vista de Biblioteca: validación por campo al crear playlist, botón deshabilitado durante el envío, estado de error con botón Reintentar, etiquetas label asociadas con for/id y modal propio de confirmación para eliminar playlists.

## Conversación (texto completo, sin editar)

### Prompt 1
Quiero que me ayudes explicando y ayudando en la corrección paso a paso de los aspectos a mejorar de la Entrega 2 en src/vistas/biblioteca.html: agregar validación por campo, botón deshabilitado, manejo de error con Reintentar, accesibilidad en labels y modal de confirmación al eliminar.

### Respuesta 1
Se entregó y explico el código actualizado de x-data (estados creando, error, errores, playlistAEliminar, eliminando y métodos cargar, crearPlaylist, pedirConfirmacion, confirmarEliminar), el formulario con labels asociados y mensajes de error por campo, el bloque de error con botón Reintentar y el modal accesible de confirmación con role="dialog" y cierre con Escape.

## Qué se incorporó al proyecto
- Validación por campo (mínimo 2 caracteres) y botón deshabilitado al crear playlists.
- Estado de carga y error con botón Reintentar en src/vistas/biblioteca.html.
- Modal propio de confirmación para eliminar playlists.
- Asociación de todos los label con sus inputs mediante for/id.

## Verificación
Se probó en navegador creando una playlist vacía (muestra error en campo), creando una playlist válida (se agrega y muestra toast) y eliminándola mediante el modal de confirmación.
