// Fields of the organisation chart and the filter each one opens with.
const CAMPOS_ORGANIGRAMA = {
  coordinador: "Anciano",
  secretario: "Anciano",
  superServicio: "Anciano",
  superAtalaya: "Anciano",
  auxAtalaya: "Anciano",
  superReunionVidaMinisterio: "Anciano",
  encargadoAudioVideo: "sexoM",
  encargadoCuentas: "sexoM",
};
const NO_APLICA_ORGANIGRAMA = { id: "no-aplica", nombre: "No Aplica" };
let publicadoresOrganigrama = [];
let campoOrganigrama = null;
let organigramaGuardado = {};

function asignarOrganigrama(input, publicador) {
  input.value = publicador?.nombre || "";
  if (publicador) input.dataset.id = publicador.id;
  else delete input.dataset.id;
}

/** Switches the chart between read-only view and editable form. */
function modoOrganigrama(edicion) {
  document.querySelectorAll("#formOrganigrama .input-group button").forEach((b) => (b.disabled = !edicion));
  document.getElementById("editarOrganigrama").hidden = edicion;
  document.getElementById("cancelarOrganigrama").hidden = !edicion;
  document.getElementById("guardarOrganigrama").hidden = !edicion;
}

/** Shows the saved chart, discarding unsaved picks. */
function mostrarOrganigramaGuardado() {
  Object.keys(CAMPOS_ORGANIGRAMA).forEach((campo) => {
    asignarOrganigrama(
      document.getElementById(campo),
      [NO_APLICA_ORGANIGRAMA, ...publicadoresOrganigrama].find((pub) => pub.id === organigramaGuardado[campo]),
    );
  });
  modoOrganigrama(false);
}

function renderSelectorOrganigrama() {
  const texto = document.getElementById("buscadorOrganigrama").value.toLowerCase();
  const filtro = document.getElementById("filtroOrganigrama").value;
  // Only baptised publishers can hold a position.
  const candidatos = publicadoresOrganigrama.filter((pub) => {
    const estados = pub.estadoEspiritual || [];
    return !estados.includes("No bautizado") &&
      (filtro === "todos" ||
        (filtro === "sexoM" ? pub.sexo === "M"
          : filtro === "sexoF" ? pub.sexo === "F"
          : estados.includes(filtro))) &&
      pub.nombre.toLowerCase().includes(texto);
  });
  candidatos.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  // "No Aplica" is always first, whatever is searched.
  document.querySelector("#tablaSelectorOrganigrama tbody").replaceChildren(
    ...[NO_APLICA_ORGANIGRAMA, ...candidatos].map((pub) => {
      const fila = document.createElement("tr");
      fila.style.cursor = "pointer";
      fila.innerHTML = pub === NO_APLICA_ORGANIGRAMA
        ? `<td colspan="2">🚫 ${pub.nombre}</td>`
        : `<td>${escaparHtml(pub.nombre)}</td><td>${escaparHtml(pub.grupo)}</td>`;
      fila.addEventListener("click", () => {
        asignarOrganigrama(campoOrganigrama, pub);
        bootstrap.Modal.getInstance(document.getElementById("modalSelectorOrganigrama")).hide();
      });
      return fila;
    }),
  );
}

function abrirSelectorOrganigrama(campo) {
  campoOrganigrama = document.getElementById(campo);
  document.getElementById("buscadorOrganigrama").value = "";
  document.getElementById("filtroOrganigrama").value = CAMPOS_ORGANIGRAMA[campo];
  renderSelectorOrganigrama();
  bootstrap.Modal.getOrCreateInstance(document.getElementById("modalSelectorOrganigrama")).show();
}

async function iniciarOrganigrama() {
  try {
    publicadoresOrganigrama = await actualizarColecciones(["publicadores"], true);
    // Read from the server so a stale local copy is never saved back.
    organigramaGuardado = (await db.collection("configuracion").doc("global").get()).data()?.organigrama || {};
    mostrarOrganigramaGuardado();
    // Enabled only once loaded: saving before that would erase the chart.
    document.getElementById("editarOrganigrama").disabled = false;
  } catch (error) {
    console.error("Error al cargar el organigrama:", error);
    mostrarBanner("❌ No se pudo cargar el organigrama", "danger", false, 4000);
  }
}

document.getElementById("formOrganigrama").addEventListener("submit", async (event) => {
  event.preventDefault();
  const inputs = Object.keys(CAMPOS_ORGANIGRAMA).map((campo) => document.getElementById(campo));
  const faltantes = inputs.filter((input) => input.dataset.obligatorio !== undefined && !input.dataset.id);
  if (faltantes.length) {
    const nombres = faltantes.map((input) => input.dataset.obligatorio).join(", ");
    return mostrarBanner(`⚠️ Falta seleccionar: ${nombres}`, "warning", false, 5000);
  }

  const organigrama = Object.fromEntries(inputs.map((input) => [input.id, input.dataset.id || ""]));
  try {
    mostrarBanner("Guardando...", "info", true);
    await db.collection("configuracion").doc("global").set({ organigrama, actualizado: new Date() }, { merge: true });
    localStorage.removeItem("configuracion_congregacion");
    organigramaGuardado = organigrama;
    modoOrganigrama(false);
    mostrarBanner("Organigrama guardado ✅", "success", false, 3000);
  } catch (error) {
    console.error("Error al guardar el organigrama:", error);
    mostrarBanner("❌ Error al guardar el organigrama", "danger");
  }
});

document.getElementById("editarOrganigrama").addEventListener("click", () => modoOrganigrama(true));
document.getElementById("cancelarOrganigrama").addEventListener("click", mostrarOrganigramaGuardado);
iniciarOrganigrama();
