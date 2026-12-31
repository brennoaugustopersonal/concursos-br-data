#!/usr/bin/env node
/**
 * Servidor MCP (Model Context Protocol) do concursos-br-data — stub funcional.
 *
 * Transporte: stdio, JSON-RPC 2.0 delimitado por linha (uma mensagem por
 * linha), como manda o transporte stdio do MCP. Sem dependências: lê
 * data/editais.json do próprio repositório e reutiliza a API de src/index.js.
 *
 * Métodos suportados: initialize, ping, tools/list, tools/call.
 * Notificações (sem `id`, ex.: notifications/initialized) não recebem resposta.
 *
 * Uso:  node mcp/server.mjs        (ou: npm run mcp)
 * Docs e exemplo de configuração de cliente: mcp/README.md
 *
 * Limites honestos deste stub: somente leitura, dataset local em memória,
 * sem autenticação e sem resources/prompts. É um ponto de
 * partida documentado, não um serviço hospedado.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buscar, filtrar, porId, listarBancas, listarCargos,
  proximasProvas, inscricoesAbertasEm, estatisticas,
} from "../src/index.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EDITAIS = JSON.parse(readFileSync(join(ROOT, "data", "editais.json"), "utf8"));

const PROTOCOL_VERSION = "2024-11-05";

const TOOLS = [
  {
    name: "buscar_editais",
    description: "Busca textual em editais de concursos (órgão, cargo, banca, município, notas), ignorando acentos. Todos os termos precisam casar.",
    inputSchema: {
      type: "object",
      properties: { termo: { type: "string", description: "Ex.: 'guarda imperatriz' ou 'cebraspe'" } },
      required: ["termo"],
    },
  },
  {
    name: "filtrar_editais",
    description: "Filtra editais por uf, esfera, status, banca (substring), orgaoSigla, escolaridade, salarioMinimo, vagasMinimas e janela de data_prova (provaDe/provaAte, ISO). Retorna editais, total, limit e offset. Campos null no dataset não casam.",
    inputSchema: {
      type: "object",
      properties: {
        uf: { type: "string" }, esfera: { type: "string" },
        status: { type: "string" }, banca: { type: "string" },
        orgaoSigla: { type: "string" }, escolaridade: { type: "string" },
        salarioMinimo: { type: "number" }, vagasMinimas: { type: "number" },
        provaDe: { type: "string" }, provaAte: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
        offset: { type: "integer", minimum: 0, default: 0 },
      },
    },
  },
  {
    name: "obter_edital",
    description: "Retorna a ficha completa de um edital pelo id estável (ex.: pc-to-2026-oficial-investigador), incluindo fontes oficiais e notas.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
  {
    name: "listar_bancas",
    description: "Lista as bancas organizadoras presentes no dataset e os ids dos seus editais.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "listar_cargos",
    description: "Lista os cargos presentes no dataset (cargos ainda sem edital ficam de fora).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "proximas_provas",
    description: "Editais com prova marcada a partir da data de referência (ISO AAAA-MM-DD; padrão: hoje), em ordem cronológica.",
    inputSchema: {
      type: "object",
      properties: { referencia: { type: "string" } },
    },
  },
  {
    name: "inscricoes_abertas_em",
    description: "Editais cujas inscrições incluem a data de referência (ISO AAAA-MM-DD; padrão: hoje).",
    inputSchema: {
      type: "object",
      properties: { referencia: { type: "string" } },
    },
  },
  {
    name: "estatisticas",
    description: "Contagens do dataset: total, bancas, cargos, vagas imediatas conhecidas, por status e por UF.",
    inputSchema: { type: "object", properties: {} },
  },
];

function filtrarPagina(args) {
  const { limit = 20, offset = 0, ...criterios } = args;
  if (!Number.isSafeInteger(limit) || limit < 1 ||
      !Number.isSafeInteger(offset) || offset < 0) {
    throw new Error("limit deve ser inteiro positivo e offset inteiro não negativo");
  }
  const tamanho = Math.min(limit, 100);
  const resultados = filtrar(EDITAIS, criterios);
  return {
    editais: resultados.slice(offset, offset + tamanho),
    total: resultados.length,
    limit: tamanho,
    offset,
  };
}

function chamarTool(nome, args = {}) {
  switch (nome) {
    case "buscar_editais": return buscar(EDITAIS, args.termo ?? "");
    case "filtrar_editais": return filtrarPagina(args);
    case "obter_edital": {
      const edital = porId(EDITAIS, args.id);
      if (!edital) throw new Error(`edital não encontrado: ${args.id}`);
      return edital;
    }
    case "listar_bancas": return listarBancas(EDITAIS);
    case "listar_cargos": return listarCargos(EDITAIS);
    case "proximas_provas": return proximasProvas(EDITAIS, args.referencia);
    case "inscricoes_abertas_em": return inscricoesAbertasEm(EDITAIS, args.referencia);
    case "estatisticas": return estatisticas(EDITAIS);
    default: throw new Error(`tool desconhecida: ${nome}`);
  }
}

function responder(id, result) {
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, result }) + "\n");
}
function responderErro(id, code, message) {
  process.stdout.write(
    JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } }) + "\n");
}

function tratar(msg) {
  const { id, method, params } = msg;
  if (id === undefined || id === null) return; // notificação: sem resposta
  try {
    switch (method) {
      case "initialize":
        responder(id, {
          protocolVersion: params?.protocolVersion ?? PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: { name: "concursos-br-data", version: "0.1.0" },
        });
        break;
      case "ping":
        responder(id, {});
        break;
      case "tools/list":
        responder(id, { tools: TOOLS });
        break;
      case "tools/call": {
        const resultado = chamarTool(params?.name, params?.arguments ?? {});
        responder(id, {
          content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }],
          isError: false,
        });
        break;
      }
      default:
        responderErro(id, -32601, `método não suportado: ${method}`);
    }
  } catch (err) {
    if (method === "tools/call") {
      responder(id, {
        content: [{ type: "text", text: String(err?.message ?? err) }],
        isError: true,
      });
    } else {
      responderErro(id, -32603, String(err?.message ?? err));
    }
  }
}

let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let corte;
  while ((corte = buffer.indexOf("\n")) >= 0) {
    const linha = buffer.slice(0, corte).trim();
    buffer = buffer.slice(corte + 1);
    if (!linha) continue;
    try {
      tratar(JSON.parse(linha));
    } catch {
      responderErro(null, -32700, "JSON inválido");
    }
  }
});
