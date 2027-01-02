import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const colunas = [
  "id", "orgao", "orgao_sigla", "cargo", "banca", "edital_numero", "status",
  "municipio", "uf", "vagas_imediatas", "vagas_cadastro_reserva", "salario_brl",
  "taxa_inscricao_brl", "inscricoes_inicio", "inscricoes_fim", "data_prova",
  "link_oficial", "notas", "atualizado_em",
];

function ficha(id, campos = {}) {
  return {
    id, orgao: "Órgão de teste", orgao_sigla: "OT", cargo: "Analista",
    banca: "Banca A", edital_numero: "1/2027", status: "edital_publicado",
    municipio: "São Paulo", uf: "SP", vagas_imediatas: 0,
    vagas_cadastro_reserva: null, salario_brl: 1250.5, taxa_inscricao_brl: 0,
    inscricoes: { inicio: "2027-01-02", fim: "2027-01-09" }, data_prova: null,
    link_oficial: "https://example.invalid/edital", notas: null, fontes: [],
    atualizado_em: "2027-01-01", ...campos,
  };
}

// Só o DOM usado pelo explorador; sem rede, navegador ou biblioteca extra.
async function abrir(editais) {
  const downloads = [];
  function elemento() {
    return {
      value: "", checked: false, disabled: false,
      addEventListener(tipo, fn) { this["on" + tipo] = fn; },
      appendChild() {},
      remove() {},
      click() {
        if (this.disabled) return;
        if (this.download) downloads.push({ nome: this.download, blob: this.href });
        else this.onclick();
      },
    };
  }
  const elementos = new Map(
    [...html.slice(0, html.indexOf("<script>")).matchAll(/id="([^"]+)"/g)]
      .map((m) => [m[1], elemento()]));
  const porId = (id) => elementos.get(id) ?? null;
  // A data fixa torna o filtro de sete dias independente do relógio real.
  class DataFixa extends Date {
    constructor(...args) {
      super(...(args.length ? args : [2027, 0, 2, 12]));
    }
  }
  await runInNewContext(script, {
    document: { getElementById: porId, createElement: elemento, body: elemento("body") },
    Blob, Date: DataFixa,
    URL: { createObjectURL: (blob) => blob, revokeObjectURL() {} },
    setTimeout(fn) { fn(); },
    fetch: async (url) => {
      assert.equal(url, "data/editais.json");
      return { ok: true, json: async () => editais };
    },
  });
  const botao = porId("exportar-csv");
  assert.ok(botao, "botão de exportação ausente no HTML");

  return {
    botao, downloads,
    filtrar(id, valor) {
      const el = porId(id);
      if (typeof valor === "boolean") el.checked = valor;
      else el.value = valor;
      el.oninput();
    },
    async exportar() {
      const antes = downloads.length;
      botao.click();
      assert.equal(downloads.length, antes + 1);
      const { nome, blob } = downloads.at(-1);
      assert.equal(nome, "editais.csv");
      assert.ok(blob instanceof Blob);
      assert.match(blob.type, /^text\/csv(?:;|$)/i);
      const bytes = Buffer.from(await blob.arrayBuffer());
      assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
      return bytes.subarray(3).toString("utf8");
    },
  };
}

test("CSV segue os filtros atuais e desativa a exportação sem resultados", async () => {
  const tela = await abrir([
    ficha("alvo"),
    ficha("outro-status", { status: "sem_edital" }),
    ficha("outra-uf", { uf: "RJ" }),
    ficha("outra-banca", { banca: "Banca B" }),
    ficha("encerramento-distante", { inscricoes: { fim: "2027-01-10" } }),
    ficha("outro-cargo", { cargo: "Técnico" }),
  ]);
  // As fichas deste caso não contêm quebras de linha nem vírgulas.
  const ids = async () => (await tela.exportar()).split("\r\n")
    .slice(1, -1).map((linha) => linha.split(",")[0]);
  assert.equal((await ids()).length, 6);
  tela.filtrar("filtro-status", "edital_publicado");
  assert.equal((await ids()).length, 5);
  tela.filtrar("filtro-uf", "SP");
  assert.equal((await ids()).length, 4);
  tela.filtrar("filtro-banca", "Banca A");
  assert.equal((await ids()).length, 3);
  tela.filtrar("filtro-encerrando", true);
  assert.equal((await ids()).length, 2);
  tela.filtrar("busca", "analista sao paulo");
  assert.deepEqual(await ids(), ["alvo"]);
  tela.filtrar("busca", "sem correspondência");
  assert.equal(tela.botao.disabled, true);
  const antes = tela.downloads.length;
  tela.botao.click();
  assert.equal(tela.downloads.length, antes);
  tela.filtrar("busca", "");
  assert.equal(tela.botao.disabled, false);
  assert.deepEqual(await ids(), ["alvo", "outro-cargo"]);
});

test("CSV preserva Unicode, vírgulas, aspas, quebras, zeros e campos nulos", async () => {
  const notas = 'Primeira linha, "ação"\nSegunda linha\r\nTerceira linha';
  const tela = await abrir([
    ficha("especial", {
      orgao: 'Órgão, "Sul"', orgao_sigla: null, banca: null, notas,
      inscricoes: { inicio: "2027-01-02", fim: null },
    }),
    ficha("sem-datas", { inscricoes: null, salario_brl: null, vagas_imediatas: null }),
  ]);
  assert.equal(await tela.exportar(), [
    colunas.join(","),
    'especial,"Órgão, ""Sul""",,Analista,,1/2027,edital_publicado,São Paulo,SP,0,,1250.5,0,2027-01-02,,,https://example.invalid/edital,"Primeira linha, ""ação""\nSegunda linha\r\nTerceira linha",2027-01-01',
    "sem-datas,Órgão de teste,OT,Analista,Banca A,1/2027,edital_publicado,São Paulo,SP,,,,0,,,,https://example.invalid/edital,,2027-01-01",
    "",
  ].join("\r\n"));
});

test("lista vazia mantém a exportação desativada", async () => {
  const tela = await abrir([]);
  assert.equal(tela.botao.disabled, true);
  tela.botao.click();
  assert.equal(tela.downloads.length, 0);
});
