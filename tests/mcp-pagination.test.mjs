import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { filtrar } from "../src/index.js";

const server = fileURLToPath(new URL("../mcp/server.mjs", import.meta.url));
const editais = JSON.parse(readFileSync(new URL("../data/editais.json", import.meta.url), "utf8"));

function request(method, params) {
  const input = JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) + "\n";
  const proc = spawnSync(process.execPath, [server], { input, encoding: "utf8" });
  assert.equal(proc.status, 0, proc.stderr);
  return JSON.parse(proc.stdout).result;
}

function filtrarTool(args) {
  const result = request("tools/call", { name: "filtrar_editais", arguments: args });
  return result.isError ? result : JSON.parse(result.content[0].text);
}

test("filtrar_editais pagina depois dos filtros e informa o total", () => {
  const esperados = filtrar(editais, { esfera: "federal" });
  assert.ok(esperados.length > 1);
  const pagina = filtrarTool({ esfera: "federal", limit: 1, offset: 1 });
  assert.deepEqual(pagina, {
    editais: esperados.slice(1, 2), total: esperados.length, limit: 1, offset: 1,
  });
  const vazia = filtrarTool({ esfera: "federal", limit: 1, offset: 99 });
  assert.deepEqual(vazia.editais, []);
  assert.equal(vazia.total, esperados.length);
});

test("filtrar_editais usa o limite padrão e restringe o máximo", () => {
  assert.equal(filtrarTool({}).limit, 20);
  assert.equal(filtrarTool({ limit: 999 }).limit, 100);
});

test("filtrar_editais recusa paginação inválida", () => {
  for (const args of [{ limit: 0 }, { limit: 1.5 }, { offset: -1 }, { offset: "2" }]) {
    assert.equal(filtrarTool(args).isError, true);
  }
});

test("tools/list descreve os parâmetros de paginação", () => {
  const tool = request("tools/list").tools.find((item) => item.name === "filtrar_editais");
  assert.equal(tool.inputSchema.properties.limit.default, 20);
  assert.equal(tool.inputSchema.properties.limit.maximum, 100);
  assert.equal(tool.inputSchema.properties.offset.minimum, 0);
});
