// Variable globales
publicadores = [];
auxUltimasAsig = [];
inputDestinoPublicador = null;
filtroInput = null;
reunionesHistorial = [];
// Fixed option for assignments without a publisher; it is not a database record.
const NO_APLICA = { id: "no-aplica", nombre: "No Aplica" };
const CLAVE_BORRADOR = "borrador_reunion";

async function abrirSelectorPublicador(inputId, filtro) {
  inputDestinoPublicador = document.getElementById(inputId);
  filtroInput = filtro;
  publicadores = await obtenerDataColeccion("publicadores");
  reunionesHistorial = await obtenerDataColeccion("reuniones");
  renderPublicadoresEnModal(publicadores);
  document.getElementById("texto-buscador").value = "";
  document.getElementById("filtro-buscador").value = "todos";
  new bootstrap.Modal(
    document.getElementById("modalSeleccionPublicador")
  ).show();
}

function agregarAuxiliar(id, encargado = null, ayudante = null) {
  const contenedor = document.getElementById(`auxiliares${id}`);
  if (!contenedor) return;

  let encargadoValue = encargado ? `value="${escaparHtml(encargado.nombre)}"` : "";
  let encargadoId = encargado ? `data-id="${encargado.id}"` : "";
  let ayudanteValue = ayudante ? `value="${escaparHtml(ayudante.nombre)}"` : "";
  let ayudanteId = ayudante ? `data-id="${ayudante.id}"` : "";
  const fila = document.createElement("div");
  fila.className = "row g-2 mt-2";

  fila.innerHTML = `
    <div class="col-md-6">
      <label class="form-label">Encargado (Auxiliar)</label>
      <div class="d-flex">
        <input disabled type="text" class="form-control" id="smmAuxEnc${id}" required
          ${encargadoValue} ${encargadoId}>
        <button class="btn btn-outline-secondary" type="button"
          onclick="abrirSelectorPublicador('smmAuxEnc${id}', 'asignaciones')">
          🔍
        </button>
      </div>
    </div>
    <div class="col-md-6">
      <label class="form-label">Ayudante (Auxiliar)</label>
      <div class="d-flex">
        <input disabled type="text" class="form-control" id="smmAuxAyud${id}"
          ${ayudanteValue} ${ayudanteId}>
        <button class="btn btn-outline-secondary" type="button"
          onclick="abrirSelectorPublicador('smmAuxAyud${id}', 'asignaciones')">
          🔍
        </button>
    </div>
  `;

  contenedor.appendChild(fila);
}

function agregarSeccionNVC(titulo = null, encargado = null) {
  const divNVC = document.getElementById("seccionesNvc");

  const nuevaSeccion = document.createElement("div");
  nuevaSeccion.className = "bloqueNvc border-top pt-3 mt-3";

  // Obtener el índice de la nueva sección
  const secciones = divNVC.querySelectorAll(".bloqueNvc");
  const indice = secciones.length;
  let tituloValue = titulo ? `value="${escaparHtml(titulo)}"` : "";
  let encargadoValue = encargado ? `value="${escaparHtml(encargado.nombre)}"` : "";
  let encargadoId = encargado ? `data-id="${encargado.id}"` : "";

  nuevaSeccion.innerHTML = `
    <div class="row g-2">
      <div class="col-md-6">
        <label class="form-label">Título <span class="text-danger">*</span></label>
        <input type="text" class="form-control" id="nvcTitulo${indice}" required
          ${tituloValue}>
      </div>
      <div class="col-md-6">
        <label class="form-label">Encargado <span class="text-danger">*</span></label>
        <div class="d-flex">
          <input disabled type="text" class="form-control" id="nvcEnc${indice}" required
            ${encargadoValue} ${encargadoId}>
          <button class="btn btn-outline-secondary" type="button"
            onclick="abrirSelectorPublicador('nvcEnc${indice}', 'nuestraVida')">
            🔍
          </button>
        </div>
      </div>
    </div>
    <div class="text-end mt-2 d-flex gap-2 justify-content-end">
      <button type="button" class="btn btn-outline-danger btn-sm d-flex align-items-center" onclick="eliminarSeccionNVC(this)">
        <span class="me-2 d-none d-sm-inline">🗑️ Eliminar asignación</span>
        <span class="d-inline d-sm-none">🗑️</span>
      </button>
    </div>
  `;

  divNVC.appendChild(nuevaSeccion);
}

function agregarSeccionSMM(titulo = null, encargado = null, ayudante = null) {
  const divSMM = document.getElementById("seccionSmm");

  const nuevaSeccion = document.createElement("div");
  nuevaSeccion.className = "bloqueSmm border-top pt-3 mt-3";

  // Obtener el índice de la nueva sección
  const secciones = divSMM.querySelectorAll(".bloqueSmm");
  const indice = secciones.length;
  let tituloValue = titulo ? `value="${escaparHtml(titulo)}"` : "";
  let encargadoValue = encargado ? `value="${escaparHtml(encargado.nombre)}"` : "";
  let encargadoId = encargado ? `data-id="${encargado.id}"` : "";
  let ayudanteValue = ayudante ? `value="${escaparHtml(ayudante.nombre)}"` : "";
  let ayudanteId = ayudante ? `data-id="${ayudante.id}"` : "";

  nuevaSeccion.innerHTML = `
    <div class="row g-2">
      <div class="col-md-4">
        <label class="form-label">Título <span class="text-danger">*</span></label>
        <input type="text" class="form-control" id="smmTitulo${indice}" required
          ${tituloValue}>
      </div>
      <div class="col-md-4">
        <label class="form-label">Encargado (Principal) <span class="text-danger">*</span></label>
        <div class="d-flex">
          <input disabled type="text" class="form-control" id="smmEnc${indice}" required
            ${encargadoValue} ${encargadoId}>
          <button class="btn btn-outline-secondary" type="button"
            onclick="abrirSelectorPublicador('smmEnc${indice}', 'asignaciones')">
            🔍
          </button>
        </div>
      </div>
      <div class="col-md-4">
        <label class="form-label">Ayudante (Principal)</label>
        <div class="d-flex">
          <input disabled type="text" class="form-control" id="smmAyud${indice}"
            ${ayudanteValue} ${ayudanteId}>
          <button class="btn btn-outline-secondary" type="button"
            onclick="abrirSelectorPublicador('smmAyud${indice}', 'asignaciones')">
            🔍
          </button>
        </div>
      </div>
    </div>

    <div class="auxiliares mt-2" id="auxiliares${indice}"></div>

    <div class="text-end mt-2 d-flex gap-2 justify-content-end">
      <button type="button" class="btn btn-outline-secondary btn-sm d-flex align-items-center" onclick="agregarAuxiliar(${indice})">
        <span class="me-2 d-none d-sm-inline">➕ Agregar auxiliar</span>
        <span class="d-inline d-sm-none">➕</span>
      </button>

      <button type="button" class="btn btn-outline-danger btn-sm d-flex align-items-center" onclick="eliminarSeccion(this)">
        <span class="me-2 d-none d-sm-inline">🗑️ Eliminar asignación</span>
        <span class="d-inline d-sm-none">🗑️</span>
      </button>
    </div>
  `;

  divSMM.appendChild(nuevaSeccion);
}

async function agregarUltimasAsign(asignaciones) {
  const db = firebase.firestore();
  const batch = db.batch();

  for (const id of new Set(asignaciones.map((asig) => asig.id))) {
    const publicadorRef = db.collection("publicadores").doc(id);

    // leer documento actual
    const docSnap = await publicadorRef.get();
    let ultAsignaciones = [];

    if (docSnap.exists) {
      ultAsignaciones = docSnap.data().ultAsignaciones || [];
    }

    // agregar nueva asignación
    ultAsignaciones.push(...asignaciones.filter((asig) => asig.id === id).map((asig) => asig.nueva));

    // ordenar por fecha descendente (más reciente primero)
    ultAsignaciones.sort((a, b) => {
      if (!a.fecha && b.fecha) return -1;
      if (a.fecha && !b.fecha) return 1;
      if (!a.fecha && !b.fecha) return 0;
      const dateA = stringToDateTime(a.fecha, "YYYY-MM-DD");
      const dateB = stringToDateTime(b.fecha, "YYYY-MM-DD");
      return dateB - dateA; // descendente
    });

    // limitar a 10
    ultAsignaciones = ultAsignaciones.slice(0, 10);

    // guardar en batch
    batch.update(publicadorRef, { ultAsignaciones });
  }

  await batch.commit();
  console.log("✅ Asignaciones actualizadas y ordenadas en batch");
}

function asignarInputPublicador(inputId, valor) {
  let publicador = obtenerPublicador(valor);
  let inputEle = document.getElementById(inputId);
  if (publicador && inputEle) {
    inputEle.value = publicador.nombre;
    inputEle.dataset.id = publicador.id;
  }
}

function descripAsignacion(asig) {
  if (asig.includes("oracion")) return "Oración";
  if (asig.includes("tesorosEnc")) return "Tesoros";
  if (asig.includes("perlasEnc")) return "Perlas Esc.";
  if (asig.includes("lecturaEnc")) return "Lectura (Principal)";
  if (asig.includes("lecturaAuxEnc")) return "Lectura (Auxiliar)";
  if (asig.includes("consejAux")) return "Consejero aux.";
  if (asig.includes("estudioLibro")) return "Estudio libro";
  if (asig.includes("lectorEstudioLibro")) return "Lectura libro";
  if (asig.includes("presidente")) return "Presidente";
  if (asig.includes("smmEnc")) return "Encargado (Principal)";
  if (asig.includes("smmAyud")) return "Ayudante (Principal)";
  if (asig.includes("smmAuxEnc")) return "Encargado (Auxiliar)";
  if (asig.includes("smmAuxAyud")) return "Ayudante (Auxiliar)";
  if (asig.includes("nvcEnc")) return "Nuestra Vida Crist.";
}

/** Downloads a PDF with the meetings currently listed, one per page. */
async function descargarListadoReuniones() {
  const ids = [...document.querySelectorAll("#tablasReuniones [data-id]")].map((card) => card.dataset.id);
  if (!ids.length) return mostrarBanner("No hay reuniones para descargar", "warning", false, 4000);

  mostrarBanner("Generando PDF...", "info", true);
  const raiz = document.createElement("div");
  try {
    await cargarScript("https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js");
    const reuniones = await obtenerDataColeccion("reuniones");
    publicadores = await obtenerDataColeccion("publicadores");
    const config = await cargarConfiguracionGlobal();

    raiz.style.cssText = "position:fixed;left:-10000px;top:0;width:196mm;background:#fff";
    // Column widths are fixed so phones don't stack them.
    raiz.innerHTML = `<style>
      .pdf-reunion{display:flow-root;width:195.9mm;color:#000;background:#fff;line-height:1.35}
      .pdf-reunion h4{text-align:center;font-size:1.5em;font-weight:bold;margin:0}
      .pdf-reunion .fecha{text-align:center;font-size:1.15em;margin-bottom:.8em}
      .pdf-reunion h5{font-size:1.2em;line-height:1.8;padding:0 .5rem;margin-bottom:0}
      .pdf-reunion .col-md-6{flex:0 0 auto;width:50%}
      .pdf-reunion .col-md-4{flex:0 0 auto;width:33.3333%}
      .pdf-reunion .borde-celda{padding-top:.15em;padding-bottom:.35em}
    </style>`;
    document.body.append(raiz);

    // Printable height of a letter page with these margins.
    const altoMaximo = (250 * 96) / 25.4;
    const paginas = ids.map((id) => {
      const reunion = reuniones.find((item) => item.id === id);
      const fecha = new Date(`${reunion.fecha}T00:00`).toLocaleDateString("es-CO", {
        weekday: "long", day: "numeric", month: "long", year: "numeric",
      });
      const pagina = document.createElement("div");
      pagina.className = "pdf-reunion";
      pagina.innerHTML = `
        <h4>Reunión Vida y Ministerio - Cong. ${escaparHtml(config?.nombreCongregacion || "")}</h4>
        <div class="fecha">${fecha.charAt(0).toUpperCase() + fecha.slice(1)}</div>
        ${renderDetalleReunion(reunion)}
      `;
      raiz.append(pagina);
      // Shrink the text of long meetings until they fit on one page.
      let letra = 18;
      pagina.style.fontSize = `${letra}px`;
      while (pagina.offsetHeight > altoMaximo && letra > 7) {
        pagina.style.fontSize = `${(letra -= 0.5)}px`;
      }
      return pagina;
    });

    // One canvas per page: slicing a single tall canvas drifts and cuts text.
    const [primera, ...resto] = paginas;
    const nombre = ids.length === 1
      ? reuniones.find((item) => item.id === ids[0]).fecha
      : `${document.getElementById("anio").value}-${document.getElementById("mes").value.padStart(2, "0")}`;
    let trabajo = html2pdf()
      .set({
        margin: [12, 10],
        filename: `Reuniones_${nombre}.pdf`,
        image: { type: "jpeg", quality: 0.9 },
        html2canvas: { scale: 2, backgroundColor: "#ffffff" },
        jsPDF: { unit: "mm", format: "letter", orientation: "portrait" },
      })
      .from(primera)
      .toPdf();
    for (const pagina of resto) {
      trabajo = trabajo
        .get("pdf")
        .then((pdf) => {
          pdf.addPage();
        })
        .from(pagina)
        .toContainer()
        .toCanvas()
        .toPdf();
    }
    await trabajo.save();
    cerrarBanner();
  } catch (error) {
    console.error("Error al generar el listado de reuniones:", error);
    cerrarBanner();
    mostrarBanner("❌ No se pudo generar el PDF", "danger", false, 4000);
  } finally {
    raiz.remove();
  }
}

/** Switches the meeting modal between read-only view and editable form. */
function modoModalReunion(soloLectura, titulo) {
  document.getElementById("camposReunion").disabled = soloLectura;
  document.getElementById("btnEditarReunion").hidden = !soloLectura;
  document.getElementById("btnGuardarReunion").hidden = soloLectura;
  // Only a new meeting can be emptied.
  document.getElementById("btnLimpiarReunion").hidden = soloLectura || formReunion.hasAttribute("data-edicion-id");
  document.getElementById("btnCerrarReunion").textContent = soloLectura ? "❌ Cerrar" : "❌ Cancelar";
  document.getElementById("modalReunionLabel").innerText = titulo;
}

/** Empties the meeting form, including what reset() leaves behind. */
function limpiarFormularioReunion() {
  auxUltimasAsig = [];
  formReunion.reset();
  formReunion.removeAttribute("data-edicion-id");
  formReunion.querySelectorAll("[data-id]").forEach((campo) => delete campo.dataset.id);
  formReunion.querySelectorAll(".bloqueSmm, .bloqueNvc").forEach((seccion) => seccion.remove());
}

function llenarFormularioReunion(reunion) {
  // Rellenar campos
  document.getElementById("fecha").value = reunion.fecha;
  document.getElementById("cancionIni").value = reunion.cancionIni || "";
  document.getElementById("cancionInt").value = reunion.cancionInt || "";
  document.getElementById("cancionFin").value = reunion.cancionFin || "";
  asignarInputPublicador("oracionIni", reunion.oracionIni);
  asignarInputPublicador("oracionFin", reunion.oracionFin);
  asignarInputPublicador("presidente", reunion.presidente);
  asignarInputPublicador("consejAux", reunion.consejAux);

  // Tesoros
  document.getElementById("tesorosTitulo").value =
    reunion.tesoros.tesorosTitulo || "";
  asignarInputPublicador("tesorosEnc", reunion.tesoros.tesorosEnc);
  asignarInputPublicador("perlasEnc", reunion.tesoros.perlasEnc);
  asignarInputPublicador("lecturaEnc", reunion.tesoros.lecturaEnc);
  asignarInputPublicador("lecturaAuxEnc", reunion.tesoros.lecturaAuxEnc);
  asignarInputPublicador("estudioLibro", reunion.nvc.estudioLibro);
  asignarInputPublicador(
    "lectorEstudioLibro",
    reunion.nvc.lectorEstudioLibro
  );

  // SMM
  reunion.smm.forEach((seccion, i) => {
    let encargado = obtenerPublicador(seccion.smmEncargado);
    let ayudante = obtenerPublicador(seccion.smmAyudante);
    let titulo = seccion.smmTitulo;
    agregarSeccionSMM(titulo, encargado, ayudante);
    if (seccion.smmAuxEnc || seccion.smmAuxAyud) {
      encargado = obtenerPublicador(seccion.smmAuxEnc);
      ayudante = obtenerPublicador(seccion.smmAuxAyud);
      agregarAuxiliar(i, encargado, ayudante);
    }
  });

  //NVC
  reunion.nvc.secciones.forEach((seccion) => {
    let encargado = obtenerPublicador(seccion.nvcEncargado);
    let titulo = seccion.nvcTitulo;
    agregarSeccionNVC(titulo, encargado);
  });
}

function leerFormularioReunion() {
  // Recopilar datos generales del formulario
  const datos = {
    fecha: document.getElementById("fecha")?.value || "",
    cancionIni: document.getElementById("cancionIni")?.value || "",
    cancionInt: document.getElementById("cancionInt")?.value || "",
    cancionFin: document.getElementById("cancionFin")?.value || "",
    presidente: document.getElementById("presidente")?.dataset.id || "",
    consejAux: document.getElementById("consejAux")?.dataset.id || "",
    oracionIni: document.getElementById("oracionIni")?.dataset.id || "",
    oracionFin: document.getElementById("oracionFin")?.dataset.id || "",
    tesoros: {
      tesorosTitulo: document.getElementById("tesorosTitulo")?.value || "",
      tesorosEnc: document.getElementById("tesorosEnc")?.dataset.id || "",
      perlasEnc: document.getElementById("perlasEnc")?.dataset.id || "",
      lecturaEnc: document.getElementById("lecturaEnc")?.dataset.id || "",
      lecturaAuxEnc: document.getElementById("lecturaAuxEnc")?.dataset.id || "",
    },
    smm: [],
    nvc: {
      secciones: [],
      estudioLibro: document.getElementById("estudioLibro")?.dataset.id || "",
      lectorEstudioLibro:
        document.getElementById("lectorEstudioLibro")?.dataset.id || "",
    },
  };

  // Recopilar datos de las secciones SMM
  // Look inside each block: ids skip numbers after a section is deleted.
  document.querySelectorAll("#seccionSmm .bloqueSmm").forEach((bloque) => {
    const smmTitulo = bloque.querySelector('[id^="smmTitulo"]')?.value || "";
    const smmEncargado =
      bloque.querySelector('[id^="smmEnc"]')?.dataset.id || "";
    const smmAyudante =
      bloque.querySelector('[id^="smmAyud"]')?.dataset.id || "";
    const smmAuxEnc =
      bloque.querySelector('[id^="smmAuxEnc"]')?.dataset.id || "";
    const smmAuxAyud =
      bloque.querySelector('[id^="smmAuxAyud"]')?.dataset.id || "";

    datos.smm.push({
      smmTitulo,
      smmEncargado,
      smmAyudante,
      smmAuxEnc,
      smmAuxAyud,
    });
  });

  // Recopilar datos de las secciones NVC
  document.querySelectorAll("#seccionesNvc .bloqueNvc").forEach((bloque) => {
    const nvcTitulo = bloque.querySelector('[id^="nvcTitulo"]')?.value || "";
    const nvcEncargado =
      bloque.querySelector('[id^="nvcEnc"]')?.dataset.id || "";
    datos.nvc.secciones.push({ nvcTitulo, nvcEncargado });
  });

  return datos;
}

/** Keeps what was typed for a new meeting until it is saved. */
function guardarBorradorReunion() {
  const esNueva = !formReunion.hasAttribute("data-edicion-id") && !document.getElementById("camposReunion").disabled;
  if (!esNueva) return;
  if ([...formReunion.querySelectorAll("input")].some((campo) => campo.value)) {
    localStorage.setItem(CLAVE_BORRADOR, JSON.stringify({ datos: leerFormularioReunion(), asignaciones: auxUltimasAsig }));
  } else {
    localStorage.removeItem(CLAVE_BORRADOR);
  }
}

async function limpiarBorradorReunion() {
  const confirmar = await confirmarAccion("Se borrará todo lo escrito en el formulario.", {
    titulo: "Limpiar formulario",
    textoConfirmar: "Limpiar",
    claseConfirmar: "btn-danger",
  });
  if (!confirmar) return;
  limpiarFormularioReunion();
  localStorage.removeItem(CLAVE_BORRADOR);
}

async function verReunion(id) {
  try {
    let reunion = await obtenerDataColeccion("reuniones");
    reunion = reunion.find((reu) => reu.id === id);
    limpiarFormularioReunion();
    // Guardar ID de edición
    formReunion.setAttribute("data-edicion-id", reunion.id);

    llenarFormularioReunion(reunion);
    modoModalReunion(true, "👁 Datos de la reunión");
    const modal = new bootstrap.Modal(document.getElementById("modalReunion"));
    modal.show();
  } catch (err) {
    console.error("Error al editar reunión:", err);
    alert("❌ Ocurrió un error al cargar los datos de la reunión.");
  }
}

async function eliminarReunion(id) {
  let reuniones = await obtenerDataColeccion("reuniones");
  const reunion = reuniones.find((reu) => reu.id === id);
  if (!reunion) {
    alert("La reunión no existe");
    return;
  }
  const confirmar = await confirmarAccion(
    `⚠️ ¿Estás seguro?\n\nSe eliminará la reunión del: ` +
      `${dateTimeStrToAnother(reunion.fecha, "YYYY-MM-DD", "DD-MM-YYYY")}\n\n` +
      `Esta acción no se puede deshacer.`,
    {
      titulo: "Eliminar reunión",
      textoConfirmar: "Eliminar",
      claseConfirmar: "btn-danger",
    },
  );
  if (!confirmar) return;
  try {
    mostrarBanner("Eliminando...", "info", true);
    await db.collection("reuniones").doc(id).delete();

    reunionesLocal = reuniones.filter((reu) => reu.id !== id);
    localStorage.setItem("firebase_reuniones", JSON.stringify(reunionesLocal));

    mostrarBanner("Reunión eliminada correctamente", "success");
    location.reload();
  } catch (error) {
    console.error("Error eliminando reunión:", error);
    mostrarBanner("Error al eliminar la reunión", "error");
  }
}

function eliminarSeccion(boton) {
  const bloque = boton.closest(".bloqueSmm");
  if (bloque) bloque.remove();
}

function eliminarSeccionNVC(boton) {
  const bloque = boton.closest(".bloqueNvc");
  if (bloque) bloque.remove();
}

async function filtrarPublicador() {
  let buscar = document.getElementById("texto-buscador").value.toLowerCase();
  let filtro = document.getElementById("filtro-buscador").value;
  let publicadoresFiltr = await obtenerDataColeccion("publicadores");
  if (buscar) {
    publicadoresFiltr = publicadoresFiltr.filter((pub) =>
      pub.nombre.toLowerCase().includes(buscar)
    );
  }
  if (filtro !== "todos") {
    publicadoresFiltr = publicadoresFiltr.filter((pub) => {
      return filtro === "sexoM"
        ? pub.sexo === "M"
        : filtro === "sexoF"
        ? pub.sexo === "F"
        : (pub.estadoEspiritual || []).includes(filtro);
    });
  }

  renderPublicadoresEnModal(publicadoresFiltr);
}

/**
 * Assignments of a publisher, newest first. They come from the stored meetings; the
 * publisher record only fills in what is older than those, since old meetings are deleted.
 */
function historialAsignaciones(pub) {
  const conFecha = reunionesHistorial.filter((reunion) => reunion.fecha);
  const masAntigua = conFecha.map((reunion) => reunion.fecha).sort()[0];
  const enReuniones = conFecha.flatMap(({ fecha, tesoros, nvc, smm, ...reunion }) =>
    [
      ...["presidente", "consejAux", "oracionIni", "oracionFin"].map((campo) => [campo, reunion[campo]]),
      ...["tesorosEnc", "perlasEnc", "lecturaEnc", "lecturaAuxEnc"].map((campo) => [campo, tesoros?.[campo]]),
      ...["estudioLibro", "lectorEstudioLibro"].map((campo) => [campo, nvc?.[campo]]),
      ...(smm || []).flatMap((seccion) =>
        ["smmEncargado", "smmAyudante", "smmAuxEnc", "smmAuxAyud"].map((campo) => [campo, seccion[campo]]),
      ),
      ...(nvc?.secciones || []).map((seccion) => ["nvcEncargado", seccion.nvcEncargado]),
    ]
      .filter(([, id]) => id === pub.id)
      .map(([asignacion]) => ({ fecha, asignacion })),
  );
  const anteriores = (pub.ultAsignaciones || []).filter(
    (asig) => asig.fecha && (!masAntigua || asig.fecha < masAntigua),
  );
  return [...enReuniones, ...anteriores].sort((a, b) => b.fecha.localeCompare(a.fecha));
}

function textoAsignacion({ fecha, asignacion }) {
  return `${dateTimeStrToAnother(fecha, "YYYY-MM-DD", "DD-MM-YYYY")} - ${descripAsignacion(asignacion)}`;
}

function mostrarUltimasAsig(pub) {
  document.getElementById("modalUltimasAsigLabel").textContent = pub.nombre;
  document.querySelector("#tablaUltimasAsig tbody").innerHTML = historialAsignaciones(pub)
    .slice(0, 10)
    .map(
      ({ fecha, asignacion }) => `<tr>
        <td>${dateTimeStrToAnother(fecha, "YYYY-MM-DD", "DD-MM-YYYY")}</td>
        <td>${descripAsignacion(asignacion)}</td>
      </tr>`,
    )
    .join("");
  bootstrap.Modal.getOrCreateInstance(document.getElementById("modalUltimasAsig")).show();
}

async function nuevaReunion() {
  limpiarFormularioReunion();
  modoModalReunion(false, "➕ Crear nueva reunión");
  const borrador = JSON.parse(localStorage.getItem(CLAVE_BORRADOR));
  if (borrador) {
    publicadores = await obtenerDataColeccion("publicadores");
    llenarFormularioReunion(borrador.datos);
    auxUltimasAsig = borrador.asignaciones.filter((asig) => publicadores.some((pub) => pub.id === asig.id));
  }
  const modal = new bootstrap.Modal(document.getElementById("modalReunion"));
  modal.show();
}

function obtenerPublicador(id) {
  if (id === NO_APLICA.id) return NO_APLICA;
  return publicadores.find((pub) => pub.id === id);
}

function obtenerSeccionesNVC(reunion) {
  let secciones = `
    <div class="row g-0">
      <span class="col-12 borde-celda"><b>Canción intermedia:</b> ${escaparHtml(reunion.cancionInt)}</span>
    </div>
  `;
  reunion.nvc.secciones.forEach((sec) => {
    secciones += `
      <div class="row g-0">
        <span class="col-md-6 borde-celda"><b>Título:</b></br>${escaparHtml(sec.nvcTitulo)}</span>
        <span class="col-md-6 borde-celda"><b>Encargado:</b></br>
          ${escaparHtml(obtenerPublicador(sec.nvcEncargado)?.nombre)}</span>
      </div>
    `;
  });
  secciones += `
    <div class="row g-0">
      <span class="col-md-6 borde-celda">
        <b>Estudio bíblico de la congregación (Conductor):</b></br>
        ${escaparHtml(obtenerPublicador(reunion.nvc.estudioLibro)?.nombre)}</span>
      <span class="col-md-6 borde-celda"><b>Lector:</b></br>
        ${escaparHtml(obtenerPublicador(reunion.nvc.lectorEstudioLibro)?.nombre)}</span>
    </div>
    <div class="row g-0">
      <span class="col-md-6 borde-celda"><b>Canción final:</b></br>
        ${escaparHtml(reunion.cancionFin)}</span>
      <span class="col-md-6 borde-celda"><b>Oración final:</b></br>
        ${escaparHtml(obtenerPublicador(reunion.oracionFin)?.nombre)}</span>
    </div>
  `;

  return secciones;
}

function obtenerSeccionesSMM(reunion) {
  let secciones = "";
  reunion.smm.forEach((sec) => {
    secciones += `
      <div class="row g-0">
        <span class="col-md-4 borde-celda"><b>Título:</b></br>${escaparHtml(sec.smmTitulo)}</span>
        <span class="col-md-4 borde-celda"><b>Encargado (Principal):</b></br>
          ${escaparHtml(obtenerPublicador(sec.smmEncargado)?.nombre)}</span>
    `;
    sec.smmAyudante &&
      (secciones += `
        <span class="col-md-4 borde-celda"><b>Ayudante (Principal):</b></br>
          ${escaparHtml(obtenerPublicador(sec.smmAyudante)?.nombre)}</span>
      `);
    secciones += "</div>";
    sec.smmAuxEnc &&
      (secciones += `
      <div class="row g-0">
        <span class="col-md-4 borde-celda"></span>
        <span class="col-md-4 borde-celda"><b>Encargado (Auxiliar):</b></br>
          ${escaparHtml(obtenerPublicador(sec.smmAuxEnc)?.nombre)}</span>
      `);
    sec.smmAuxAyud &&
      (secciones += `
        <span class="col-md-4 borde-celda"><b>Ayudante (Auxiliar):</b></br>
          ${escaparHtml(obtenerPublicador(sec.smmAuxAyud)?.nombre)}</span>
      `);
    (sec.smmAuxEnc || sec.smmAuxAyud) && (secciones += "</div>");
  });
  return secciones;
}

function ordenarPublicadores(publicadoresAux = publicadores) {
  return [...publicadoresAux].sort((a, b) => {
    const enAuxA = auxUltimasAsig.some((x) => x.id === a.id);
    const enAuxB = auxUltimasAsig.some((x) => x.id === b.id);

    // 1️⃣ Los de auxUltimasAsig al final
    if (enAuxA && !enAuxB) return 1;
    if (!enAuxA && enAuxB) return -1;
    if (enAuxA && enAuxB) return 0;

    // 2️⃣ Últimas asignaciones
    const ultAsigA = a.ultAsignaciones?.[0];
    const ultAsigB = b.ultAsignaciones?.[0];

    if (!ultAsigA && ultAsigB) return -1;
    if (ultAsigA && !ultAsigB) return 1;
    if (!ultAsigA && !ultAsigB) return 0;

    // 3️⃣ Fechas seguras
    const fechaA = ultAsigA?.fecha
      ? stringToDateTime(ultAsigA.fecha, "YYYY-MM-DD")
      : null;

    const fechaB = ultAsigB?.fecha
      ? stringToDateTime(ultAsigB.fecha, "YYYY-MM-DD")
      : null;

    // fechas vacías primero
    if (!fechaA && fechaB) return -1;
    if (fechaA && !fechaB) return 1;
    if (!fechaA && !fechaB) return 0;

    // más vieja primero
    return fechaA - fechaB;
  });
}

function renderDetalleReunion(reunion) {
  return `
    <div class="row g-0">
      <span class="col-md-6 borde-celda"><b>Canción inicial:</b></br>${escaparHtml(reunion.cancionIni)}</span>
      <span class="col-md-6 borde-celda"><b>Presidente:</b></br>
        ${escaparHtml(obtenerPublicador(reunion.presidente)?.nombre)}</span>
    </div>
    <div class="row g-0">
      <span class="col-md-6 borde-celda"><b>Oración inicial:</b></br>
        ${escaparHtml(obtenerPublicador(reunion.oracionIni)?.nombre)}</span>
      <span class="col-md-6 borde-celda"><b>Consejero sala auxiliar:</b></br>
        ${escaparHtml(obtenerPublicador(reunion.consejAux)?.nombre)}</span>
    </div>
    <h5 class="mt-2" style="background-color: #575a5d; color: white; height: 30px;">
      💎 Tesoros de la Biblia</h5>
    <div class="row g-0">
      <span class="col-md-6 borde-celda"><b>Título:</b></br>${escaparHtml(reunion.tesoros.tesorosTitulo)}</span>
      <span class="col-md-6 borde-celda"><b>Encargado:</b></br>
        ${escaparHtml(obtenerPublicador(reunion.tesoros.tesorosEnc)?.nombre)}</span>
    </div>
    <div class="row g-0">
      <span class="col-md-4 borde-celda"><b>Busquemos perlas escondidas:</b></br>
        ${escaparHtml(obtenerPublicador(reunion.tesoros.perlasEnc)?.nombre)}</span>
      <span class="col-md-4 borde-celda"><b>Lectura de la Biblia (Principal)</b></br>
        ${escaparHtml(obtenerPublicador(reunion.tesoros.lecturaEnc)?.nombre)}</span>
      <span class="col-md-4 borde-celda"><b>Lectura de la Biblia (Auxiliar)</b></br>
        ${escaparHtml(obtenerPublicador(reunion.tesoros.lecturaAuxEnc)?.nombre)}</span>
    </div>
    <h5 class="mt-2" style="background-color: #be8900;color: white; height: 30px;">
      🌾 Seamos mejores maestros</h5>
    ${obtenerSeccionesSMM(reunion)}
    <h5 class="mt-2" style="background-color: #7e0024;color: white; height: 30px;">
      🐑 Nuestra vida cristiana</h5>
    ${obtenerSeccionesNVC(reunion)}
  `;
}

function renderPublicadoresEnModal(publicadoresFiltr) {
  publicadoresFiltr = publicadoresFiltr.filter((pub) =>
    pub.privilegiosCongregacion.includes(filtroInput)
  );
  publicadoresFiltr = ordenarPublicadores(publicadoresFiltr);
  const tbody = document.querySelector("#tablaPublicadoresModal tbody");
  tbody.innerHTML = "";

  // Always first, whatever the search or filters are.
  const opcionNoAplica = document.createElement("tr");
  opcionNoAplica.innerHTML = `<td colspan="3">🚫 ${NO_APLICA.nombre}</td>`;
  opcionNoAplica.style.cursor = "pointer";
  opcionNoAplica.addEventListener("click", () => {
    if (inputDestinoPublicador) {
      inputDestinoPublicador.value = NO_APLICA.nombre;
      inputDestinoPublicador.dataset.id = NO_APLICA.id;
      auxUltimasAsig = auxUltimasAsig.filter(
        (asig) => asig.nueva.asignacion !== inputDestinoPublicador.id
      );
    }
    bootstrap.Modal.getInstance(
      document.getElementById("modalSeleccionPublicador")
    ).hide();
  });
  tbody.appendChild(opcionNoAplica);

  publicadoresFiltr.forEach((pub) => {
    let asignStr = "Sin asignaciones";
    const asigEstaReu = auxUltimasAsig.find((x) => x.id === pub.id);
    if (asigEstaReu) {
      asignStr = `Esta reunión - ${descripAsignacion(asigEstaReu.nueva.asignacion)}`;
    } else {
      const [ultima] = historialAsignaciones(pub);
      if (ultima) asignStr = textoAsignacion(ultima);
    }
    if (historialAsignaciones(pub).length) {
      asignStr += ` <button type="button" class="btn btn-sm btn-outline-secondary ver-asignaciones"
        title="Ver últimas asignaciones" aria-label="Ver últimas asignaciones">📜</button>`;
    }
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escaparHtml(pub.nombre)}</td>
      <td>${pub.grupo}</td>
      <td>${asignStr}</td>
      `;
    tr.style.cursor = "pointer";
    tr.querySelector(".ver-asignaciones")?.addEventListener("click", (event) => {
      event.stopPropagation(); // The row itself selects the publisher.
      mostrarUltimasAsig(pub);
    });
    tr.addEventListener("click", () => {
      if (inputDestinoPublicador) {
        inputDestinoPublicador.value = pub.nombre;
        inputDestinoPublicador.dataset.id = pub.id;
        auxUltimasAsig = auxUltimasAsig.filter(
          (asig) => asig.nueva.asignacion !== inputDestinoPublicador.id
        );
        auxUltimasAsig.push({
          id: pub.id,
          nueva: {
            fecha: document.getElementById("fecha").value,
            asignacion: inputDestinoPublicador.id,
          },
        });
      }
      bootstrap.Modal.getInstance(
        document.getElementById("modalSeleccionPublicador")
      ).hide();
    });
    tbody.appendChild(tr);
  });
}

async function renderReuniones() {
  const contenedor = document.getElementById("tablasReuniones");
  contenedor.innerHTML = ""; // Limpiar contenido anterior

  mostrarBanner("Cargando información...", "info", true);
  // Intentar leer desde localStorage
  let reuniones = await obtenerDataColeccion("reuniones");
  publicadores = await obtenerDataColeccion("publicadores");

  // 🔽 TOMAR FILTROS
  const selectAnio = document.getElementById("anio");
  const selectMes = document.getElementById("mes");

  const anio = selectAnio ? parseInt(selectAnio.value) : null;
  const mes = selectMes ? parseInt(selectMes.value) : null;

  // 🔍 FILTRAR POR AÑO Y MES
  reuniones = reuniones.filter((reunion) => {
    if (!reunion.fecha) return false;

    const [y, m] = reunion.fecha.split("-").map(Number);

    if (anio && y !== anio) return false;
    if (mes && m !== mes) return false;

    return true;
  });

  reuniones.sort((a, b) => {
    const fechaA = stringToDateTime(a.fecha, "YYYY-MM-DD");
    const fechaB = stringToDateTime(b.fecha, "YYYY-MM-DD");
    return fechaA - fechaB;
  });

  const selectFecha = document.getElementById("fechaReunion");
  const fechaElegida = selectFecha.value;
  selectFecha.replaceChildren(
    new Option("Todas", ""),
    ...[...new Set(reuniones.map((reunion) => reunion.fecha))].map(
      (fecha) => new Option(dateTimeStrToAnother(fecha, "YYYY-MM-DD", "DD-MM-YYYY"), fecha),
    ),
  );
  // Keep the chosen date only while the year and month still include it.
  if (reuniones.some((reunion) => reunion.fecha === fechaElegida)) {
    selectFecha.value = fechaElegida;
    reuniones = reuniones.filter((reunion) => reunion.fecha === fechaElegida);
  }

  if (!reuniones.length) {
    // grid-column spans both columns of the cards grid.
    contenedor.innerHTML = `
      <div class="alert alert-info text-center mb-0" role="status" style="grid-column: 1 / -1">
        No hay reuniones registradas o ya se eliminaron por vencimiento.
      </div>`;
  }

  reuniones.forEach((reunion) => {
    const tablaId = `tablaReuniones${reunion}`;

    const card = document.createElement("div");
    card.className = "col-12";
    card.dataset.id = reunion.id;

    card.innerHTML = `
      <div class="card card-shadow">
        <div class="card-header d-flex justify-content-between align-items-center group-header-color">
          <strong>Fecha ${dateTimeStrToAnother(
            reunion.fecha,
            "YYYY-MM-DD",
            "DD-MM-YYYY"
          )}</strong>
          <div>
            <button class="btn btn-sm btn-outline-primary" type="button" onclick="verReunion('${escaparHtml(reunion.id)}')" title="Ver reunión" aria-label="Ver reunión"><span aria-hidden="true">👁</span><span class="visually-hidden">Ver reunión</span></button>
            <button class="btn btn-sm btn-outline-danger" type="button" onclick="eliminarReunion('${escaparHtml(reunion.id)}')" title="Eliminar reunión" aria-label="Eliminar reunión"><span aria-hidden="true">🗑</span><span class="visually-hidden">Eliminar reunión</span></button>
          </div>
        </div>
        <div class="card-body p-0">
          ${renderDetalleReunion(reunion)}
        </div>
      </div>
    `;

    contenedor.appendChild(card);
  });

  cerrarBanner();
}

document.getElementById("anio").addEventListener("change", renderReuniones);
document.getElementById("mes").addEventListener("change", renderReuniones);
document.getElementById("fechaReunion").addEventListener("change", renderReuniones);

const formReunion = document.getElementById("formReunion");
document.getElementById("modalReunion").addEventListener("hide.bs.modal", guardarBorradorReunion);
// Closing or reloading the page with the form open must not lose it either.
window.addEventListener("pagehide", () => {
  if (document.getElementById("modalReunion").classList.contains("show")) guardarBorradorReunion();
});
formReunion.addEventListener("submit", async (e) => {
  e.preventDefault();
  mostrarBanner("Guardando...", "info", true);
  const idEdicion = formReunion.getAttribute("data-edicion-id");
  const datos = leerFormularioReunion();

  try {
    if (idEdicion) {
      await db.collection("reuniones").doc(idEdicion).update(datos);
      mostrarBanner("✅ Reunión actualizada", "success", false, 3000);
    } else {
      await db.collection("reuniones").add(datos);
      mostrarBanner("✅ Reunión creada", "success", false, 3000);
    }
    await agregarUltimasAsign(
      auxUltimasAsig.map(({ id, nueva }) => ({ id, nueva: { ...nueva, fecha: datos.fecha } })),
    );
    actualizarColecciones(["reuniones", "publicadores"]);

    // Cerrar y reset. Hiding stores the draft, so it is removed afterwards.
    bootstrap.Modal.getInstance(document.getElementById("modalReunion")).hide();
    if (!idEdicion) localStorage.removeItem(CLAVE_BORRADOR);
    limpiarFormularioReunion();

    // Actualizar vista
    await renderReuniones();
  } catch (err) {
    console.error(err);
    mostrarBanner("❌ Error al guardar", "danger");
  }
});
