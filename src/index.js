/**
 * concursos-br-data — API JS simples (sem dependências, ESM).
 *
 * As funções são puras: recebem a lista de editais (data/editais.json) e
 * devolvem resultados novos, sem mutar a entrada. Campo incerto no dataset
 * é `null`; filtros tratam `null` como "não casa", nunca como zero.
 *
 * @example
 * import editais from "../data/editais.json" with { type: "json" };
 * import { buscar, filtrar, proximasProvas } from "./src/index.js";
 * buscar(editais, "guarda imperatriz");
 * filtrar(editais, { uf: "MA", status: "edital_publicado" });
 */

/** Remove acentos e baixa a caixa, para busca tolerante em PT-BR. */
export function normalizar(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

const CAMPOS_BUSCA = ["id", "orgao", "orgao_sigla", "cargo", "banca",
  "edital_numero", "municipio", "uf", "escolaridade", "status", "notas"];

/**
 * Busca textual: todos os termos (separados por espaço) precisam aparecer
 * em algum campo da ficha, ignorando acentos e caixa.
 * `buscar(editais, "")` devolve todos.
 */
export function buscar(editais, termo) {
  const termos = normalizar(termo).split(/\s+/).filter(Boolean);
  if (!termos.length) return [...editais];
  return editais.filter((e) => {
    const texto = normalizar(CAMPOS_BUSCA.map((c) => e[c] ?? "").join(" "));
    return termos.every((t) => texto.includes(t));
  });
}

/**
 * Filtra por critérios exatos. Todos são opcionais e combináveis (E lógico):
 * { uf, esfera, status, banca, orgaoSigla, escolaridade,
 *   salarioMinimo, vagasMinimas, provaDe, provaAte }
 * Datas no formato ISO "AAAA-MM-DD". `banca`/`escolaridade` casam por
 * substring normalizada; os demais, por igualdade (uf/esfera/status em
 * caixa-insensível). Fichas com o campo `null` não casam com filtro dele.
 */
export function filtrar(editais, criterios = {}) {
  const {
    uf, esfera, status, banca, orgaoSigla, escolaridade,
    salarioMinimo, vagasMinimas, provaDe, provaAte,
  } = criterios;
  return editais.filter((e) => {
    if (uf && normalizar(e.uf) !== normalizar(uf)) return false;
    if (esfera && normalizar(e.esfera) !== normalizar(esfera)) return false;
    if (status && normalizar(e.status) !== normalizar(status)) return false;
    if (orgaoSigla && normalizar(e.orgao_sigla) !== normalizar(orgaoSigla)) return false;
    if (banca && !normalizar(e.banca).includes(normalizar(banca))) return false;
    if (escolaridade && !normalizar(e.escolaridade).includes(normalizar(escolaridade))) return false;
    if (salarioMinimo != null && !(e.salario_brl >= salarioMinimo)) return false;
    if (vagasMinimas != null && !(e.vagas_imediatas >= vagasMinimas)) return false;
    if (provaDe && !(e.data_prova >= provaDe)) return false;
    if (provaAte && !(e.data_prova <= provaAte)) return false;
    return true;
  });
}

/** Uma ficha pelo id estável, ou `null` se não existir. */
export function porId(editais, id) {
  return editais.find((e) => e.id === id) ?? null;
}

/** Bancas presentes no dataset (não-null), ordenadas, com seus editais. */
export function listarBancas(editais) {
  const mapa = new Map();
  for (const e of editais) {
    if (!e.banca) continue;
    if (!mapa.has(e.banca)) mapa.set(e.banca, []);
    mapa.get(e.banca).push(e.id);
  }
  return [...mapa.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "pt-BR"))
    .map(([nome, ids]) => ({ nome, editais: ids.sort(), total_editais: ids.length }));
}

/** Cargos presentes no dataset (não-null), ordenados pelo nome do cargo. */
export function listarCargos(editais) {
  return editais
    .filter((e) => e.cargo)
    .map((e) => ({
      cargo: e.cargo,
      orgao_sigla: e.orgao_sigla,
      escolaridade: e.escolaridade,
      edital: e.id,
    }))
    .sort((a, b) => a.cargo.localeCompare(b.cargo, "pt-BR"));
}

/**
 * Provas a partir de uma data de referência (ISO; padrão: hoje),
 * ordenadas da mais próxima para a mais distante.
 */
export function proximasProvas(editais, referencia = new Date().toISOString().slice(0, 10)) {
  return editais
    .filter((e) => e.data_prova && e.data_prova >= referencia)
    .sort((a, b) => a.data_prova.localeCompare(b.data_prova));
}

/** Editais cujas inscrições incluem a data de referência (ISO; padrão: hoje). */
export function inscricoesAbertasEm(editais, referencia = new Date().toISOString().slice(0, 10)) {
  return editais.filter((e) =>
    e.inscricoes?.inicio && e.inscricoes?.fim &&
    e.inscricoes.inicio <= referencia && referencia <= e.inscricoes.fim);
}

/**
 * Editais cujas inscrições terminam entre a data de referência (ISO; padrão:
 * hoje) e `dias` depois dela, incluindo os dois extremos, do prazo mais
 * próximo para o mais distante. Fichas sem data de fim não entram.
 */
export function inscricoesEncerrandoEm(editais, dias = 7, referencia = new Date().toISOString().slice(0, 10)) {
  const limite = new Date(`${referencia}T00:00:00Z`);
  limite.setUTCDate(limite.getUTCDate() + dias);
  const ate = limite.toISOString().slice(0, 10);
  return editais
    .filter((e) => e.inscricoes?.fim && e.inscricoes.fim >= referencia && e.inscricoes.fim <= ate)
    .sort((a, b) => a.inscricoes.fim.localeCompare(b.inscricoes.fim));
}

/** Contagens rápidas do dataset (para dashboards e o explorador). */
export function estatisticas(editais) {
  const porStatus = {};
  const porUf = {};
  let vagasImediatas = 0;
  for (const e of editais) {
    porStatus[e.status] = (porStatus[e.status] ?? 0) + 1;
    if (e.uf) porUf[e.uf] = (porUf[e.uf] ?? 0) + 1;
    if (typeof e.vagas_imediatas === "number") vagasImediatas += e.vagas_imediatas;
  }
  return {
    total: editais.length,
    totalBancas: listarBancas(editais).length,
    totalCargos: listarCargos(editais).length,
    vagasImediatasConhecidas: vagasImediatas,
    porStatus,
    porUf,
    atualizadoEm: editais.reduce(
      (max, e) => (e.atualizado_em > max ? e.atualizado_em : max), ""),
  };
}

export default {
  normalizar, buscar, filtrar, porId, listarBancas, listarCargos,
  proximasProvas, inscricoesAbertasEm, inscricoesEncerrandoEm, estatisticas,
};
