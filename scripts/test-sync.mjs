// Integration check with synthetic HTML. Never contacts the federation or edits live data.
import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const root = resolve(import.meta.dirname, "..");
const tmp = await mkdtemp(resolve(tmpdir(), "armentia-faf-"));
const site = resolve(tmp, "data/site.json");
const output = resolve(tmp, "output");
const script = resolve(tmp, "scripts/sync-faf.mjs");
let requests = [], scenario = "initial";
const row = cells => "<tr>" + cells.map(c => `<td>${c}</td>`).join("") + "</tr>";
function response(body) {
  return new Response("2026-2027" + body + " ".repeat(5100), {headers: {"content-type": "text/html;charset=utf-8"}});
}
const run = async name => {
  scenario = name;
  requests = [];
  await import(pathToFileURL(script).href + "?" + name);
};
try {
  await mkdir(resolve(tmp, "scripts"));
  await mkdir(resolve(tmp, "data"));
  await copyFile(resolve(root, "match-tools.js"), resolve(tmp, "match-tools.js"));
  await copyFile(resolve(root, "scripts/sync-faf.mjs"), script);
  await writeFile(resolve(tmp,"data/faf-config.json"), JSON.stringify({
    teamUrl:"https://test.invalid/team", standingsUrl:"https://test.invalid/table?codgrupo=1&codcompeticion=2",
    season:"2026-2027", seasonId:"22", teamAliases:["Armentia FC"], competition:{eu:"F7",es:"F7"}
  }));
  await writeFile(site, JSON.stringify({season:"2026/27", matches:[], standings:[]}));
  process.env.GITHUB_OUTPUT = output;
  delete process.env.FAF_TEAM_URL;
  delete process.env.FAF_STANDINGS_URL;
  globalThis.fetch = async raw => {
    const url = new URL(raw);
    requests.push(url.pathname);
    if (url.pathname === "/pnfg/NPortada") return new Response("", {headers:{"set-cookie":"sample=x"}});
    if (scenario === "empty") return new Response("");
    if (url.pathname === "/team") {
      const fixture = (n, date) => row([n,`<h5>Armentia FC</h5><h5>Rival</h5><h5>${date}</h5>`,""]);
      return response("<table>Jor. Resultado" + fixture(1, "14-12-2099 18:00") +
        (scenario === "partial" ? "" : fixture(2, "21-12-2099 10:00")) + "</table>");
    }
    if (url.pathname === "/table") {
      const team = (n, name) => row(["",n,name,...Array(11).fill(0)]);
      return response("<table>Equipos Partidos Casa Partidos Fuera" + team(1,"Armentia FC") + team(2,"Rival") + "</table>");
    }
    assert.ok(url.pathname.endsWith("NFG_CmpJornada"));
    const venue = scenario === "change" ? "Nuevo" : "Original";
    return response(`<table><tbody><tr><td><h4>Armentia FC</h4><h4>Rival</h4><a href="/NFG_VisCampos">${venue}</a></td></tr></tbody></table>`);
  };
  await run("initial");
  const cached = JSON.parse(await readFile(site, "utf8"));
  // A different key order alone must not trigger a write.
  cached.matches[0] = Object.fromEntries(Object.entries(cached.matches[0]).reverse());
  cached.dataSource.updatedAt = "2026-01-01T10:00:00Z";
  const before = JSON.stringify(cached);
  await writeFile(site, before);
  await run("unchanged");
  assert.equal(requests.filter(p => p.endsWith("CmpJornada")).length, 1);
  assert.equal(await readFile(site,"utf8"), before);
  await assert.rejects(run("empty"), /datos utilizables/);
  await assert.rejects(run("partial"), /incompleta/);
  assert.equal(await readFile(site,"utf8"), before);
  await run("change");
  assert.equal(JSON.parse(await readFile(site,"utf8")).nextMatch.venue, "Nuevo");
  assert.equal(await readFile(output,"utf8"), "changed=true\nchanged=false\nchanged=true\n");
  console.log("OK · Sincronización simulada, sin consultas externas.");
} finally {
  await rm(tmp, {recursive:true,force:true});
}
