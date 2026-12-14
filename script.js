const IMAGEN_POR_DEFECTO = "slotVacio.png";
const IMAGEN_OVERLAY_PERK = "agus.png";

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

const colores = ["#032ccf", "#f4f809", "#ffffff", "#d92111"];

const canvas = document.getElementById("ruletaCanvas");
const ctx = canvas.getContext("2d");
const btnGirar = document.getElementById("btnGirar");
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

// Respaldo si alguna imagen no carga en local
imagenCentro.addEventListener("error", () => {
  imagenCentro.src = IMAGEN_POR_DEFECTO;
});

imagenOverlayPerk.addEventListener("error", () => {
  imagenOverlayPerk.src = IMAGEN_POR_DEFECTO;
});

// Normaliza textos para detectar repetidos aunque cambie mayuscula o tilde
function normalizarNombre(texto) {
  return texto
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

// Deja una sola copia de cada perk en la lista activa
function obtenerPerksUnicas(lista) {
  const vistos = new Set();
  const unicas = [];

  for (const nombre of lista) {
    if (!nombre) continue;
    const clave = normalizarNombre(nombre);
    if (!vistos.has(clave)) {
      vistos.add(clave);
      unicas.push(nombre.trim());
    }
  }

  return unicas;
}

const perks = obtenerPerksUnicas(perksBase);

// Muestra y oculta la capa superpuesta con la perk ganadora
function mostrarOverlayPerk(perkGanadora) {
  imagenOverlayPerk.src = IMAGEN_OVERLAY_PERK;
  imagenOverlayPerk.alt = perkGanadora;
  nombrePerkOverlay.innerText = perkGanadora;
  overlayPerk.classList.remove("oculto");
}

function ocultarOverlayPerk() {
  overlayPerk.classList.add("oculto");
}

btnCerrarOverlay.addEventListener("click", ocultarOverlayPerk);

overlayPerk.addEventListener("click", (evento) => {
  if (evento.target === overlayPerk) {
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

// Clic corto al cruzar cada division de sector
function reproducirClicGiro() {
  if (!audioCtx || audioCtx.state !== "running") return;

  const ahora = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const ganancia = audioCtx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(920, ahora);
  osc.frequency.exponentialRampToValueAtTime(240, ahora + 0.028);

  ganancia.gain.setValueAtTime(0.14, ahora);
  ganancia.gain.exponentialRampToValueAtTime(0.001, ahora + 0.03);

  osc.connect(ganancia);
  ganancia.connect(audioCtx.destination);

  osc.start(ahora);
  osc.stop(ahora + 0.032);
}

// Sonido tipo "tin" metalico al confirmar la perk ganadora
function reproducirTinGanador() {
  if (!audioCtx || audioCtx.state !== "running") return;

  const ahora = audioCtx.currentTime;
  const frecuencias = [1318.5, 2637.0];

  frecuencias.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const ganancia = audioCtx.createGain();

    osc.type = idx === 0 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(freq, ahora);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.01, ahora + 0.45);

    const nivelInicial = idx === 0 ? 0.18 : 0.08;
    ganancia.gain.setValueAtTime(0.001, ahora);
    ganancia.gain.linearRampToValueAtTime(nivelInicial, ahora + 0.008);
    ganancia.gain.exponentialRampToValueAtTime(0.0008, ahora + 0.55);

    osc.connect(ganancia);
    ganancia.connect(audioCtx.destination);

    osc.start(ahora);
    osc.stop(ahora + 0.58);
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
btnGirar.addEventListener("click", () => {
  if (girando || perks.length === 0) return;
  prepararAudio();
  ocultarOverlayPerk();

  girando = true;
  btnGirar.disabled = true;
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
      btnGirar.disabled = false;
      calcularResultado();
    }
  }

  requestAnimationFrame(animar);
});

// Calcula que perk cayo segun la posicion de la aguja (a la izquierda)
function calcularResultado() {
  const indice = obtenerIndiceEnAguja(anguloActual);
  const perkGanadora = perks[indice];
  imagenCentro.src = IMAGEN_POR_DEFECTO;
  imagenCentro.alt = perkGanadora;
  reproducirTinGanador();
  mostrarOverlayPerk(perkGanadora);
}

dibujarRuleta();