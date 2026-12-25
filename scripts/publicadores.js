async function activarSeleccionGrupo(grupo) {
  // Mostrar la columna de checkboxes solo en el grupo seleccionado
  const tabla = document.getElementById(`tablaGrupo${grupo}`);
  if (!tabla) return;

  // Mostrar la columna de checkboxes (activar)
  tabla
    .querySelectorAll(".checkbox-col")
    .forEach((th) => th.classList.remove("d-none"));

  // Mostrar los checkboxes por fila
  tabla.querySelectorAll("tbody tr").forEach((tr) => {
    const td = tr.querySelector("td.checkbox-col");
    if (td) {
      td.classList.remove("d-none");
    }
  });

  // Agregar barra de acción debajo de la tabla
  const wrapper = tabla.closest(".card");

  // Evitar duplicar botones
  if (wrapper.querySelector(".acciones-grupo")) return;

  const barra = document.createElement("div");
  barra.className = "acciones-grupo border-top p-2 bg-light text-end";
  const config = await cargarConfiguracionGlobal();
  let grupos = config.cantidadGrupos;

  barra.innerHTML = `
    <label for="nuevoGrupo${grupo}" class="me-2">Mover al grupo:</label>
    <select id="nuevoGrupo${grupo}" class="form-select d-inline-block w-auto me-2">
      ${[...Array(grupos).keys()]
      .map((i) => `<option value="${i + 1}">${i + 1}</option>`)
      .join("")}
    </select>
    <button class="btn btn-sm btn-outline-primary" onclick="moverPublicadoresDeGrupo(${grupo})">✔</button>
    <button class="btn btn-sm btn-outline-secondary ms-2" onclick="cancelarSeleccionGrupo(${grupo})">❌</button>
  `;

  wrapper.appendChild(barra);
}

async function actualizarYRecargar() {
  await actualizarColecciones(["publicadores"]);
  const config = await cargarConfiguracionGlobal();
  const grupos = config.cantidadGrupos;
  renderPublicadoresPorGrupo(grupos);
}

async function asignarAuxGrupo(id, grupo) {
  const confirmado = await confirmarAccion(
    `¿Asignar este publicador como 🤝 Auxiliar del grupo ${grupo}?`,
    { titulo: "Asignar auxiliar", textoConfirmar: "Asignar" },
  );

  if (!confirmado) return;

  try {
    mostrarBanner("Asignando auxiliar...", "info", true);

    const snapshot = await db
      .collection("publicadores")
      .where("grupo", "==", grupo)
      .where("auxGrupo", "==", true)
      .get();

    const cambios = [];

    snapshot.forEach((doc) => {
      if (doc.id !== id) {
        cambios.push(
          db
            .collection("publicadores")
            .doc(doc.id)
            .update({ auxGrupo: firebase.firestore.FieldValue.delete() })
        );
      }
    });

    cambios.push(
      db.collection("publicadores").doc(id).update({ auxGrupo: true })
    );

    await Promise.all(cambios);
    mostrarBanner("✅ Auxiliar asignado correctamente", "success", false, 3000);
    await actualizarYRecargar();
  } catch (err) {
    console.error("❌ Error asignando auxGrupo:", err);
    mostrarBanner("❌ Error al asignar auxiliar", "danger");
  }
}

async function asignarSuperGrupo(id, grupo) {
  const confirmado = await confirmarAccion(
    `¿Asignar este publicador como 🧑‍🏫 Superintendente del grupo ${grupo}?`,
    { titulo: "Asignar superintendente", textoConfirmar: "Asignar" },
  );

  if (!confirmado) return;

  try {
    mostrarBanner("Asignando superintendente...", "info", true);

    // 1. Buscar y remover anterior superintendente del grupo
    const snapshot = await db
      .collection("publicadores")
      .where("grupo", "==", grupo)
      .where("superGrupo", "==", true)
      .get();

    const cambios = [];

    snapshot.forEach((doc) => {
      if (doc.id !== id) {
        cambios.push(
          db
            .collection("publicadores")
            .doc(doc.id)
            .update({ superGrupo: firebase.firestore.FieldValue.delete() })
        );
      }
    });

    // 2. Asignar el nuevo
    cambios.push(
      db.collection("publicadores").doc(id).update({ superGrupo: true })
    );

    await Promise.all(cambios);
    mostrarBanner(
      "✅ Superintendente asignado correctamente",
      "success",
      false,
      3000
    );
    await actualizarYRecargar();
  } catch (err) {
    console.error("❌ Error asignando superGrupo:", err);
    mostrarBanner("❌ Error al asignar superintendente", "danger");
  }
}

// Group selected before a search forced the view to all groups.
let grupoAntesDeBuscar = null;

/** Hides the rows that don't match every typed word, ignoring accents and case. */
function filtrarFilasPublicadores() {
  const normalizar = (texto) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const palabras = normalizar(document.getElementById("buscadorPublicador").value).split(/\s+/).filter(Boolean);
  let total = 0;

  [...document.getElementById("tablasGrupos").children].forEach((grupo) => {
    let visibles = 0;
    grupo.querySelectorAll("tbody tr").forEach((tr) => {
      const nombre = normalizar(tr.querySelector("td:nth-child(2)")?.textContent.replace(/^\s*\d+\./, "") || "");
      tr.hidden = !palabras.every((palabra) => nombre.includes(palabra));
      if (!tr.hidden) visibles++;
    });
    grupo.hidden = palabras.length > 0 && !visibles;
    total += visibles;
  });

  document.getElementById("resultadoBusqueda").textContent = !palabras.length
    ? ""
    : total
      ? `${total} resultado${total === 1 ? "" : "s"}`
      : "Sin resultados";
}

async function buscarPublicador() {
  const buscando = document.getElementById("buscadorPublicador").value.trim() !== "";
  const filtro = document.getElementById("filtroGrupoPublicadores");
  const cantidadGrupos = filtro.options.length - 2;

  if (buscando && filtro.value !== "todos") {
    grupoAntesDeBuscar = filtro.value;
    filtro.value = "todos";
    await renderPublicadoresPorGrupo(cantidadGrupos);
  } else if (!buscando && grupoAntesDeBuscar !== null) {
    filtro.value = grupoAntesDeBuscar;
    grupoAntesDeBuscar = null;
    await renderPublicadoresPorGrupo(cantidadGrupos);
  }
  filtrarFilasPublicadores();
}

function cancelarSeleccionGrupo(grupo) {
  const tabla = document.getElementById(`tablaGrupo${grupo}`);
  if (!tabla) return;

  tabla
    .querySelectorAll(".checkbox-col")
    .forEach((th) => th.classList.add("d-none"));
  tabla.querySelectorAll("tbody tr").forEach((tr) => {
    const td = tr.querySelector("td.checkbox-col");
    if (td) td.classList.add("d-none");
  });

  // Quitar barra de acción
  const wrapper = tabla.closest(".card");
  const barra = wrapper.querySelector(".acciones-grupo");
  if (barra) barra.remove();
}

function controlarDesactivacionPrivilegios() {
  const valoresSeleccionados = Array.from(
    document.querySelectorAll(".estadoEspiritual:checked")
  ).map((cb) => cb.value);

  const bloquear = valoresSeleccionados.includes("Inactivo");

  // Deshabilitar todo menos los dos especiales
  document.querySelectorAll(".estadoEspiritual").forEach((cb) => {
    if (cb.value !== "Inactivo") {
      cb.disabled = bloquear;
      if (bloquear) cb.checked = false;
    }
  });
  document.querySelectorAll(".privilegios").forEach((cb) => {
    cb.disabled = bloquear;
    if (bloquear) cb.checked = false;
  });
}

async function descargarListadoPublicadores() {
  const cache = JSON.parse(localStorage.getItem("firebase_publicadores")) || [];
  if (cache.length === 0) return alert("⚠️ No hay publicadores en memoria.");

  mostrarBanner("Generando Excel...", "info", true);
  try {
    await cargarExcelJS();
    const config = await cargarConfiguracionGlobal();
    const grupos = [...new Set(cache.map((pub) => Number(pub.grupo)).filter((g) => g > 0))]
      .sort((a, b) => a - b)
      .map((numero) => ({
        numero,
        lista: ordenarPublicadoresGrupo(cache.filter((pub) => Number(pub.grupo) === numero), numero),
      }));

    const libro = new ExcelJS.Workbook();
    const hoja = libro.addWorksheet("Grupos", {
      views: [{ state: "frozen", ySplit: 4, showGridLines: false }],
      pageSetup: {
        paperSize: 1,
        orientation: "landscape",
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 1,
        horizontalCentered: true,
        margins: { left: 0.3, right: 0.3, top: 0.3, bottom: 0.3, header: 0, footer: 0 },
      },
    });
    grupos.forEach((_, i) => {
      hoja.getColumn(i + 1).width = 32;
    });

    const borde = { style: "thin", color: { argb: "FFBFBFBF" } };
    const pintar = (cell, { fondo, letra = "FF000000", negrita = false, tamano = 11, alinear = "left" } = {}) => {
      cell.font = { name: "Calibri", size: tamano, bold: negrita, color: { argb: letra } };
      cell.alignment = { horizontal: alinear, vertical: "middle" };
      if (fondo) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fondo } };
    };

    const fecha = new Date().toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
    [
      [`Listado de grupos - Cong. ${config?.nombreCongregacion || ""}`, { letra: "FF1F4E79", negrita: true, tamano: 18 }],
      [`Actualizado el ${fecha}`, { letra: "FF595959" }],
      ["🔶 Superintendente de grupo    🔷 Auxiliar de grupo    🔴 Precursor regular    🟡 Precursor auxiliar indefinido    🟢 Precursor auxiliar este mes    🟠 Anciano    🔵 Siervo ministerial    ⚫ Inactivo    🟣 No bautizado", { tamano: 10 }],
    ].forEach(([texto, estilo], i) => {
      hoja.mergeCells(i + 1, 1, i + 1, Math.max(grupos.length, 1));
      const cell = hoja.getCell(i + 1, 1);
      cell.value = texto;
      pintar(cell, { ...estilo, alinear: "center" });
    });
    hoja.getRow(1).height = 28;
    hoja.getRow(3).height = 20;

    const filas = Math.max(0, ...grupos.map((grupo) => grupo.lista.length));
    grupos.forEach(({ numero, lista }, columna) => {
      const encabezado = hoja.getCell(4, columna + 1);
      encabezado.value = `Grupo ${numero} (${lista.length})`;
      pintar(encabezado, { fondo: "FF1F4E79", letra: "FFFFFFFF", negrita: true, tamano: 13, alinear: "center" });
      encabezado.border = { top: borde, left: borde, bottom: borde, right: borde };

      for (let i = 0; i < filas; i++) {
        const cell = hoja.getCell(i + 5, columna + 1);
        const pub = lista[i];
        if (pub) cell.value = `${i + 1}. ${getClaseFila(pub, numero)} ${pub.nombre || ""}`.replace(/ {2,}/g, " ");
        pintar(cell, { fondo: i % 2 ? "FFF2F2F2" : "FFFFFFFF" });
        cell.border = { top: borde, left: borde, bottom: borde, right: borde };
      }
    });
    hoja.getRow(4).height = 22;

    await descargarLibro(libro, `Listado_Publicadores_${new Date().toISOString().slice(0, 10)}.xlsx`);
    cerrarBanner();
  } catch (error) {
    console.error("Error al generar el listado de grupos:", error);
    cerrarBanner();
    mostrarBanner("❌ No se pudo generar el Excel", "danger", false, 4000);
  }
}

async function descargarDatosContacto() {
  if (typeof html2pdf !== "function") {
    mostrarBanner("❌ No se pudo cargar el generador de PDF", "danger", false, 4000);
    return;
  }
  mostrarBanner("Generando PDF...", "info", true);
  const raiz = document.createElement("div");
  try {
    const snapshot = await db.collection("publicadores").get();
    const publicadores = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter((pub) => Number(pub.grupo) > 0 && pub.nombre !== "No Aplica");
    const grupos = [...new Set(publicadores.map((pub) => Number(pub.grupo)))].sort((a, b) => a - b);
    const escapar = (valor) => escaparHtml(String(valor || ""));
    raiz.style.cssText = "position:fixed;left:-10000px;top:0;width:196mm;background:#fff";
    raiz.innerHTML = `<style>
      .datos-contacto{display:flow-root;width:195.9mm;font-family:Calibri,Candara,Arial,sans-serif;color:#000;font-size:11pt}
      .datos-contacto h1{text-align:center;font-size:16pt;font-weight:bold;margin:0 0 6mm}
      .datos-contacto h2{color:#2e5c9a;font-size:15pt;font-weight:bold;margin:6mm 0 4mm;padding-bottom:1mm;border-bottom:1px solid #555}
      .datos-contacto .contacto{margin-bottom:4mm;font-size:10pt;line-height:1.3}
      .datos-contacto .nombre{font-weight:bold;font-size:12pt}
    </style>`;
    document.body.append(raiz);
    // Fill each page up to the printable height; every group starts on a new one.
    const altoMaximo = (250 * 96) / 25.4;
    for (const grupo of grupos) {
      let pagina;
      publicadores
        .filter((pub) => Number(pub.grupo) === grupo)
        .sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""))
        .forEach((pub, i) => {
          const contacto = `<div class="contacto"><div class="nombre">${escapar(pub.nombre)}</div><div><i>Teléfono:</i> ${escapar(pub.telefono)}</div><div><i>Dirección:</i> ${escapar(pub.direccion)}</div>${pub.notas?.trim() ? `<div><i>Notas:</i> ${escapar(pub.notas.trim()).replace(/\r?\n/g, "<br>")}</div>` : ""}</div>`;
          pagina?.insertAdjacentHTML("beforeend", contacto);
          if (pagina && pagina.offsetHeight <= altoMaximo) return;
          pagina?.lastElementChild.remove();
          const titulo = grupo === grupos[0] ? "<h1>Datos de contacto de los publicadores</h1>" : "";
          pagina = document.createElement("div");
          pagina.className = "datos-contacto";
          pagina.innerHTML = (i ? "" : `${titulo}<h2>Grupo ${grupo}:</h2>`) + contacto;
          raiz.append(pagina);
        });
    }
    // One canvas per page: slicing a single tall canvas drifts and cuts text.
    const [primera, ...resto] = raiz.querySelectorAll(".datos-contacto");
    let trabajo = html2pdf()
      .set({
        margin: [12, 10],
        filename: `Datos_Contacto_Publicadores_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: "jpeg", quality: 0.85 },
        html2canvas: { scale: 2, backgroundColor: "#ffffff" },
        jsPDF: { unit: "mm", format: "letter", orientation: "portrait" },
        pagebreak: { mode: ["css", "legacy"], avoid: [".contacto", "h2"] },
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
    console.error("Error al generar el listado de contacto:", error);
    cerrarBanner();
    mostrarBanner("❌ No se pudo generar el PDF", "danger", false, 4000);
  } finally {
    raiz.remove();
  }
}

async function cargarExcelJS() {
  if (!window.ExcelJS) await cargarScript("https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js");
}

async function descargarLibro(libro, nombre) {
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(new Blob([await libro.xlsx.writeBuffer()]));
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}

async function descargarVaronesPrivilegios() {
  mostrarBanner("Generando Excel...", "info", true);
  try {
    await cargarExcelJS();
    const [snapshot, config] = await Promise.all([db.collection("publicadores").get(), cargarConfiguracionGlobal()]);
    const varones = snapshot.docs
      .map((doc) => doc.data())
      .filter((pub) => pub.sexo === "M" && pub.nombre !== "No Aplica")
      .sort((a, b) => (a.nombre || "").localeCompare(b.nombre || "", "es"));

    // [privilege id, column width, highlighted header]; headers come from the publisher form.
    const columnas = [
      ["asignaciones", 17.4],
      ["acomodador", 14.8],
      ["pdteFds", 13.3],
      ["oracion", 12],
      ["lecturaLibro", 11.4],
      ["lecturaAtalaya", 13],
      ["capitan", 13.6],
      ["pdteVida", 13.6, true],
      ["tesoros", 14.8, true],
      ["perlas", 14.8, true],
      ["nuestraVida", 12.1, true],
      ["estudioLibro", 14, true],
      ["consejAux", 11.4, true],
    ];
    const relleno = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb }, bgColor: { argb } });
    const borde = { style: "thin", color: { argb: "FF61CBF3" } };
    const celda = (cell, argb) => {
      cell.border = { top: borde, left: borde, bottom: borde, right: borde };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      if (argb) cell.fill = relleno(argb);
    };

    const libro = new ExcelJS.Workbook();
    const hoja = libro.addWorksheet("Varones", {
      views: [{ state: "frozen", ySplit: 1 }],
      pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });
    [11.4, 29.8, 17, ...columnas.map(([, ancho]) => ancho)].forEach((ancho, i) => {
      hoja.getColumn(i + 1).width = ancho;
    });

    const encabezado = hoja.getRow(1);
    encabezado.height = 45;
    const titulos = columnas.map(([id]) => document.querySelector(`label[for="${id}"]`).textContent.trim().toUpperCase());
    ["NOMBRE", "PRIVILEGIO", ...titulos].forEach((titulo, i) => {
      const cell = encabezado.getCell(i + 2);
      cell.value = titulo;
      cell.font = { bold: true };
      celda(cell, columnas[i - 2]?.[2] ? "FFF1A983" : null);
    });

    varones.forEach((pub, indice) => {
      const estados = pub.estadoEspiritual || [];
      const privilegios = pub.privilegiosCongregacion || [];
      const cargo = estados.includes("Anciano")
        ? "ANCIANO"
        : estados.includes("Siervo ministerial")
          ? "MINISTERIAL"
          : estados.includes("No bautizado")
            ? "P. NO BAUTIZADO"
            : "PUBLICADOR";
      const fila = hoja.getRow(indice + 2);
      [(pub.nombre || "").toUpperCase(), cargo, ...columnas.map(([id]) => (privilegios.includes(id) ? "SI" : "NO"))].forEach(
        (valor, i) => {
          const cell = fila.getCell(i + 2);
          cell.value = valor;
          // Names and roles are banded; the SI/NO grid is always tinted.
          celda(cell, i > 1 || indice % 2 === 0 ? "FFC0E4F5" : null);
        },
      );
    });

    if (varones.length) {
      hoja.addConditionalFormatting({
        ref: `D2:P${varones.length + 1}`,
        rules: [{ type: "cellIs", operator: "equal", formulae: ['"SI"'], style: { fill: relleno("FF8ED973") } }],
      });
    }

    await descargarLibro(libro, `LISTADO VARONES ${(config?.nombreCongregacion || "").toUpperCase()} ${new Date().getFullYear()}.xlsx`);
    cerrarBanner();
  } catch (error) {
    console.error("Error al generar el listado de varones:", error);
    cerrarBanner();
    mostrarBanner("❌ No se pudo generar el Excel", "danger", false, 4000);
  }
}

async function descargarPublicadoresPorCampos() {
  mostrarBanner("Generando Excel...", "info", true);
  try {
    await cargarExcelJS();
    const [snapshot, config] = await Promise.all([db.collection("publicadores").get(), cargarConfiguracionGlobal()]);
    const publicadores = snapshot.docs
      .map((doc) => doc.data())
      .filter((pub) => pub.nombre !== "No Aplica")
      .sort((a, b) => (a.nombre || "").localeCompare(b.nombre || "", "es"));

    // Category names come from the publisher form.
    const categorias = [
      ...[...document.querySelectorAll(".estadoEspiritual")].map((cb) => ({
        seccion: "Estado espiritual",
        campo: "estadoEspiritual",
        valor: cb.value,
        color: "FF1F4E79",
        titulo: cb.labels[0].textContent.trim(),
      })),
      ...[...document.querySelectorAll(".privilegios")].map((cb) => ({
        seccion: "Privilegios de congregación",
        campo: "privilegiosCongregacion",
        valor: cb.id,
        color: "FF375623",
        titulo: cb.labels[0].textContent.trim(),
      })),
    ];

    const borde = { style: "thin", color: { argb: "FFBFBFBF" } };
    const pintar = (cell, { fondo, letra = "FF000000", negrita = false, tamano = 11, alinear = "left" } = {}) => {
      cell.font = { name: "Calibri", size: tamano, bold: negrita, color: { argb: letra } };
      cell.alignment = { horizontal: alinear, vertical: "middle", indent: alinear === "left" ? 1 : 0 };
      cell.border = { top: borde, left: borde, bottom: borde, right: borde };
      if (fondo) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fondo } };
    };
    const banda = (indice) => (indice % 2 ? "FFF2F2F2" : "FFFFFFFF");
    const libro = new ExcelJS.Workbook();
    const nuevaHoja = (nombre, anchos, color, titulo, subtitulo) => {
      const hoja = libro.addWorksheet(nombre, {
        properties: { tabColor: { argb: color } },
        views: [{ state: "frozen", ySplit: 3, showGridLines: false }],
        pageSetup: { paperSize: 1, fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, printTitlesRow: "1:3" },
      });
      anchos.forEach((ancho, i) => {
        hoja.getColumn(i + 1).width = ancho;
      });
      const ultima = String.fromCharCode(64 + anchos.length);
      [titulo, subtitulo].forEach((texto, i) => {
        hoja.mergeCells(`A${i + 1}:${ultima}${i + 1}`);
        hoja.getCell(`A${i + 1}`).value = texto;
      });
      pintar(hoja.getCell("A1"), { fondo: color, letra: "FFFFFFFF", negrita: true, tamano: 15, alinear: "center" });
      pintar(hoja.getCell("A2"), { fondo: "FFD9E1F2", alinear: "center" });
      hoja.getRow(1).height = 30;
      hoja.getRow(2).height = 18;
      return hoja;
    };
    const encabezar = (hoja, numero, titulos, color) => {
      titulos.forEach((titulo, i) => {
        const cell = hoja.getRow(numero).getCell(i + 1);
        cell.value = titulo;
        pintar(cell, { fondo: color, letra: "FFFFFFFF", negrita: true, alinear: "center" });
      });
      hoja.getRow(numero).height = 20;
    };

    const fecha = new Date().toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
    const resumen = nuevaHoja(
      "Resumen",
      [44, 12],
      "FF1F4E79",
      `Listado de privilegios - Cong. ${config?.nombreCongregacion || ""}`,
      `Generado el ${fecha}`,
    );
    let filaResumen = 3;
    let seccionActual = "";

    categorias.forEach(({ seccion, campo, valor, color, titulo }) => {
      const lista = publicadores.filter((pub) => pub[campo]?.includes(valor));
      // Excel sheet names: 31 characters at most, without these symbols.
      const nombreHoja = titulo.replace(/[\\/*?:[\]]/g, "-").slice(0, 31);

      if (seccion !== seccionActual) {
        if (seccionActual) filaResumen++;
        seccionActual = seccion;
        encabezar(resumen, filaResumen++, [seccion, "Total"], color);
      }
      const nombreCelda = resumen.getRow(filaResumen).getCell(1);
      const totalCelda = resumen.getRow(filaResumen).getCell(2);
      nombreCelda.value = { text: titulo, hyperlink: `#'${nombreHoja}'!A1` };
      totalCelda.value = lista.length;
      pintar(nombreCelda, { fondo: banda(filaResumen), letra: "FF0563C1" });
      pintar(totalCelda, { fondo: banda(filaResumen), negrita: true, alinear: "center" });
      filaResumen++;

      const hoja = nuevaHoja(
        nombreHoja,
        [7, 42, 12],
        color,
        titulo,
        `${lista.length} publicador${lista.length === 1 ? "" : "es"}`,
      );
      encabezar(hoja, 3, ["N.°", "Nombre", "Grupo"], color);
      lista.forEach((pub, i) => {
        const fila = hoja.getRow(i + 4);
        [i + 1, pub.nombre || "Sin nombre", Number(pub.grupo) || "-"].forEach((dato, columna) => {
          const cell = fila.getCell(columna + 1);
          cell.value = dato;
          pintar(cell, { fondo: banda(i), alinear: columna === 1 ? "left" : "center" });
        });
        fila.height = 18;
      });
      if (lista.length) hoja.autoFilter = `A3:C${lista.length + 3}`;
    });

    await descargarLibro(libro, "Pub-por-privilegios.xlsx");
    cerrarBanner();
  } catch (error) {
    console.error("Error al generar el listado de privilegios:", error);
    cerrarBanner();
    mostrarBanner("❌ No se pudo generar el Excel", "danger", false, 4000);
  }
}

/** Switches the publisher modal between read-only view and editable form. */
function modoModalPublicador(soloLectura, titulo) {
  document.getElementById("camposPublicador").disabled = soloLectura;
  document.getElementById("btnEditarPublicador").hidden = !soloLectura;
  document.getElementById("btnGuardarPublicador").hidden = soloLectura;
  document.getElementById("btnCerrarPublicador").textContent = soloLectura ? "❌ Cerrar" : "❌ Cancelar";
  document.getElementById("modalPublicadorLabel").innerText = titulo;
}

async function verPublicador(id) {
  try {
    // Read from Firestore, not the localStorage cache: a stale cache would overwrite newer data on save.
    const doc = await db.collection("publicadores").doc(id).get();
    if (!doc.exists) {
      alert("❌ Publicador no encontrado.");
      return;
    }
    const pub = { id: doc.id, ...doc.data() };

    // Guardar ID de edición
    form.setAttribute("data-edicion-id", id);
    form.reset();
    document.getElementById("camposPublicador").disabled = false;

    // Rellenar campos
    document.getElementById("nombre").value = pub.nombre || "";
    document.getElementById("emailPublicador").value = pub.email || "";
    document.getElementById("fechaNacimiento").value =
      pub.fechaNacimiento || "";
    document.getElementById("fechaBautismo").value = pub.fechaBautismo || "";
    document.getElementById("sexo").value = pub.sexo || "";
    document.getElementById("telefono").value = pub.telefono || "";
    document.getElementById("direccion").value = pub.direccion || "";
    document.getElementById("notas").value = pub.notas || "";
    document
      .querySelector(`input[name="esperanza"][value="${pub.esperanza}"]`)
      ?.click();
    document.getElementById("grupo").value = pub.grupo || "";

    // Privilegios
    const estado = pub.estadoEspiritual || [];
    const normalizados = estado.map((v) => v?.toLowerCase().replace(" ", ""));
    document.querySelectorAll(".estadoEspiritual").forEach((cb) => {
      const valor = cb.value.toLowerCase().replace(" ", "");
      cb.checked = normalizados.includes(valor);
    });

    // Precursorado por mes
    const cb = document.getElementById("precAuxiliarMes");
    if (cb) {
      cb.checked = pub.mesesAuxiliar?.length > 0;
      toggleMesesAuxiliar(cb);
    }
    const hoy = new Date();
    (pub.mesesAuxiliar || []).forEach((item) => {
      try {
        const [anio, mes] = item.split("-");
        const fecha = new Date(Number(anio), Number(mes) - 1, 1);
        const dias = (hoy - fecha) / (1000 * 60 * 60 * 24);
        if (dias >= 0 && dias <= 120) {
          const idMes = `mes-${Number(mes)}`; // 🔥 corregido
          const cb = document.getElementById(idMes);
          if (cb) cb.checked = true;
        }
      } catch (e) {
        console.error("Error procesando mes:", item, e);
      }
    });

    // Privilegios de congregación
    const privCong = pub.privilegiosCongregacion || [];
    document.querySelectorAll(".privilegios").forEach((cb) => {
      cb.checked = privCong.includes(cb.id);
    });
    controlarDesactivacionPrivilegios();
    // Mostrar el modal
    modoModalPublicador(true, "👁 Datos del publicador");
    const modal = new bootstrap.Modal(
      document.getElementById("modalPublicador")
    );
    modal.show();
  } catch (err) {
    mostrarBanner("❌ Ocurrió un error al cargar los datos del publicador.", danger)
    alert();
  }
}

async function eliminarPublicador(id, nombre = "el publicador") {
  const confirmado = await confirmarAccion(
    `¿Estás seguro de que deseas eliminar a ${nombre}? Esta acción no se puede deshacer.`,
    { titulo: "Eliminar publicador", textoConfirmar: "Eliminar", claseConfirmar: "btn-danger" },
  );

  if (!confirmado) return;

  try {
    mostrarBanner("Eliminando publicador...", "info", true);

    await db.collection("publicadores").doc(id).delete();

    // Eliminar del localStorage
    const cache = localStorage.getItem("firebase_publicadores");
    if (cache) {
      const lista = JSON.parse(cache).filter((p) => p.id !== id);
      localStorage.setItem("firebase_publicadores", JSON.stringify(lista));
    }

    mostrarBanner(
      "✅ Publicador eliminado correctamente",
      "success",
      false,
      3000
    );

    // Volver a renderizar
    const config = await cargarConfiguracionGlobal();
    const grupos = config.cantidadGrupos;
    renderPublicadoresPorGrupo(grupos);
  } catch (err) {
    console.error("Error al eliminar:", err);
    mostrarBanner("❌ Error al eliminar el publicador", "danger");
  }
}

function generarIconos(estados) {
  const e = estados.map((e) => e.toLowerCase());
  let out = "";
  if (e.includes("anciano")) out += "🧔";
  if (e.includes("siervo ministerial")) out += " 👔";
  if (e.includes("precursor regular")) out += " 🌱";
  if (e.includes("precursor especial")) out += " 🌿";
  if (e.includes("misionero-campo") || e.includes("misionero")) out += " 📕";
  if (e.includes("inactivo")) out += " 🚫";
  if (e.includes("no bautizado")) out += " ❌";
  return out;
}

function getClaseFila(pub, grupo) {
  let hoy = new Date
  let fecha = `${hoy.getFullYear()}-${hoy.getMonth() + 1}`;
  let icons = "";
  if (pub.superGrupo == true) icons += "🔶";
  if (pub.auxGrupo == true) icons += "🔷";
  if ((pub.estadoEspiritual || []).includes("Precursor regular")) icons += "🔴";
  if ((pub.estadoEspiritual || []).includes("Precursor auxiliar"))
    icons += "🟡";
  if ((pub.mesesAuxiliar || []).includes(fecha))
    icons += "🟢";
  if ((pub.estadoEspiritual || []).includes("Anciano")) icons += "🟠";
  if ((pub.estadoEspiritual || []).includes("Siervo ministerial"))
    icons += "🔵";
  if ((pub.estadoEspiritual || []).includes("Inactivo")) icons += "⚫";
  if ((pub.estadoEspiritual || []).includes("No bautizado")) icons += "🟣";
  return icons;
}

async function iniciarPublicadores() {
  const filtroGrupo = document.getElementById("filtroGrupoPublicadores");
  const config = await cargarConfiguracionGlobal();
  if (!config) {
    mostrarBanner("⚠️ Primero configura la congregación", "warning", false, 4000);
    return;
  }
  const grupos = Number(config.cantidadGrupos) || 0;
  const selectGrupo = document.getElementById("grupo");
  selectGrupo.replaceChildren(
    new Option("Selecciona grupo...", ""),
    new Option("No publicadores", "0"),
    ...Array.from({ length: grupos }, (_, indice) => {
      const numeroGrupo = indice + 1;
      return new Option(`Grupo ${numeroGrupo}`, String(numeroGrupo));
    }),
  );

  filtroGrupo.replaceChildren(new Option("Todos", "todos"));
  for (let i = 1; i <= grupos; i++) {
    filtroGrupo.add(new Option(`Grupo ${i}`, String(i)));
  }
  filtroGrupo.add(new Option("No publicadores", "0"));
  filtroGrupo.addEventListener("change", () => renderPublicadoresPorGrupo(grupos));
  const guardado = localStorage.getItem("firebase_publicadores");
  await renderPublicadoresPorGrupo(grupos);
  if (!guardado) return;
  // Painted from cache first; now pick up changes saved on other devices.
  await actualizarColecciones(["publicadores"], true);
  if (localStorage.getItem("firebase_publicadores") !== guardado) {
    await renderPublicadoresPorGrupo(grupos);
  }
}

function limpiarBusquedaPublicador() {
  document.getElementById("buscadorPublicador").value = "";
  buscarPublicador();
}

async function moverPublicadoresDeGrupo(grupoOrigen) {
  const tabla = document.getElementById(`tablaGrupo${grupoOrigen}`);
  const checkboxes = tabla.querySelectorAll(
    "tbody tr input[type='checkbox']:checked"
  );

  const nuevoGrupo = parseInt(
    document.getElementById(`nuevoGrupo${grupoOrigen}`).value
  );

  if (!nuevoGrupo || isNaN(nuevoGrupo)) {
    alert("⚠️ Debes seleccionar un grupo destino válido.");
    return;
  }

  if (checkboxes.length === 0) {
    alert("⚠️ No hay publicadores seleccionados.");
    return;
  }

  const confirmacion = await confirmarAccion(
    `¿Mover ${checkboxes.length} publicadores al grupo ${nuevoGrupo}?`,
    { titulo: "Mover publicadores", textoConfirmar: "Mover" },
  );
  if (!confirmacion) return;

  try {
    mostrarBanner("Moviendo publicadores...", "info", true);

    const cambios = [];

    checkboxes.forEach((cb) => {
      const row = cb.closest("tr");
      const id = row.getAttribute("data-id");
      cambios.push(
        db.collection("publicadores").doc(id).update({ grupo: nuevoGrupo })
      );
    });

    await Promise.all(cambios);

    mostrarBanner(
      `✅ ${checkboxes.length} publicadores movidos al grupo ${nuevoGrupo}`,
      "success",
      false,
      4000
    );

    // Actualiza datos
    await actualizarYRecargar();
  } catch (err) {
    console.error("❌ Error al mover publicadores:", err);
    mostrarBanner("❌ Error al mover publicadores", "danger");
  }
}

function nuevoPublicador() {
  modoModalPublicador(false, "➕ Crear nuevo publicador");
  form.removeAttribute("data-edicion-id");
  form.reset();
  toggleMesesAuxiliar(document.getElementById("precAuxiliarMes"));
  controlarDesactivacionPrivilegios();
  const modal = new bootstrap.Modal(document.getElementById("modalPublicador"));
  modal.show();
}

function renderFila(pub, index, grupoNumero) {
  const id = pub.id;
  const nombre = pub.nombre || "Sin nombre";
  const iconos = getClaseFila(pub, grupoNumero);

  return `
    <tr data-id="${id}" data-grupo="${grupoNumero}">
      <td class="d-none checkbox-col"><input type="checkbox" class="form-check-input"></td>
      <td>${index + 1}. ${iconos} ${escaparHtml(nombre)}</td>
      <td>
        <div class="dropdown text-end">
          <button class="btn btn-sm btn-outline-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
            ⋮
          </button>
          <ul class="dropdown-menu dropdown-menu-end">
            <li><button class="dropdown-item" onclick="verPublicador('${id}')">👁 Ver</button></li>
            <li><button class="dropdown-item" onclick="asignarSuperGrupo('${id}', ${grupoNumero})">🔶 Superintendente de grupo</button></li>
            <li><button class="dropdown-item" onclick="asignarAuxGrupo('${id}', ${grupoNumero})">🔷 Auxiliar de grupo</button></li>
            <li><hr class="dropdown-divider"></li>
            <li><button class="dropdown-item text-danger" onclick="eliminarPublicador('${id}', ${escaparHtml(JSON.stringify(nombre))})">🗑️ Eliminar</button></li>
          </ul>
        </div>
      </td>
    </tr>
  `;
}

async function renderPublicadoresPorGrupo(grupos) {
  const contenedor = document.getElementById("tablasGrupos");
  contenedor.innerHTML = ""; // Limpiar contenido anterior

  mostrarBanner("Cargando información...", "info", true);
  // Intentar leer desde localStorage
  const cache = localStorage.getItem("firebase_publicadores");
  let publicadores = [];

  if (cache) {
    publicadores = JSON.parse(cache);
    console.log("✅ Datos cargados desde localStorage.");
  } else {
    // Si no hay cache, cargar y guardar
    publicadores = await actualizarColecciones(["publicadores"], true);
  }

  const filtroGrupo = document.getElementById("filtroGrupoPublicadores")?.value || "todos";
  const gruposVisibles = filtroGrupo === "todos"
    ? Array.from({ length: grupos }, (_, index) => index + 1)
    : [Number(filtroGrupo)].filter((grupo) => grupo > 0);

  for (const g of gruposVisibles) {
    const grupoPublicadores = ordenarPublicadoresGrupo(
      publicadores.filter((p) => Number(p.grupo) === g),
      g
    );
    const tablaId = `tablaGrupo${g}`;

    const card = document.createElement("div");
    card.className = "col-12";

    card.innerHTML = `
      <div class="card card-shadow">
        <div class="card-header d-flex justify-content-between align-items-center group-header-color">
          <strong>Grupo ${g}</strong>
          <button class="btn btn-sm btn-outline-secondary" type="button" onclick="activarSeleccionGrupo(${g})" title="Mover publicadores" aria-label="Mover publicadores"><span aria-hidden="true">🔁</span><span class="visually-hidden">Mover publicadores</span></button>
        </div>
        <div class="card-body p-0">
          <table class="table table-hover mb-0" id="${tablaId}">
            <thead class="table-light">
              <tr>
                <th class="d-none checkbox-col">✓</th>
                <th>Nombre</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${grupoPublicadores
        .map((pub, index) => renderFila(pub, index, g))
        .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    contenedor.appendChild(card);
  }

  if (filtroGrupo === "todos" || filtroGrupo === "0") {
    // Tabla No publicadores
    const grupoPublicadores = ordenarPublicadoresGrupo(
      publicadores.filter((p) => Number(p.grupo) === 0),
      0
    );
    const tablaId = `tablaGrupo0`;
    const card = document.createElement("div");
    card.className = "col-12";

    card.innerHTML = `
    <div class="card card-shadow">
      <div class="card-header d-flex justify-content-between align-items-center group-header-color">
        <strong>No publicadores</strong>
        <button class="btn btn-sm btn-outline-secondary" type="button" onclick="activarSeleccionGrupo(0)" title="Mover publicadores" aria-label="Mover publicadores"><span aria-hidden="true">🔁</span><span class="visually-hidden">Mover publicadores</span></button>
      </div>
      <div class="card-body p-0">
        <table class="table table-hover mb-0" id="${tablaId}">
          <thead class="table-light">
            <tr>
              <th class="d-none checkbox-col">✓</th>
              <th>Nombre</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${grupoPublicadores
        .map((pub, index) => renderFila(pub, index, 0))
        .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
    contenedor.appendChild(card);
  }
  filtrarFilasPublicadores();
  cerrarBanner();
}

function toggleMesesAuxiliar(el) {
  const contenedor = document.getElementById("mesesAuxiliar");

  if (el.checked) {
    contenedor.removeAttribute('hidden');
  } else {
    contenedor.setAttribute("hidden", true);

    // limpiar meses
    document.querySelectorAll(".mes-aux").forEach((m) => (m.checked = false));
  }
}

function describirCambiosPublicador(anterior, nuevo) {
  if (!anterior) return "";
  const cambios = [];
  const diferenciaListas = (valorAnterior, valorNuevo) => {
    const antes = new Set(Array.isArray(valorAnterior) ? valorAnterior : []);
    const despues = new Set(Array.isArray(valorNuevo) ? valorNuevo : []);
    return {
      agregados: [...despues].filter((valor) => !antes.has(valor)),
      quitados: [...antes].filter((valor) => !despues.has(valor)),
    };
  };
  const describirLista = (titulo, valoresAnteriores, valoresNuevos, etiqueta = (valor) => valor) => {
    const diferencia = diferenciaListas(valoresAnteriores, valoresNuevos);
    if (!diferencia.agregados.length && !diferencia.quitados.length) return;
    const partes = [];
    if (diferencia.agregados.length) {
      partes.push(`se agregó ${diferencia.agregados.map(etiqueta).join(", ")}`);
    }
    if (diferencia.quitados.length) {
      partes.push(`se quitó ${diferencia.quitados.map(etiqueta).join(", ")}`);
    }
    cambios.push(`${titulo}: ${partes.join(" y ")}`);
  };

  describirLista("Estado espiritual", anterior.estadoEspiritual, nuevo.estadoEspiritual);
  describirLista(
    "Privilegios de congregación",
    anterior.privilegiosCongregacion,
    nuevo.privilegiosCongregacion,
    (id) => document.querySelector(`label[for="${id}"]`)?.textContent.trim() || id,
  );
  describirLista(
    "Meses como precursor auxiliar",
    anterior.mesesAuxiliar,
    nuevo.mesesAuxiliar,
    (fecha) => {
      const [anio, mes] = String(fecha).split("-").map(Number);
      const nombreMes = new Intl.DateTimeFormat("es-CO", { month: "long" }).format(new Date(anio, mes - 1, 1));
      return `${nombreMes} ${anio}`;
    },
  );
  return cambios.join(". ");
}

const form = document.getElementById("formPublicador");
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  mostrarBanner("Guardando...", "info", true);

  const idEdicion = form.getAttribute("data-edicion-id");

  const nombre = document.getElementById("nombre").value.trim();
  const email = document.getElementById("emailPublicador").value.trim().toLowerCase();
  const fechaNacimiento =
    document.getElementById("fechaNacimiento").value || null;
  const fechaBautismo = document.getElementById("fechaBautismo").value || null;
  const sexo = document.getElementById("sexo").value;
  const telefono = document.getElementById("telefono").value.trim();
  const direccion = document.getElementById("direccion").value.trim();
  const notas = document.getElementById("notas").value;
  const esperanza = document.querySelector(
    'input[name="esperanza"]:checked'
  )?.value;
  const grupo = document.getElementById("grupo").value || null;

  const estadoEspiritual = [];
  document.querySelectorAll(".estadoEspiritual").forEach((cb) => {
    if (cb.checked) estadoEspiritual.push(cb.value);
  });

  const privilegiosCongregacion = [];
  document.querySelectorAll(".privilegios").forEach((cb) => {
    if (cb.checked) privilegiosCongregacion.push(cb.id);
  });

  const hoy = new Date()
  const mesesAuxiliar = [];
  document.querySelectorAll(".mes-aux").forEach((cb) => {
    if (cb.checked) {
      let year =
        Number(cb.value) < hoy.getMonth() - 3
          ? hoy.getFullYear() + 1
          : hoy.getFullYear();

      mesesAuxiliar.push(`${year}-${cb.value}`)
    };
  });

  const data = {
    nombre,
    email: email || null,
    fechaNacimiento,
    fechaBautismo,
    sexo,
    esperanza,
    grupo,
    telefono,
    direccion,
    notas,
    estadoEspiritual,
    privilegiosCongregacion,
    mesesAuxiliar
  };

  try {
    if (idEdicion) {
      const publicadorRef = db.collection("publicadores").doc(idEdicion);
      const snapshotAnterior = await publicadorRef.get();
      const anterior = snapshotAnterior.exists ? snapshotAnterior.data() : null;
      const descripcionCambios = describirCambiosPublicador(anterior, data);
      const batch = db.batch();
      batch.update(publicadorRef, data);
      if (descripcionCambios) {
        const registroAccion = db.collection("historialEstadosPublicadores").doc();
        batch.set(registroAccion, {
          publicadorId: idEdicion,
          nombre: nombre || "Sin nombre",
          grupo: Number(grupo) || 0,
          estadoAnterior: (anterior?.estadoEspiritual || []).join(", "),
          estadoNuevo: estadoEspiritual.join(", "),
          descripcion: `${nombre || "Sin nombre"}: ${descripcionCambios}`,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
      }
      await batch.commit();
      mostrarBanner("✅ Publicador actualizado", "success", false, 3000);
    } else {
      await db.collection("publicadores").add(data);
      mostrarBanner("✅ Publicador creado", "success", false, 3000);
    }

    // Reset y cerrar modal
    form.reset();
    form.removeAttribute("data-edicion-id");
    bootstrap.Modal.getInstance(
      document.getElementById("modalPublicador")
    ).hide();

    // Actualizar vista
    await actualizarYRecargar();
  } catch (err) {
    console.error(err);
    mostrarBanner("❌ Error al guardar", "danger");
  }
});

document.querySelectorAll(".estadoEspiritual").forEach((cb) => {
  cb.addEventListener("change", controlarDesactivacionPrivilegios);
});
