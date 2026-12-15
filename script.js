
const IMAGEN_POR_DEFECTO = "slotVacio.png";
const IMAGEN_OVERLAY_PERK = "agus.png";
const CLAVE_STORAGE_PERKS = "dbd_ruleta_perks_v1";

const parametrosUrl = new URLSearchParams(window.location.search);
const esModoObs = parametrosUrl.get("obs") === "1" || parametrosUrl.has("obs");

if (esModoObs) {
  document.documentElement.classList.add("modo-obs");
  document.body.classList.add("modo-obs");
}

const perksBase = [
 "Engaño",
 "Fajador",
 "Hecho para esto",
 "Slot vacío",
 "Éxito aplastante",
 "Neblinoso",
 "Cinco pasos por delante",
 "Fuerza Interior",
 "Solo quedo yo",
 "Caída equilibrada",
 "Instinto de saqueador",
 "Inquebrantable",
 "Resurgimiento",
 "Tenacidad",
 "Deja vu",
 "Best Gift Ever",
 "Separación limpia",
 "Distracción",
 "Voluntad de hierro",
 "Campeón de luz",
 "Pasion",
 "Valkyrie's Rage",
 "Giro argumental",
 "De tripas corazon",
 "De frente",
 "Energía potencial",
 "Resiliencia",
 "Autodidacta",
 "Me La Pela",
 "Convicción",
 "Dramaturgia",
 "Estado fluido",
 "Agilidad",
 "Evasión urbana",
 "Lucha intensa",
 "Golpe decisivo",
 "Contrafuerza",
 "Sutileza",
 "Esprint",
 "Momento de gloria",
 "Chayanne",
 "Adrenalina",
 "Bendición: Circulo de curación"

];

const colores = ["#080bcc", "#f4f809", "#ffffff", "#a61103"];

const canvas = document.getElementById("ruletaCanvas");
const ctx = canvas.getContext("2d");
const ruletaContainer = document.getElementById("ruletaContainer");
const btnGirar = document.getElementById("btnGirar");
const btnAbrirEditor = document.getElementById("btnAbrirEditor");
const panelEditor = document.getElementById("panelEditor");
const btnCerrarEditor = document.getElementById("btnCerrarEditor");
const formAgregarPerk = document.getElementById("formAgregarPerk");
const inputNuevaPerk = document.getElementById("inputNuevaPerk");
const listaPerksEditor = document.getElementById("listaPerksEditor");
const contadorPerks = document.getElementById("contadorPerks");
const btnRestaurarPerks = document.getElementById("btnRestaurarPerks");
const imagenCentro = document.getElementById("imagenCentro");
const overlayPerk = document.getElementById("overlayPerk");
const imagenOverlayPerk = document.getElementById("imagenOverlayPerk");
const nombrePerkOverlay = document.getElementById("nombrePerkOverlay");
const btnCerrarOverlay = document.getElementById("btnCerrarOverlay");
const centro = canvas.width / 2;
const radio = centro - 10;

let anguloActual = 0;
let girando = false;
let ultimoSectorSonido = -1;
let audioCtx = null;
let temporizadorCierreObs = null;

imagenCentro.addEventListener("error", () => {
  imagenCentro.src = IMAGEN_POR_DEFECTO;
});

imagenOverlayPerk.addEventListener("error", () => {
  imagenOverlayPerk.src = IMAGEN_POR_DEFECTO;
});

// Limpia textos vacios y conserva la lista tal como esta (permitiendo repetidas)
function limpiarListaPerks(lista) {
  if (!Array.isArray(lista)) return [];
  const limpias = [];

  for (const nombre of lista) {
    if (typeof nombre !== "string") continue;
    const limpio = nombre.trim();
    if (limpio) {
      limpias.push(limpio);
    }
  }

  return limpias;
}

// Carga perks guardadas en localStorage o usa perksBase por defecto
function cargarPerksIniciales() {
  try {
    const guardado = localStorage.getItem(CLAVE_STORAGE_PERKS);
    if (!guardado) {
      return limpiarListaPerks(perksBase);
    }
    const parseado = JSON.parse(guardado);
    if (!Array.isArray(parseado)) {
      return limpiarListaPerks(perksBase);
    }
    return limpiarListaPerks(parseado);
  } catch (error) {
    return limpiarListaPerks(perksBase);
  }
}

let perks = cargarPerksIniciales();

function guardarPerks() {
  try {
    localStorage.setItem(CLAVE_STORAGE_PERKS, JSON.stringify(perks));
  } catch (error) {
    // Si el navegador bloquea storage, sigue funcionando en memoria
  }
}

function actualizarEstadoControles() {
  const sinPerks = perks.length === 0;
  btnGirar.disabled = girando || sinPerks;
  btnAbrirEditor.disabled = girando;
  btnRestaurarPerks.disabled = girando;
}

// Renderiza la lista editable y redibuja la ruleta
function renderizarEditor() {
  contadorPerks.innerText = String(perks.length);
  listaPerksEditor.innerHTML = "";

  perks.forEach((nombre, indice) => {
    const li = document.createElement("li");
    li.className = "item-perk";

    const spanNombre = document.createElement("span");
    spanNombre.className = "nombre-perk-item";
    spanNombre.innerText = nombre;

    const divAcciones = document.createElement("div");
    divAcciones.className = "acciones-perk";

    const btnEditar = document.createElement("button");
    btnEditar.type = "button";
    btnEditar.className = "btn-mini";
    btnEditar.innerText = "EDITAR";
    btnEditar.addEventListener("click", () => {
      if (girando) return;
      const nuevoValor = prompt("Editar nombre de la perk:", nombre);
      if (nuevoValor === null) return;

      const limpio = nuevoValor.trim();
      if (!limpio) return;

      perks[indice] = limpio;
      guardarPerks();
      renderizarEditor();
      dibujarRuleta();
    });

    const btnEliminar = document.createElement("button");
    btnEliminar.type = "button";
    btnEliminar.className = "btn-mini btn-peligro";
    btnEliminar.innerText = "X";
    btnEliminar.title = "Eliminar perk";
    btnEliminar.addEventListener("click", () => {
      if (girando) return;
      perks.splice(indice, 1);
      guardarPerks();
      renderizarEditor();
      dibujarRuleta();
      actualizarEstadoControles();
    });

    divAcciones.appendChild(btnEditar);
    divAcciones.appendChild(btnEliminar);
    li.appendChild(spanNombre);
    li.appendChild(divAcciones);
    listaPerksEditor.appendChild(li);
  });
}

btnAbrirEditor.addEventListener("click", () => {
  panelEditor.classList.toggle("oculto");
  if (!panelEditor.classList.contains("oculto")) {
    inputNuevaPerk.focus();
  }
});

btnCerrarEditor.addEventListener("click", () => {
  panelEditor.classList.add("oculto");
});

formAgregarPerk.addEventListener("submit", (evento) => {
  evento.preventDefault();
  if (girando) return;

  const nueva = inputNuevaPerk.value.trim();
  if (!nueva) return;

  perks.push(nueva);
  guardarPerks();
  inputNuevaPerk.value = "";
  renderizarEditor();
  dibujarRuleta();
  actualizarEstadoControles();
});

btnRestaurarPerks.addEventListener("click", () => {
  if (girando) return;
  perks = limpiarListaPerks(perksBase);
  guardarPerks();
  renderizarEditor();
  dibujarRuleta();
  actualizarEstadoControles();
});

// Muestra y oculta la capa superpuesta con la perk ganadora
function mostrarOverlayPerk(perkGanadora) {
  if (temporizadorCierreObs) {
    clearTimeout(temporizadorCierreObs);
    temporizadorCierreObs = null;
  }

  imagenOverlayPerk.src = IMAGEN_OVERLAY_PERK;
  imagenOverlayPerk.alt = perkGanadora;
  nombrePerkOverlay.innerText = perkGanadora;
  overlayPerk.classList.remove("oculto");

  if (esModoObs) {
    temporizadorCierreObs = setTimeout(() => {
      ocultarOverlayPerk();
    }, 5000);
  }
}

function ocultarOverlayPerk() {
  if (temporizadorCierreObs) {
    clearTimeout(temporizadorCierreObs);
    temporizadorCierreObs = null;
  }
  overlayPerk.classList.add("oculto");
}

btnCerrarOverlay.addEventListener("click", ocultarOverlayPerk);

overlayPerk.addEventListener("click", (evento) => {
  if (evento.target === overlayPerk || esModoObs) {
    ocultarOverlayPerk();
  }
});

// Inicializa o reanuda el audio tras una interaccion del usuario
function prepararAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

// Clic corto y mas agudo al cruzar cada division de sector
function reproducirClicGiro() {
  if (!audioCtx || audioCtx.state !== "running") return;

  const ahora = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const ganancia = audioCtx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(1700, ahora);
  osc.frequency.exponentialRampToValueAtTime(2500,ahora + 0.024);

  ganancia.gain.setValueAtTime(0.13, ahora);
  ganancia.gain.exponentialRampToValueAtTime(0.001, ahora + 0.026);

  osc.connect(ganancia);
  ganancia.connect(audioCtx.destination);

  osc.start(ahora);
  osc.stop(ahora + 0.028);
}

// Sonido tipo "tin" metalico mas agudo al confirmar la perk ganadora
function reproducirTinGanador() {
  if (!audioCtx || audioCtx.state !== "running") return;

  const ahora = audioCtx.currentTime;
  const frecuencias = [1760.0, 3520.0];

  frecuencias.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const ganancia = audioCtx.createGain();

    osc.type = idx === 0 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(freq, ahora);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.012, ahora + 0.42);

    const nivelInicial = idx === 0 ? 0.16 : 0.08;
    ganancia.gain.setValueAtTime(0.001, ahora);
    ganancia.gain.linearRampToValueAtTime(nivelInicial, ahora + 0.006);
    ganancia.gain.exponentialRampToValueAtTime(0.0008, ahora + 0.5);

    osc.connect(ganancia);
    ganancia.connect(audioCtx.destination);

    osc.start(ahora);
    osc.stop(ahora + 0.52);
  });
}
// Calcula que indice de sector esta bajo la aguja (a la izquierda)
function obtenerIndiceEnAguja(angulo) {
  const cantSectores = perks.length;
  if (cantSectores === 0) return -1;

  const anguloSector = (2 * Math.PI) / cantSectores;
  const anguloNormalizado = ((Math.PI - angulo) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  return Math.floor(anguloNormalizado / anguloSector);
}

// Dibuja los sectores y el texto orientado para la aguja izquierda
function dibujarRuleta() {
  const cantSectores = perks.length;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (cantSectores === 0) return;

  const anguloSector = (2 * Math.PI) / cantSectores;

  for (let i = 0; i < cantSectores; i++) {
    const anguloInicio = anguloActual + i * anguloSector;
    const anguloFin = anguloInicio + anguloSector;

    ctx.beginPath();
    ctx.moveTo(centro, centro);
    ctx.arc(centro, centro, radio, anguloInicio, anguloFin);
    ctx.fillStyle = colores[i % colores.length];
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#111";
    ctx.stroke();

    ctx.save();
    ctx.translate(centro, centro);
    ctx.rotate(anguloInicio + anguloSector / 2 + Math.PI);
    ctx.textAlign = "left";
    ctx.fillStyle = "#000000";
    ctx.font = "bold 13px Arial";
    ctx.fillText(perks[i], -radio + 20, 5);
    ctx.restore();
  }
}

// Logica de fisicas y animacion de giro lento de 15 segundos
function iniciarGiro() {
  if (girando || perks.length === 0) return;
  prepararAudio();
  ocultarOverlayPerk();
  panelEditor.classList.add("oculto");

  girando = true;
  actualizarEstadoControles();
  imagenCentro.src = IMAGEN_POR_DEFECTO;
  imagenCentro.alt = "Slot vacio";
  ultimoSectorSonido = obtenerIndiceEnAguja(anguloActual);

  const vueltas = 5 + Math.random() * 4;
  const gradosTotales = vueltas * 2 * Math.PI;
  const duracion = 15000;
  const inicioTiempo = performance.now();
  const anguloInicial = anguloActual;

  function animar(tiempoActual) {
    const transcurrido = tiempoActual - inicioTiempo;
    const progreso = Math.min(transcurrido / duracion, 1);
    const avance = 1 - Math.pow(1 - progreso, 3);

    anguloActual = anguloInicial + gradosTotales * avance;
    dibujarRuleta();

    const sectorActual = obtenerIndiceEnAguja(anguloActual);
    if (sectorActual !== ultimoSectorSonido) {
      ultimoSectorSonido = sectorActual;
      reproducirClicGiro();
    }

    if (progreso < 1) {
      requestAnimationFrame(animar);
    } else {
      girando = false;
      actualizarEstadoControles();
      calcularResultado();
    }
  }

  requestAnimationFrame(animar);
}

btnGirar.addEventListener("click", iniciarGiro);
ruletaContainer.addEventListener("click", iniciarGiro);

// Calcula que perk cayo segun la posicion de la aguja (a la izquierda)
function calcularResultado() {
  const indice = obtenerIndiceEnAguja(anguloActual);
  const perkGanadora = perks[indice];
  imagenCentro.src = IMAGEN_POR_DEFECTO;
  imagenCentro.alt = perkGanadora;
  reproducirTinGanador();
  mostrarOverlayPerk(perkGanadora);
}

renderizarEditor();
dibujarRuleta();
actualizarEstadoControles();