// [IA] inicio ia/2026-12-19_TrashcodingUDP_comentarios-canciones.md
import { api } from '../api/index.js';

export default (Alpine) => {
  Alpine.data('detalleCancion', () => ({
    cancion: null,
    cargando: true,
    error: '',

    comentarios: [],
    cargandoComentarios: false,
    errorComentarios: '',
    ordenComentarios: 'recientes',

    nuevoComentario: '',
    mostrarAccionesComposer: false,
    enviandoComentario: false,

    respondiendoA: null,
    textoRespuesta: '',
    mencionRespuesta: '',
    enviandoRespuesta: false,
    respuestasAbiertas: {},

    editandoId: null,
    textoEdit: '',
    guardandoEdit: false,

    comentarioAEliminar: null,
    eliminandoComentario: false,

    async init() {
      await this.cargar();
    },

    get totalComentarios() {
      return this.comentarios.reduce(
        (acc, c) => acc + 1 + (Array.isArray(c.respuestas) ? c.respuestas.length : 0),
        0
      );
    },

    get inicialUsuario() {
      const nombre = Alpine.store('sesion').usuario?.nombre || 'U';
      return nombre.trim().charAt(0).toUpperCase() || 'U';
    },

    inicialAutor(nombre) {
      return String(nombre || 'U').trim().charAt(0).toUpperCase() || 'U';
    },

    puedeGestionar(comentario) {
      const u = Alpine.store('sesion').usuario;
      return Boolean(u && comentario && (comentario.usuarioId === u.id || u.rol === 'admin'));
    },

    async cargar() {
      this.cargando = true;
      this.error = '';
      const id = window.location.hash.split('/')[2];
      const res = await api.canciones.obtener(id);
      if (res.ok) {
        this.cancion = res.data;
        await this.cargarComentarios();
      } else {
        this.error = res.error || 'No se encontró la canción.';
      }
      this.cargando = false;
    },

    async cargarComentarios() {
      if (!this.cancion?.id) return;
      this.cargandoComentarios = true;
      this.errorComentarios = '';
      const res = await api.comentarios.listar({
        cancionId: this.cancion.id,
        orden: this.ordenComentarios,
      });
      if (res.ok && Array.isArray(res.data)) {
        this.comentarios = res.data;
      } else {
        this.errorComentarios = res.error || 'No se pudieron cargar los comentarios.';
      }
      this.cargandoComentarios = false;
    },

    async cambiarOrden(orden) {
      if (this.ordenComentarios === orden) return;
      this.ordenComentarios = orden;
      await this.cargarComentarios();
    },

    cancelarComposer() {
      this.nuevoComentario = '';
      this.mostrarAccionesComposer = false;
    },

    async publicarComentario() {
      const texto = this.nuevoComentario.trim();
      if (!texto || !this.cancion?.id || this.enviandoComentario) return;

      this.enviandoComentario = true;
      try {
        const res = await api.comentarios.crear({
          cancionId: this.cancion.id,
          texto,
        });
        if (res.ok) {
          this.comentarios.unshift(res.data);
          this.nuevoComentario = '';
          this.mostrarAccionesComposer = false;
          Alpine.store('toast').mostrar('Comentario publicado');
        } else {
          Alpine.store('toast').mostrar(res.errores?.texto || res.error || 'No se pudo publicar el comentario');
        }
      } finally {
        this.enviandoComentario = false;
      }
    },

    abrirRespuesta(comentarioRaiz, destino = comentarioRaiz) {
      if (this.respondiendoA === comentarioRaiz.id && this.mencionRespuesta === (destino.autor?.nombre || '')) {
        this.cancelarRespuesta();
        return;
      }
      this.editandoId = null;
      this.respondiendoA = comentarioRaiz.id;
      this.mencionRespuesta = destino.autor?.nombre || 'Usuario';
      this.textoRespuesta = '';
    },

    cancelarRespuesta() {
      this.respondiendoA = null;
      this.textoRespuesta = '';
      this.mencionRespuesta = '';
    },

    async enviarRespuesta(comentarioRaiz) {
      const texto = this.textoRespuesta.trim();
      if (!texto || !this.cancion?.id || this.enviandoRespuesta) return;

      this.enviandoRespuesta = true;
      try {
        const res = await api.comentarios.crear({
          cancionId: this.cancion.id,
          comentarioPadreId: comentarioRaiz.id,
          texto,
        });
        if (res.ok) {
          if (!Array.isArray(comentarioRaiz.respuestas)) comentarioRaiz.respuestas = [];
          comentarioRaiz.respuestas.push(res.data);
          this.respuestasAbiertas[comentarioRaiz.id] = true;
          this.cancelarRespuesta();
          Alpine.store('toast').mostrar('Respuesta publicada');
        } else {
          Alpine.store('toast').mostrar(res.errores?.texto || res.error || 'No se pudo publicar la respuesta');
        }
      } finally {
        this.enviandoRespuesta = false;
      }
    },

    alternarRespuestas(comentarioId) {
      this.respuestasAbiertas[comentarioId] = !this.respuestasAbiertas[comentarioId];
    },

    iniciarEdicion(comentario) {
      this.cancelarRespuesta();
      this.editandoId = comentario.id;
      this.textoEdit = comentario.texto;
    },

    cancelarEdicion() {
      this.editandoId = null;
      this.textoEdit = '';
    },

    async guardarEdicion(comentario) {
      const texto = this.textoEdit.trim();
      if (!texto || this.guardandoEdit) return;

      this.guardandoEdit = true;
      try {
        const res = await api.comentarios.actualizar(comentario.id, { texto });
        if (res.ok) {
          comentario.texto = res.data.texto;
          comentario.editado = true;
          comentario.updatedAt = res.data.updatedAt;
          this.cancelarEdicion();
          Alpine.store('toast').mostrar('Comentario actualizado');
        } else {
          Alpine.store('toast').mostrar(res.errores?.texto || res.error || 'No se pudo actualizar el comentario');
        }
      } finally {
        this.guardandoEdit = false;
      }
    },

    async alternarLike(comentario) {
      const res = await api.comentarios.alternarLike(comentario.id);
      if (res.ok && res.data) {
        comentario.cantidadLikes = res.data.cantidadLikes;
        comentario.meGusta = res.data.meGusta;
      } else {
        Alpine.store('toast').mostrar(res.error || 'No se pudo actualizar el me gusta');
      }
    },

    pedirEliminar(comentario) {
      this.comentarioAEliminar = comentario;
    },

    async confirmarEliminar() {
      if (!this.comentarioAEliminar || this.eliminandoComentario) return;
      this.eliminandoComentario = true;
      try {
        const target = this.comentarioAEliminar;
        const res = await api.comentarios.eliminar(target.id);
        if (res.ok) {
          if (target.comentarioPadreId) {
            const padre = this.comentarios.find((c) => c.id === target.comentarioPadreId);
            if (padre && Array.isArray(padre.respuestas)) {
              padre.respuestas = padre.respuestas.filter((r) => r.id !== target.id);
            }
          } else {
            this.comentarios = this.comentarios.filter((c) => c.id !== target.id);
          }
          this.comentarioAEliminar = null;
          Alpine.store('toast').mostrar('Comentario eliminado');
        } else {
          Alpine.store('toast').mostrar(res.error || 'No se pudo eliminar el comentario');
        }
      } finally {
        this.eliminandoComentario = false;
      }
    },

    tiempoRelativo(fechaIso) {
      if (!fechaIso) return '';
      const diffSeg = Math.max(0, Math.floor((Date.now() - new Date(fechaIso).getTime()) / 1000));
      if (diffSeg < 45) return 'hace un momento';
      const min = Math.floor(diffSeg / 60);
      if (min < 60) return `hace ${min} min`;
      const horas = Math.floor(min / 60);
      if (horas < 24) return `hace ${horas} h`;
      const dias = Math.floor(horas / 24);
      if (dias < 30) return dias === 1 ? 'hace 1 día' : `hace ${dias} días`;
      return new Date(fechaIso).toLocaleDateString('es-CL', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    },
  }));
};
// [IA] fin
