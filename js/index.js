const taskManager = new TaskManager();
let tareaIdAEliminar = null; // Almacena temporalmente el ID de la tarea pendiente por confirmar
let tareaIdEnEdicion = null;

// Ocultar alerta de error y resetear formulario al cerrar o cancelar modal
function limpiarModal() {
  const alertError = document.querySelector('#alertError');
  const formNuevaTarea = document.querySelector('#formNuevaTarea');
  const tituloModal = document.querySelector('#modalFormularioTareaLabel');
  const botonGuardar = document.querySelector('#btnGuardarTarea');
  if (alertError) alertError.classList.add('d-none');
  if (formNuevaTarea) formNuevaTarea.reset();
  if (tituloModal) tituloModal.textContent = 'Nueva Tarea';
  if (botonGuardar) botonGuardar.textContent = 'Guardar Tarea';
  tareaIdEnEdicion = null;
}

function normalizarValor(valor) {
  return String(valor || '').trim().toLocaleLowerCase('es-CO').replace(/[\s_]+/g, '-');
}

function normalizarEstado(estado) {
  const estadoNormalizado = normalizarValor(estado);
  const equivalencias = {
    pending: 'pendiente',
    'in-progress': 'en-proceso',
    done: 'completada'
  };
  return equivalencias[estadoNormalizado] || estadoNormalizado;
}

function fechaParaInput(fecha) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return fecha;
  }

  const partes = String(fecha || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!partes) {
    return '';
  }

  return `${partes[3]}-${partes[2].padStart(2, '0')}-${partes[1].padStart(2, '0')}`;
}

function fechaLocalISO(fecha) {
  const yyyy = fecha.getFullYear();
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  const dd = String(fecha.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function mostrarFecha(fecha) {
  const fechaISO = fechaParaInput(fecha);
  if (!fechaISO) {
    return fecha || '';
  }

  const fechaLocal = new Date(`${fechaISO}T00:00:00`);
  return new Intl.DateTimeFormat('es-CO').format(fechaLocal);
}

function escaparHTML(valor) {
  return String(valor).replace(/[&<>"']/g, function (caracter) {
    const caracteresHTML = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return caracteresHTML[caracter];
  });
}

// Función para validar las entradas
function validFormFieldInput(data, fechaOriginal = '') {
  const { titulo, estado, fecha, prioridad } = data;
  if (
    !titulo || titulo.trim() === '' ||
    !estado || estado.trim() === '' ||
    !fecha || fecha.trim() === '' ||
    !prioridad || prioridad.trim() === ''
  ) {
    return false;
  }

  const fechaISO = fechaParaInput(fecha);
  if (!fechaISO) {
    return false;
  }

  const fechaSeleccionada = new Date(`${fechaISO}T00:00:00`);
  const inicioHoy = new Date();
  inicioHoy.setHours(0, 0, 0, 0);
  const fechaOriginalISO = fechaParaInput(fechaOriginal);
  if (fechaSeleccionada < inicioHoy && fechaISO !== fechaOriginalISO) {
    return false;
  }
  return true;
}

// #region radio
function inicializarReproductorRadio() {
  const audio = document.querySelector('#radioAudio');
  const botonReproducir = document.querySelector('#radioPlayPause');
  const botonSilenciar = document.querySelector('#radioMute');
  const tituloCancion = document.querySelector('#radioTrackTitle');
  const artistaCancion = document.querySelector('#radioTrackArtist');
  const imagenCancion = document.querySelector('#radioTrackImage');
  const estadoRadio = document.querySelector('#radioStatus');

  if (!audio || !botonReproducir || !botonSilenciar || !tituloCancion || !artistaCancion || !estadoRadio || !imagenCancion) {
    return;
  }

  const urlStream = 'https://panel.gozarterdp.com/listen/gozarte_radio/radio.mp3';
  const urlNowPlaying = 'https://panel.gozarterdp.com/api/nowplaying/gozarte_radio';
  const imagenPredeterminada = imagenCancion.src;
  let reproduciendo = false;
  let conectando = false;
  let intentoReproduccion = 0;
  let temporizadorMetadatos = null;
  let consultaMetadatos = null;

  imagenCancion.addEventListener('error', function () {
    if (imagenCancion.src !== imagenPredeterminada) {
      imagenCancion.src = imagenPredeterminada;
    }
  });

  function detenerActualizaciones() {
    if (temporizadorMetadatos !== null) {
      window.clearInterval(temporizadorMetadatos);
      temporizadorMetadatos = null;
    }

    if (consultaMetadatos) {
      consultaMetadatos.abort();
      consultaMetadatos = null;
    }
  }

  async function actualizarCancion() {
    if (!reproduciendo || consultaMetadatos) return;

    const controller = new AbortController();
    consultaMetadatos = controller;

    try {
      const response = await fetch(urlNowPlaying, {
        signal: controller.signal,
        cache: 'no-store'
      });

      if (!response.ok) {
        throw new Error(`Error HTTP ${response.status}`);
      }

      const data = await response.json();
      if (!reproduciendo || controller.signal.aborted) return;

      const song = data.now_playing?.song;
      if (!data.is_online || !song) {
        tituloCancion.textContent = 'Emisora fuera de línea';
        artistaCancion.textContent = 'No hay información de reproducción disponible';
        imagenCancion.alt = 'Emisora fuera de línea';
        imagenCancion.src = imagenPredeterminada;
        estadoRadio.textContent = 'La emisora no está transmitiendo.';
        return;
      }

      tituloCancion.textContent = song.title || song.text || 'Canción desconocida';
      artistaCancion.textContent = song.artist || data.station?.name || 'GozarteRDP';
      imagenCancion.alt = `Carátula de ${song.title || 'la canción actual'}`;
      imagenCancion.src = song.art || data.station?.art || imagenPredeterminada;
      estadoRadio.textContent = 'Radio activa; información de la canción actualizada.';
    } catch (error) {
      if (controller.signal.aborted || error.name === 'AbortError') return;

      console.error('No se pudo consultar la canción actual de GozaRterDP:', error);
      if (reproduciendo) {
        estadoRadio.textContent = 'Radio activa; no se pudo actualizar la información de la canción.';
      }
    } finally {
      if (consultaMetadatos === controller) {
        consultaMetadatos = null;
      }
    }
  }

  function pausarRadio() {
    intentoReproduccion++;
    conectando = false;
    reproduciendo = false;
    detenerActualizaciones();

    audio.pause();
    audio.removeAttribute('src');
    audio.load();

    botonReproducir.textContent = 'Reproducir';
    botonReproducir.setAttribute('aria-label', 'Reproducir radio');
    estadoRadio.textContent = 'Radio en pausa; pista de audio y consultas detenidas.';
  }

  async function reproducirRadio() {
    if (conectando || reproduciendo) {
      pausarRadio();
      return;
    }

    const intentoActual = ++intentoReproduccion;
    conectando = true;
    botonReproducir.textContent = 'Cancelar';
    botonReproducir.setAttribute('aria-label', 'Cancelar conexión');
    estadoRadio.textContent = 'Conectando con la emisora...';

    try {
      audio.src = urlStream;
      await audio.play();
      if (intentoActual !== intentoReproduccion) return;

      conectando = false;
      reproduciendo = true;
      botonReproducir.textContent = 'Pausar';
      botonReproducir.setAttribute('aria-label', 'Pausar radio');
      estadoRadio.textContent = 'Radio reproduciéndose.';

      void actualizarCancion();
      temporizadorMetadatos = window.setInterval(() => {
        void actualizarCancion();
      }, 20000);
    } catch (error) {
      if (intentoActual !== intentoReproduccion) return;

      conectando = false;
      reproduciendo = false;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      botonReproducir.textContent = 'Reproducir';
      botonReproducir.setAttribute('aria-label', 'Reproducir radio');
      estadoRadio.textContent = 'No se pudo iniciar la radio. Inténtalo de nuevo.';
      console.error('No se pudo iniciar la radio de GozaRterDP:', error);
    }
  }

  botonReproducir.addEventListener('click', reproducirRadio);
  botonSilenciar.addEventListener('click', function () {
    audio.muted = !audio.muted;
    botonSilenciar.textContent = audio.muted ? 'Activar sonido' : 'Silenciar';
    botonSilenciar.setAttribute('aria-label', audio.muted ? 'Activar sonido de la radio' : 'Silenciar radio');
    botonSilenciar.setAttribute('aria-pressed', String(audio.muted));
  });
}
// #endregion

// #region versiculo-del-dia
function inicializarVersiculoDelDia() {
  const versiculoTexto = document.querySelector('#versiculoTexto');
  const versiculoReferencia = document.querySelector('#versiculoReferencia');
  const versiculoEnlace = document.querySelector('#versiculoEnlace');
  const modalImg = document.querySelector('#modalVersiculoImg');
  const modalTexto = document.querySelector('#modalVersiculoTexto');
  const modalReferencia = document.querySelector('#modalVersiculoReferencia');
  const modalBadge = document.querySelector('#modalVersiculoBadge');
  const modalLeer = document.querySelector('#modalVersiculoLeer');
  const modalEstado = document.querySelector('#modalVersiculoEstado');
  const btnDescargar = document.querySelector('#btnDescargarVersiculoImg');

  if (!versiculoTexto || !versiculoReferencia || !versiculoEnlace) return;

  const apiBaseUrl = window.FOCUSDAY_API_BASE_URL;
  const VERSICULO_API_URL = apiBaseUrl
    ? `${apiBaseUrl.replace(/\/+$/, '')}/api/verse-of-the-day`
    : '';
  let downloadUrlActual = '';
  let extensionDescarga = 'jpg';

  function mostrarEstadoModal(mensaje) {
    if (!modalEstado) return;
    modalEstado.textContent = mensaje || '';
    modalEstado.classList.toggle('d-none', !mensaje);
  }

  function renderizarVersiculo(data) {
    if (!data) return;

    const referencia = data.reference || '';
    const version = data.version ? ` · ${data.version}` : '';
    const texto = data.text ? `"${String(data.text).replace(/^"+|"+$/g, '')}"` : '';
    const urlLectura = data.readMoreUrl || 'https://www.bible.com/es/verse-of-the-day';

    if (texto) {
      versiculoTexto.textContent = texto;
      versiculoTexto.title = referencia ? `${texto} (${referencia})` : texto;
      if (modalTexto) modalTexto.textContent = texto;
    }

    if (referencia) {
      versiculoReferencia.textContent = referencia;
      if (modalReferencia) modalReferencia.textContent = `${referencia}${version}`;
      if (modalBadge) modalBadge.textContent = `${referencia}${version}`;
    }

    versiculoEnlace.href = urlLectura;
    if (modalLeer) modalLeer.href = urlLectura;

    if (modalImg && data.imageUrl) {
      modalImg.src = data.imageUrl;
      modalImg.alt = `Imagen del versículo del día: ${referencia || 'FocusDay'}`;
    }

    const urlImagen = data.downloadUrl || data.imageUrl || '';
    if (downloadUrlActual.startsWith('blob:')) {
      URL.revokeObjectURL(downloadUrlActual);
    }
    downloadUrlActual = '';
    if (btnDescargar) btnDescargar.disabled = true;

    if (urlImagen) {
      prepararImagenDescargable(urlImagen);
    } else {
      mostrarEstadoModal('La imagen diaria no está disponible.');
    }
  }

  async function prepararImagenDescargable(urlImagen) {
    mostrarEstadoModal('Preparando la imagen para descargar...');

    try {
      const response = await fetch(urlImagen);
      if (!response.ok) {
        throw new Error(`Error HTTP ${response.status}`);
      }

      const imagen = await response.blob();
      const extensionesPorTipo = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/gif': 'gif'
      };
      const extension = extensionesPorTipo[imagen.type.toLowerCase()];
      if (!imagen.size || !extension) {
        throw new Error('El servidor no devolvió un archivo de imagen válido.');
      }

      downloadUrlActual = URL.createObjectURL(imagen);
      extensionDescarga = extension;
      if (btnDescargar) btnDescargar.disabled = false;
      mostrarEstadoModal('');
    } catch (error) {
      console.error('No se pudo preparar la descarga de la imagen:', error);
      if (btnDescargar) btnDescargar.disabled = true;
      mostrarEstadoModal('No se pudo preparar la imagen para descargar.');
    }
  }

  function mostrarErrorVersiculo(mensaje) {
    const textoError = 'No se pudo cargar el versículo del día.';
    const urlLectura = 'https://www.bible.com/es/verse-of-the-day';

    versiculoTexto.textContent = textoError;
    versiculoReferencia.textContent = '';
    versiculoEnlace.href = urlLectura;
    if (modalTexto) modalTexto.textContent = textoError;
    if (modalReferencia) modalReferencia.textContent = '';
    if (modalBadge) modalBadge.textContent = '';
    if (modalLeer) modalLeer.href = urlLectura;
    if (downloadUrlActual.startsWith('blob:')) {
      URL.revokeObjectURL(downloadUrlActual);
    }
    downloadUrlActual = '';
    if (btnDescargar) btnDescargar.disabled = true;
    mostrarEstadoModal(mensaje);
  }

  if (btnDescargar) {
    btnDescargar.disabled = true;
    btnDescargar.addEventListener('click', function () {
      if (!downloadUrlActual || btnDescargar.disabled) return;

      btnDescargar.disabled = true;
      const enlace = document.createElement('a');
      enlace.href = downloadUrlActual;
      enlace.download = `versiculo-del-dia.${extensionDescarga}`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.setTimeout(() => {
        btnDescargar.disabled = !downloadUrlActual;
      }, 1000);
      mostrarEstadoModal('La descarga de la imagen comenzó.');
    });
  }

  if (!VERSICULO_API_URL) {
    mostrarErrorVersiculo('No se ha configurado la URL del backend.');
    return;
  }

  fetch(VERSICULO_API_URL, { cache: 'no-cache' })
    .then((response) => {
      if (!response.ok) throw new Error(`Error HTTP ${response.status}`);
      return response.json();
    })
    .then(renderizarVersiculo)
    .catch((error) => {
      console.warn('No se pudo obtener el versículo del día desde el backend:', error);
      mostrarErrorVersiculo('No se pudo cargar el versículo desde el backend.');
    });
}
// #endregion

function pintarTarea(data) {
  const { id, titulo, estado, descripcion, fecha, prioridad } = data;
  const contenedorTareas = document.querySelector('#contenedorTareas');
  if (!contenedorTareas) return;

  const estadoLower = normalizarEstado(estado);
  const prioridadLower = normalizarValor(prioridad);
  const esCompletada = estadoLower === 'completada';

  const bgEstado = esCompletada ? 'success' : estadoLower === 'en-proceso' ? 'primary' : 'danger';
  const bgPrioridad = prioridadLower === 'alta' ? 'danger' : prioridadLower === 'media' ? 'warning' : 'success';

  const etiquetasEstado = {
    pendiente: 'Pendiente',
    'en-proceso': 'En proceso',
    completada: 'Completada'
  };
  const estadoTexto = etiquetasEstado[estadoLower] || estado;
  const prioridadTexto = prioridadLower.charAt(0).toUpperCase() + prioridadLower.slice(1);
  const tituloSeguro = escaparHTML(titulo);
  const estadoSeguro = escaparHTML(estadoTexto);
  const prioridadSegura = escaparHTML(prioridadTexto);
  const descripcionSegura = escaparHTML(descripcion || '');
  const fechaSegura = escaparHTML(mostrarFecha(fecha));

  const tarea = document.createElement('div');
  tarea.className = 'col';
  tarea.dataset.taskId = id;

  // Sin stopPropagation() en delete-button para que funcione la delegación de eventos
  tarea.innerHTML = `
  <article class="card h-100 p-3 border-2 border-dark task-card">
    <div class="d-flex justify-content-between align-items-center mb-2">
      <span class="badge bg-${bgEstado} text-white border badge-estado" title="Clic para cambiar estado">${estadoSeguro}</span>
      <div class="form-check form-switch">
        <input class="form-check-input switch-tarea-estado done-button" type="checkbox" role="switch" ${esCompletada ? 'checked' : ''} title="Marcar como completada">
      </div>
    </div>

    <div data-bs-toggle="modal" data-bs-target="#modalDetalleTarea">
      <h2 class="h6 fw-bold text-truncate-title" title="${tituloSeguro}">${tituloSeguro}</h2>
      <p class="card-text small text-muted text-truncate-description">${descripcionSegura}</p>
      <span class="small text-muted">${fechaSegura}</span>
    </div>
    <div class="mt-auto pt-2 border-top d-flex justify-content-between align-items-center">
      <span class="badge bg-${bgPrioridad} text-white">${prioridadSegura}</span>
      <button type="button" class="btn border-0 edit-button bte" title="Editar tarea">Editar</button>
      <button type="button" class="btn border-0 delete-button bte" title="Eliminar tarea">Eliminar</button>
    </div>
  </article>
  `;

  if (esCompletada) {
    actualizarEstadoTarea(tarea, true);
  }

  contenedorTareas.appendChild(tarea);
}

// Función toggle para alternar entre Pendiente / Completada
function actualizarEstadoTarea(colElemento, estaCompletada) {
  const card = colElemento.querySelector('.card');
  const badgeEstado = colElemento.querySelector('.badge-estado');
  const titulo = colElemento.querySelector('h2');
  const descripcion = colElemento.querySelector('p.card-text');

  if (!card || !badgeEstado || !titulo) return;

  if (estaCompletada) {
    badgeEstado.textContent = 'Completada';
    badgeEstado.className = 'badge bg-success text-white border badge-estado';
    card.classList.add('bg-light', 'opacity-75');
    titulo.classList.add('text-decoration-line-through', 'text-muted');
    if (descripcion) descripcion.classList.add('text-decoration-line-through', 'text-muted');
  } else {
    badgeEstado.textContent = 'Pendiente';
    badgeEstado.className = 'badge bg-danger text-white border badge-estado';
    card.classList.remove('bg-light', 'opacity-75');
    titulo.classList.remove('text-decoration-line-through', 'text-muted');
    if (descripcion) descripcion.classList.remove('text-decoration-line-through', 'text-muted');
  }
}

// Función para actualizar los datos dentro de la modal de detalle
function cargarDetalleModal(colElemento) {
  const modalDetalleTarea = document.querySelector('#modalDetalleTarea');
  const badgeEstado = colElemento.querySelector('.badge-estado');
  const badgePrioridad = colElemento.querySelector('.badge-prioridad') || colElemento.querySelectorAll('.badge')[1];
  const titulo = colElemento.querySelector('h2');
  const descripcion = colElemento.querySelector('p.card-text');
  const fecha = colElemento.querySelector('span.small.text-muted');

  const detalleEstado = document.querySelector('#detalleEstado');
  const detallePrioridad = document.querySelector('#detallePrioridad');
  const detalleTitulo = document.querySelector('#detalleTitulo');
  const detalleDescripcion = document.querySelector('#detalleDescripcion');
  const detalleFecha = document.querySelector('#detalleFecha');

  // Guardamos el ID de la tarea abierta en la modal de detalle
  if (modalDetalleTarea && colElemento.dataset.taskId) {
    modalDetalleTarea.dataset.taskId = colElemento.dataset.taskId;
  }

  if (detalleEstado && badgeEstado) {
    detalleEstado.textContent = badgeEstado.textContent;
    detalleEstado.className = badgeEstado.className;
  }
  if (detallePrioridad && badgePrioridad) {
    detallePrioridad.textContent = badgePrioridad.textContent;
    detallePrioridad.className = badgePrioridad.className;
  }
  if (detalleTitulo && titulo) detalleTitulo.textContent = titulo.textContent;
  if (detalleDescripcion && descripcion) detalleDescripcion.textContent = descripcion.textContent;
  if (detalleFecha && fecha) detalleFecha.textContent = fecha.textContent;
}

document.addEventListener('DOMContentLoaded', function () {
  const formNuevaTarea = document.querySelector('#formNuevaTarea');
  const alertError = document.querySelector('#alertError');
  const mensajeValidacionTarea = alertError ? alertError.textContent : '';
  const modalFormulario = document.querySelector('#modalFormularioTarea');
  const modalDetalleTarea = document.querySelector('#modalDetalleTarea');
  const toastExito = document.querySelector('#toastExito');
  const modalConfirmarEliminar = document.querySelector('#modalConfirmarEliminar');
  const btnConfirmarEliminar = document.querySelector('#btnConfirmarEliminar');
  const btnEliminarTareaModal = document.querySelector('#btnEliminarTareaModal');
  const btnCancelar = document.querySelector('#btnCancelar');
  const inputFechaFin = document.querySelector('#fechafin');
  const contenedorTareas = document.querySelector('#contenedorTareas');
  const reloj = document.querySelector('#clock');
  const botonCambiarTema = document.querySelector('#themeToggle');
  const inputBusqueda = document.querySelector('#inputBusqueda');
  const formBusquedaTareas = document.querySelector('#formBusquedaTareas');
  const filterStatus = document.querySelector('#filterStatus');
  const filterPriority = document.querySelector('#filterPriority');
  const mensajeSinTareas = document.querySelector('#mensajeSinTareas');
  const estadoApiTareas = document.querySelector('#estadoApiTareas');
  const botonLimpiarFiltros = document.querySelector('#btnTodasTareas');
  const appNavigation = document.querySelector('#appNavigation');
  const botonesNavegacion = document.querySelectorAll('.app-nav-link');
  const vistas = document.querySelectorAll('.app-view');
  const progressSummary = document.querySelector('#progressSummary');
  const progressBar = document.querySelector('#progressBar');
  const progressBreakdown = document.querySelector('#progressBreakdown');
  const quickNotes = document.querySelector('#quickNotes');
  const notesSaveStatus = document.querySelector('#notesSaveStatus');
  const botonVaciarNotas = document.querySelector('#btnClearQuickNotes');
  const calendarGrid = document.querySelector('#calendarGrid');
  const calendarMonthHeading = document.querySelector('#calendarMonthHeading');
  const calendarSelectedDateHeading = document.querySelector('#calendarSelectedDateHeading');
  const calendarTasksForDate = document.querySelector('#calendarTasksForDate');
  const calendarNoTasksMessage = document.querySelector('#calendarNoTasksMessage');
  const calendarPrevMonth = document.querySelector('#calendarPrevMonth');
  const calendarNextMonth = document.querySelector('#calendarNextMonth');
  const calendarToday = document.querySelector('#calendarToday');
  const hoyCalendario = new Date();
  let fechaSeleccionada = fechaLocalISO(hoyCalendario);
  let mesVisible = new Date(hoyCalendario.getFullYear(), hoyCalendario.getMonth(), 1);

  function mostrarEstadoApiTareas(mensaje, esError = false) {
    if (!estadoApiTareas) return;
    estadoApiTareas.textContent = mensaje;
    estadoApiTareas.classList.toggle('d-none', !mensaje);
    estadoApiTareas.classList.toggle('text-danger', esError);
    estadoApiTareas.classList.toggle('text-muted', !esError);
  }

  function renderizarCalendario() {
    if (!calendarGrid || !calendarMonthHeading || !calendarSelectedDateHeading ||
        !calendarTasksForDate || !calendarNoTasksMessage) {
      return;
    }

    const anio = mesVisible.getFullYear();
    const mes = mesVisible.getMonth();
    const primerDiaSemana = (new Date(anio, mes, 1).getDay() + 6) % 7;
    const diasEnMes = new Date(anio, mes + 1, 0).getDate();
    const cantidadDiasEnCuadricula = Math.ceil((primerDiaSemana + diasEnMes) / 7) * 7;
    const formatoMes = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' });
    const formatoFechaLarga = new Intl.DateTimeFormat('es-CO', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    const tareasPorFecha = new Map();

    taskManager.tasks.forEach(function (task) {
      const fechaISO = fechaParaInput(task.fecha);
      if (!fechaISO) return;

      if (!tareasPorFecha.has(fechaISO)) {
        tareasPorFecha.set(fechaISO, []);
      }
      tareasPorFecha.get(fechaISO).push(task);
    });

    calendarMonthHeading.textContent = formatoMes.format(mesVisible);
    calendarMonthHeading.textContent =
      calendarMonthHeading.textContent.charAt(0).toLocaleUpperCase('es-CO') +
      calendarMonthHeading.textContent.slice(1);
    calendarGrid.replaceChildren();

    for (let indice = 0; indice < cantidadDiasEnCuadricula; indice++) {
      const numeroDia = indice - primerDiaSemana + 1;
      if (numeroDia < 1 || numeroDia > diasEnMes) {
        const espacioVacio = document.createElement('span');
        espacioVacio.className = 'calendar-day-placeholder';
        espacioVacio.setAttribute('aria-hidden', 'true');
        calendarGrid.appendChild(espacioVacio);
        continue;
      }

      const fechaDia = new Date(anio, mes, numeroDia);
      const fechaISO = fechaLocalISO(fechaDia);
      const tareasDelDia = tareasPorFecha.get(fechaISO) || [];
      const tareasActivas = tareasDelDia.filter(task => normalizarEstado(task.estado) !== 'completada');
      const botonDia = document.createElement('button');
      botonDia.type = 'button';
      botonDia.className = 'calendar-day';
      botonDia.dataset.date = fechaISO;
      botonDia.textContent = String(numeroDia);
      botonDia.setAttribute('aria-pressed', String(fechaISO === fechaSeleccionada));
      botonDia.setAttribute(
        'aria-label',
        `${formatoFechaLarga.format(fechaDia)}. ${tareasDelDia.length} tareas con vencimiento, ${tareasActivas.length} pendientes o en proceso.`
      );

      if (fechaISO === fechaLocalISO(new Date())) {
        botonDia.classList.add('is-today');
        botonDia.setAttribute('aria-current', 'date');
      }
      if (fechaISO === fechaSeleccionada) {
        botonDia.classList.add('is-selected');
      }
      if (tareasActivas.length > 0) {
        botonDia.classList.add('has-pending-tasks');
        const indicador = document.createElement('span');
        indicador.className = 'calendar-day-indicator';
        indicador.setAttribute('aria-hidden', 'true');
        botonDia.appendChild(indicador);
      }

      calendarGrid.appendChild(botonDia);
    }

    const fechaSeleccionadaLocal = new Date(`${fechaSeleccionada}T00:00:00`);
    const tareasSeleccionadas = tareasPorFecha.get(fechaSeleccionada) || [];
    calendarSelectedDateHeading.textContent =
      `Tareas para el ${formatoFechaLarga.format(fechaSeleccionadaLocal)}`;
    calendarTasksForDate.replaceChildren();
    calendarNoTasksMessage.classList.toggle('d-none', tareasSeleccionadas.length > 0);

    tareasSeleccionadas.forEach(function (task) {
      const elemento = document.createElement('li');
      elemento.className = 'calendar-task-item';

      const titulo = document.createElement('span');
      titulo.className = 'calendar-task-title';
      titulo.textContent = task.titulo;

      const estado = document.createElement('span');
      estado.className = 'calendar-task-status';
      estado.textContent = task.estado || 'Pendiente';

      elemento.append(titulo, estado);
      calendarTasksForDate.appendChild(elemento);
    });
  }

  function renderizarTareas() {
    const textoBusqueda = inputBusqueda.value.trim().toLocaleLowerCase('es-CO');
    const estadoSeleccionado = normalizarEstado(filterStatus.value);
    const prioridadSeleccionada = normalizarValor(filterPriority.value);

    const tareasFiltradas = taskManager.tasks.filter(function (task) {
      const coincideNombre = task.titulo.toLocaleLowerCase('es-CO').includes(textoBusqueda);
      const coincideEstado = !estadoSeleccionado || normalizarEstado(task.estado) === estadoSeleccionado;
      const coincidePrioridad = !prioridadSeleccionada || normalizarValor(task.prioridad) === prioridadSeleccionada;
      return coincideNombre && coincideEstado && coincidePrioridad;
    });

    taskManager.render(tareasFiltradas);
    if (mensajeSinTareas) {
      mensajeSinTareas.classList.toggle('d-none', tareasFiltradas.length > 0);
    }
    actualizarProgreso();
    renderizarCalendario();
  }

  function actualizarProgreso() {
    if (!progressSummary || !progressBar || !progressBreakdown) return;

    const total = taskManager.tasks.length;
    const completadas = taskManager.tasks.filter(task => normalizarEstado(task.estado) === 'completada').length;
    const enProceso = taskManager.tasks.filter(task => normalizarEstado(task.estado) === 'en-proceso').length;
    const pendientes = total - completadas - enProceso;
    const porcentaje = total === 0 ? 0 : Math.round((completadas / total) * 100);

    progressSummary.textContent = `${completadas} de ${total} tareas completadas`;
    progressBar.style.width = `${porcentaje}%`;
    progressBar.textContent = `${porcentaje}%`;
    progressBar.parentElement.setAttribute('aria-valuenow', String(porcentaje));
    progressBreakdown.textContent = `Pendientes: ${pendientes} · En proceso: ${enProceso} · Completadas: ${completadas}`;
  }

  function cambiarVista(nombreVista) {
    const idVistaActiva = `view${nombreVista.charAt(0).toUpperCase()}${nombreVista.slice(1)}`;

    vistas.forEach(function (vista) {
      vista.hidden = vista.id !== idVistaActiva;
    });

    botonesNavegacion.forEach(function (boton) {
      if (boton.dataset.view === nombreVista) {
        boton.setAttribute('aria-current', 'page');
      } else {
        boton.removeAttribute('aria-current');
      }
    });
  }

  function prepararEdicion(task) {
    tareaIdEnEdicion = task.id;
    document.querySelector('#tituloTarea').value = task.titulo;
    document.querySelector('#estadoTarea').value = normalizarEstado(task.estado);
    document.querySelector('#descripcion').value = task.descripcion || '';
    document.querySelector('#fechafin').value = fechaParaInput(task.fecha);
    document.querySelector('#prioridad').value = normalizarValor(task.prioridad);
    document.querySelector('#modalFormularioTareaLabel').textContent = 'Editar tarea';
    document.querySelector('#btnGuardarTarea').textContent = 'Guardar cambios';
    alertError.classList.add('d-none');
    bootstrap.Modal.getOrCreateInstance(modalFormulario).show();
  }

  function aplicarTema(tema) {
    const temaOscuro = tema === 'dark';
    document.documentElement.dataset.theme = temaOscuro ? 'dark' : 'light';

    if (botonCambiarTema) {
      const accion = temaOscuro ? 'claro' : 'oscuro';
      botonCambiarTema.title = `Cambiar a tema ${accion}`;
      botonCambiarTema.setAttribute('aria-label', `Cambiar a tema ${accion}`);
      botonCambiarTema.setAttribute('aria-pressed', String(temaOscuro));
    }
  }

  aplicarTema(localStorage.getItem('theme') === 'dark' ? 'dark' : 'light');

  if (botonCambiarTema) {
    botonCambiarTema.addEventListener('click', function (event) {
      const nuevoTema = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('theme', nuevoTema);
      aplicarTema(nuevoTema);

      // Quita el foco del puntero, pero conserva el foco del teclado.
      if (event.detail > 0) {
        botonCambiarTema.blur();
      }
    });
  }

  if (reloj) {
    const formatoHora = new Intl.DateTimeFormat('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });

    const actualizarReloj = () => {
      const ahora = new Date();
      reloj.textContent = formatoHora.format(ahora);
      reloj.dateTime = ahora.toISOString();
    };

    actualizarReloj();
    window.setInterval(actualizarReloj, 1000);
  }

  inicializarReproductorRadio();
  inicializarVersiculoDelDia();

  mostrarEstadoApiTareas('Cargando tareas...');
  taskManager.load()
    .then(function () {
      mostrarEstadoApiTareas('');
      renderizarTareas();
    })
    .catch(function (error) {
      console.error('No se pudieron cargar las tareas desde el backend:', error);
      mostrarEstadoApiTareas(`No se pudieron cargar las tareas: ${error.message}`, true);
      if (mensajeSinTareas) mensajeSinTareas.classList.add('d-none');
      renderizarCalendario();
      actualizarProgreso();
    });

  if (formBusquedaTareas) {
    formBusquedaTareas.addEventListener('submit', function (event) {
      event.preventDefault();
      renderizarTareas();
    });
  }

  if (inputBusqueda) inputBusqueda.addEventListener('input', renderizarTareas);
  if (filterStatus) filterStatus.addEventListener('change', renderizarTareas);
  if (filterPriority) filterPriority.addEventListener('change', renderizarTareas);

  if (botonLimpiarFiltros) {
    botonLimpiarFiltros.addEventListener('click', function () {
      inputBusqueda.value = '';
      filterStatus.value = '';
      filterPriority.value = '';
      renderizarTareas();
      inputBusqueda.focus();
    });
  }

  botonesNavegacion.forEach(function (boton) {
    boton.addEventListener('click', function () {
      cambiarVista(boton.dataset.view);
      if (window.matchMedia('(max-width: 991.98px)').matches && appNavigation) {
        bootstrap.Offcanvas.getOrCreateInstance(appNavigation).hide();
      }
    });
  });

  if (quickNotes) {
    try {
      quickNotes.value = localStorage.getItem('quickNotes') || '';
    } catch (error) {
      console.error('No se pudieron cargar las notas rápidas:', error);
      if (notesSaveStatus) {
        notesSaveStatus.textContent = 'No se pudieron cargar las notas guardadas.';
      }
    }

    function guardarNotasRapidas() {
      try {
        localStorage.setItem('quickNotes', quickNotes.value);
        if (notesSaveStatus) {
          notesSaveStatus.textContent = 'Guardado automáticamente en este navegador.';
        }
      } catch (error) {
        console.error('No se pudieron guardar las notas rápidas:', error);
        if (notesSaveStatus) {
          notesSaveStatus.textContent = 'No se pudieron guardar las notas en este navegador.';
        }
      }
    }

    quickNotes.addEventListener('input', function () {
      if (notesSaveStatus) {
        notesSaveStatus.textContent = 'Guardando...';
      }
      guardarNotasRapidas();
    });

    if (botonVaciarNotas) {
      botonVaciarNotas.addEventListener('click', function () {
        quickNotes.value = '';
        guardarNotasRapidas();
        quickNotes.focus();
      });
    }
  }

  if (calendarGrid) {
    calendarGrid.addEventListener('click', function (event) {
      if (!(event.target instanceof Element)) return;

      const botonDia = event.target.closest('.calendar-day');
      if (!botonDia || !calendarGrid.contains(botonDia)) return;

      fechaSeleccionada = botonDia.dataset.date;
      renderizarCalendario();
    });
  }

  function cambiarMesCalendario(cambio) {
    mesVisible = new Date(mesVisible.getFullYear(), mesVisible.getMonth() + cambio, 1);
    fechaSeleccionada = fechaLocalISO(mesVisible);
    renderizarCalendario();
  }

  if (calendarPrevMonth) {
    calendarPrevMonth.addEventListener('click', function () {
      cambiarMesCalendario(-1);
    });
  }

  if (calendarNextMonth) {
    calendarNextMonth.addEventListener('click', function () {
      cambiarMesCalendario(1);
    });
  }

  if (calendarToday) {
    calendarToday.addEventListener('click', function () {
      const hoy = new Date();
      fechaSeleccionada = fechaLocalISO(hoy);
      mesVisible = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      renderizarCalendario();
    });
  }

  // Fecha mínima de hoy en el formulario
  const hoy = new Date();
  const fechaHoyString = fechaLocalISO(hoy);

  if (inputFechaFin) {
    inputFechaFin.setAttribute('min', fechaHoyString);
  }

  document.addEventListener('hide.bs.modal', function () {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  });

  if (btnCancelar) {
    btnCancelar.addEventListener('click', limpiarModal);
  }

  if (modalFormulario) {
    modalFormulario.addEventListener('hidden.bs.modal', limpiarModal);
  }

  // Función auxiliar para abrir la modal de confirmación
  function solicitarConfirmacionEliminar(taskId) {
    tareaIdAEliminar = taskId;
    if (modalConfirmarEliminar) {
      bootstrap.Modal.getOrCreateInstance(modalConfirmarEliminar).show();
    }
  }

  if (modalConfirmarEliminar) {
    modalConfirmarEliminar.addEventListener('hidden.bs.modal', function () {
      tareaIdAEliminar = null; // Resetear el ID si se cierra la modal sin confirmar
    })
  }

  // Botón Eliminar dentro de la Modal de Detalle
  if (btnEliminarTareaModal && modalDetalleTarea) {
    btnEliminarTareaModal.addEventListener('click', function () {
      const taskId = Number(modalDetalleTarea.dataset.taskId);
      if (taskId) {
        // Cerramos la modal de detalle y abrimos la de confirmación
        // const instanceDetalle = bootstrap.Modal.getInstance(modalDetalleTarea);
        // if (instanceDetalle) instanceDetalle.hide();
        // solicitarConfirmacionEliminar(taskId);

        modalDetalleTarea.addEventListener('hidden.bs.modal', function () {
          solicitarConfirmacionEliminar(taskId);
        }, { once: true });

        bootstrap.Modal.getOrCreateInstance(modalDetalleTarea).hide();
      }
    });
  }

  // Botón Confirmar dentro de la Modal de Confirmación
  if (btnConfirmarEliminar) {
    btnConfirmarEliminar.addEventListener('click', async function () {
      if (tareaIdAEliminar !== null) {
        btnConfirmarEliminar.disabled = true;
        try {
          await taskManager.deleteTask(tareaIdAEliminar);
          renderizarTareas();
          mostrarEstadoApiTareas('');
          tareaIdAEliminar = null;
          bootstrap.Modal.getOrCreateInstance(modalConfirmarEliminar).hide();
        } catch (error) {
          console.error('No se pudo eliminar la tarea:', error);
          mostrarEstadoApiTareas(`No se pudo eliminar la tarea: ${error.message}`, true);
        } finally {
          btnConfirmarEliminar.disabled = false;
        }
      }
    });
  }
  
  // marcar como completada
  if (contenedorTareas) {
    contenedorTareas.addEventListener('click', function (event) {
      if (!(event.target instanceof Element)) return;

      const botonEditar = event.target.closest('.edit-button');
      if (botonEditar) {
        const tareaElemento = botonEditar.closest('.col');
        const taskId = tareaElemento ? Number(tareaElemento.dataset.taskId) : 0;
        const task = taskManager.getTaskById(taskId);
        if (task) {
          prepararEdicion(task);
        }
        return;
      }

      if (event.target.matches('.done-button')) {
        const tareaElemento = event.target.closest('.col');
        const taskId = tareaElemento ? Number(tareaElemento.dataset.taskId) : 0;
        if (taskId) {
          const task = taskManager.getTaskById(taskId);
          if (task) {
            const checkbox = event.target;
            const estadoAnterior = task.estado;
            checkbox.disabled = true;
            taskManager.updateTask(taskId, {
              estado: checkbox.checked ? 'completada' : 'pendiente'
            })
              .then(function () {
                mostrarEstadoApiTareas('');
                renderizarTareas();
              })
              .catch(function (error) {
                console.error('No se pudo actualizar el estado de la tarea:', error);
                checkbox.checked = normalizarEstado(estadoAnterior) === 'completada';
                mostrarEstadoApiTareas(`No se pudo actualizar la tarea: ${error.message}`, true);
              })
              .finally(function () {
                checkbox.disabled = false;
              });
          }
        }
        return;
      }

      if (event.target.closest('.delete-button')) {
        const tareaElemento = event.target.closest('.col');
        if (tareaElemento && tareaElemento.dataset.taskId) {
          solicitarConfirmacionEliminar(Number(tareaElemento.dataset.taskId));
        }
        return;
      }

      const zonaDetalles = event.target.closest('[data-bs-target="#modalDetalleTarea"]');
      if (zonaDetalles) {
        const colElemento = zonaDetalles.closest('.col');
        if (colElemento) {
          cargarDetalleModal(colElemento);
        }
      }
    });
  }

  // Evento submit del formulario
  if (formNuevaTarea) {
    formNuevaTarea.addEventListener('submit', async function (event) {
      event.preventDefault();

      const dataFormulario = {
        titulo: document.querySelector('#tituloTarea').value.trim(),
        estado: normalizarEstado(document.querySelector('#estadoTarea').value),
        descripcion: document.querySelector('#descripcion').value.trim(),
        fecha: document.querySelector('#fechafin').value,
        prioridad: normalizarValor(document.querySelector('#prioridad').value)
      };

      const tareaOriginal = tareaIdEnEdicion !== null
        ? taskManager.getTaskById(tareaIdEnEdicion)
        : null;
      const esValido = validFormFieldInput(dataFormulario, tareaOriginal ? tareaOriginal.fecha : '');

      if (!esValido) {
        if (alertError) {
          alertError.textContent = mensajeValidacionTarea;
          alertError.classList.remove('d-none');
        }
        return;
      }

      if (alertError) alertError.classList.add('d-none');
      const estabaEditando = tareaIdEnEdicion !== null;
      const botonGuardar = document.querySelector('#btnGuardarTarea');
      if (botonGuardar) botonGuardar.disabled = true;

      try {
        if (estabaEditando) {
          const actualizada = await taskManager.updateTask(tareaIdEnEdicion, dataFormulario);
          if (!actualizada) {
            throw new Error('No se encontró la tarea que intentas editar.');
          }
        } else {
          await taskManager.addTask(dataFormulario);
        }

        mostrarEstadoApiTareas('');
        renderizarTareas();

        if (estabaEditando) {
          bootstrap.Modal.getOrCreateInstance(modalFormulario).hide();
        } else {
          formNuevaTarea.reset();
          document.querySelector('#tituloTarea').focus();
        }

        if (toastExito) {
          const mensajeToast = toastExito.querySelector('.toast-body');
          if (mensajeToast) {
            mensajeToast.textContent = estabaEditando
              ? '¡La tarea se actualizó correctamente!'
              : '¡La tarea se creó correctamente!';
          }
          bootstrap.Toast.getOrCreateInstance(toastExito, {
            autohide: true,
            delay: 4000
          }).show();
        }
      } catch (error) {
        console.error('No se pudo guardar la tarea:', error);
        if (alertError) {
          alertError.textContent = `No se pudo guardar la tarea: ${error.message}`;
          alertError.classList.remove('d-none');
        }
      } finally {
        if (botonGuardar) botonGuardar.disabled = false;
      }
    });
  }
});