import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const SERVER = fileURLToPath(new URL("../mcp/server.mjs", import.meta.url));

/** Sobe o servidor MCP, envia mensagens JSON-RPC e coleta as respostas. */
function conversar(mensagens) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [SERVER], { stdio: ["pipe", "pipe", "pipe"] });
    let saida = "";
    let erro = "";
    proc.stdout.setEncoding("utf8");
    proc.stderr.setEncoding("utf8");
    proc.stdout.on("data", (c) => { saida += c; });
    proc.stderr.on("data", (c) => { erro += c; });
    proc.on("error", reject);
    proc.on("close", () => {
      try {
        resolve(saida.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)));
      } catch (e) {
        reject(new Error(`saída MCP inválida: ${saida} / stderr: ${erro}`));
      }
    });
    for (const m of mensagens) proc.stdin.write(JSON.stringify(m) + "\n");
    proc.stdin.end();
  });
}

test("initialize + tools/list expõem as tools documentadas", async () => {
  const [init, lista] = await conversar([
    { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
  ]);
  assert.equal(init.result.serverInfo.name, "concursos-br-data");
  const nomes = lista.result.tools.map((t) => t.name);
  for (const esperado of ["buscar_editais", "filtrar_editais", "obter_edital",
    "listar_bancas", "listar_cargos", "proximas_provas",
    "inscricoes_abertas_em", "estatisticas"]) {
    assert.ok(nomes.includes(esperado), `faltando tool ${esperado}`);
  }
});

test("tools/call buscar_editais encontra a GMI com fonte oficial", async () => {
  const [resp] = await conversar([
    { jsonrpc: "2.0", id: 1, method: "tools/call",
      params: { name: "buscar_editais", arguments: { termo: "guarda imperatriz" } } },
  ]);
  assert.equal(resp.result.isError, false);
  const fichas = JSON.parse(resp.result.content[0].text);
  assert.equal(fichas.length, 1);
  assert.equal(fichas[0].id, "gmi-imperatriz-2026-guarda-municipal");
  assert.ok(fichas[0].fontes[0].url.startsWith("http"));
});

test("tools/call obter_edital inexistente vira isError, sem derrubar o servidor", async () => {
  const [resp, ping] = await conversar([
    { jsonrpc: "2.0", id: 1, method: "tools/call",
      params: { name: "obter_edital", arguments: { id: "nao-existe" } } },
    { jsonrpc: "2.0", id: 2, method: "ping" },
  ]);
  assert.equal(resp.result.isError, true);
  assert.deepEqual(ping.result, {});
});

test("método desconhecido retorna erro JSON-RPC -32601", async () => {
  const [resp] = await conversar([
    { jsonrpc: "2.0", id: 9, method: "resources/list" },
  ]);
  assert.equal(resp.error.code, -32601);
});
