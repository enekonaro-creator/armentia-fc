import "../match-tools.js";
import { readFile, access } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const dataPath = resolve(root, "data/site.json");
const data = JSON.parse(await readFile(dataPath, "utf8"));
const fafConfig = JSON.parse(await readFile(resolve(root, "data/faf-config.json"), "utf8"));
const html = await readFile(resolve(root, "index.html"), "utf8");
const css = await readFile(resolve(root, "style.css"), "utf8");
const errors = [];

function check(condition, message) {
  if (!condition) errors.push(message);
}

function checkMatch(match, label, needsScore = false) {
  if (match === null) return;
  check(typeof match === "object", `${label} debe ser un objeto o null.`);
  if (!match || typeof match !== "object") return;

  check(typeof match.opponent === "string" && match.opponent.trim(), `${label}.opponent es obligatorio.`);
  check(typeof match.date === "string" && !Number.isNaN(Date.parse(match.date)), `${label}.date debe ser una fecha ISO válida.`);
  if (typeof match.date === "string") {
    check(/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(match.date), `${label}: falta la zona horaria o el formato ISO es incorrecto.`);
  }
  check(typeof match.home === "boolean", `${label}.home debe ser true o false.`);
  check(typeof match.venue === "string", `${label}.venue debe ser texto.`);
  check(typeof match.competition?.eu === "string", `${label}.competition.eu es obligatorio.`);
  check(typeof match.competition?.es === "string", `${label}.competition.es es obligatorio.`);

  if (needsScore || match.goalsFor != null || match.goalsAgainst != null) {
    check(Number.isInteger(match.goalsFor) && match.goalsFor >= 0, `${label}.goalsFor debe ser un entero positivo o cero.`);
    check(Number.isInteger(match.goalsAgainst) && match.goalsAgainst >= 0, `${label}.goalsAgainst debe ser un entero positivo o cero.`);
  }
}

check(/^20\d{2}\/\d{2}$/.test(data.season), "season debe tener formato 2026/27.");
check(["eu", "es"].includes(data.defaultLanguage), "defaultLanguage debe ser eu o es.");
check(["provisional", "confirmed"].includes(data.rosterStatus), "rosterStatus debe ser provisional o confirmed.");
check(Array.isArray(data.players) && data.players.length > 0, "Debe existir al menos un jugador.");
check(Array.isArray(data.sponsors) && data.sponsors.length > 0, "Debe existir al menos un patrocinador.");
check(Array.isArray(data.gallery) && data.gallery.length > 0, "La galería no puede estar vacía.");
check(Array.isArray(data.matches), "matches debe ser una lista.");
check(Array.isArray(data.standings), "standings debe ser una lista.");
check(Array.isArray(data.playerStats), "playerStats debe ser una lista.");
check(Array.isArray(fafConfig.teamAliases) && fafConfig.teamAliases.length > 0, "Debe existir al menos un alias FAF del equipo.");
check(typeof fafConfig.teamUrl === "string" && typeof fafConfig.standingsUrl === "string", "Los enlaces FAF deben ser texto.");

const jerseyNumbers = new Set();
for (const player of data.players) {
  check(Number.isInteger(player.number) && player.number > 0 && player.number < 100, `Dorsal inválido: ${player.number}`);
  check(typeof player.name === "string" && player.name.trim(), `El dorsal ${player.number} no tiene nombre.`);
  check(!jerseyNumbers.has(player.number), `Dorsal repetido: ${player.number}`);
  jerseyNumbers.add(player.number);
}

function validateStats(stats, label) {
  const seen = new Set();
  for (const stat of stats) {
    const id = stat.number ?? stat.name?.trim().toLowerCase();
    check(!seen.has(id), `${label}: jugador duplicado ${id}`);
    seen.add(id);
    check(Number.isInteger(stat.number) ? jerseyNumbers.has(stat.number) : typeof stat.name === "string" && stat.name.trim().length > 0, `Estadística sin jugador válido: ${stat.number ?? stat.name}`);
    check(Number.isInteger(stat.goals) && stat.goals >= 0, `Goles inválidos para el dorsal ${stat.number}.`);
    check(Number.isInteger(stat.assists) && stat.assists >= 0, `Asistencias inválidas para el dorsal ${stat.number}.`);
  }
}

validateStats(data.playerStats, "Totales");
const {unresolved} = globalThis.ArmentiaMatchTools.playerProfiles(data);
check(!unresolved.length, "MVP sin dorsal reconocido. Revisar alias de " + unresolved.join(", "));
check(new Set(data.matches.map(m => m.round)).size === data.matches.length, "Hay jornadas repetidas.");
for (const [index, match] of data.matches.entries()) {
  checkMatch(match, `matches[${index}]`, Number.isInteger(match?.goalsFor));
  if (match.playerStats?.length) {
    validateStats(match.playerStats, "J" + match.round);
    check(match.playerStats.reduce((sum, stat) => sum + stat.goals, 0) === match.goalsFor, `Jornada ${match.round}: los goles individuales no coinciden con el marcador.`);
  }
  check(Number.isInteger(match.round) && match.round > 0, `matches[${index}].round debe ser una jornada válida.`);
}

if (data.standings.length) {
  check(data.standings.filter(t => t.isArmentia).length === 1, "La tabla debe identificar una sola vez a Armentia FC.");
  check(new Set(data.standings.map(t => t.position)).size === data.standings.length, "Puestos repetidos en la clasificación.");
}
for (const [index, team] of data.standings.entries()) {
  check(Number.isInteger(team.position) && team.position > 0, `standings[${index}].position no es válida.`);
  check(typeof team.team === "string" && team.team.trim(), `standings[${index}].team es obligatorio.`);
  for (const field of ["points", "played", "won", "drawn", "lost", "goalsFor", "goalsAgainst"]) {
    check(Number.isInteger(team[field]) && team[field] >= 0, `standings[${index}].${field} no es válido.`);
  }
  check(team.played === team.won + team.drawn + team.lost, `Partidos descuadrados para ${team.team}.`);
  check(typeof team.isArmentia === "boolean", `standings[${index}].isArmentia debe ser booleano.`);
}

const languages = Object.keys(data.translations);
check(languages.includes("eu") && languages.includes("es"), "Faltan las traducciones eu o es.");
const euKeys = Object.keys(data.translations.eu ?? {}).sort();
const esKeys = Object.keys(data.translations.es ?? {}).sort();
check(JSON.stringify(euKeys) === JSON.stringify(esKeys), "Las claves de traducción de eu y es no coinciden.");

for (const language of ["eu", "es"]) {
  for (const [key, value] of Object.entries(data.translations[language] ?? {})) {
    check(typeof value === "string" && value.trim(), `Traducción vacía: ${language}.${key}`);
  }
}

checkMatch(data.nextMatch, "nextMatch");
checkMatch(data.lastMatch, "lastMatch", true);

const assetPaths = new Set([
  ...data.sponsors.map((item) => item.logo),
  ...data.gallery.map((item) => item.src),
  "assets/images/escudo.png",
  "assets/images/gallery/equipo.webp",
  "assets/images/gallery/equipo.jpg"
]);

for (const relativePath of assetPaths) {
  try {
    await access(resolve(root, relativePath));
  } catch {
    errors.push(`No existe el recurso: ${relativePath}`);
  }
}

const htmlIds = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
for (const match of html.matchAll(/href="#([^"]+)"/g)) {
  check(htmlIds.has(match[1]), `El enlace #${match[1]} no tiene un destino en index.html.`);
}

const cssBalance = [...css].reduce((balance, character) => {
  if (character === "{") return balance + 1;
  if (character === "}") return balance - 1;
  return balance;
}, 0);
check(cssBalance === 0, "style.css tiene llaves descompensadas.");
check(/src="script\.js(?:\?[^"\s]*)?"/.test(html), "index.html no carga script.js.");
check(/href="style\.css(?:\?[^"\s]*)?"/.test(html), "index.html no carga style.css.");

if (errors.length) {
  console.error(`Validación fallida (${errors.length} errores):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`Validación correcta: ${data.players.length} jugadores, ${data.sponsors.length} patrocinadores y ${data.gallery.length} fotos.`);

