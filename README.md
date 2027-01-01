# concursos-br-data

[![CI](https://github.com/brennoaugustopersonal/concursos-br-data/actions/workflows/ci.yml/badge.svg)](https://github.com/brennoaugustopersonal/concursos-br-data/actions/workflows/ci.yml)
![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-green)
![Sem dependências](https://img.shields.io/badge/depend%C3%AAncias-0-blue)

**Dataset aberto e validado de editais de concursos públicos do Brasil** —
órgão, cargo, banca, vagas, salário, inscrições, data da prova, status e
**fonte oficial** em cada ficha — com API JavaScript, explorador web
estático e servidor MCP para assistentes de IA consultarem sem raspar PDF.

**[English version](README.en.md)** · [Como contribuir](CONTRIBUTING.md) ·
[Good first issues](docs/good-first-issues.md) ·
[Dicionário de dados](docs/dicionario-de-dados.md)

> **O que este repositório NÃO é:** não tem banco de questões, não republica
> provas, gabaritos nem o texto dos editais, e não substitui a fonte oficial.
> É a ficha factual de cada concurso, com o link para conferir na origem.
> **Incerto = `null` + nota explicando. Nunca chute.**

## Dataset inicial (atualizado em 30/12/2026)

| id | Órgão / cargo | Banca | Vagas | Prova | Status |
|---|---|---|---|---|---|
| `gmi-imperatriz-2026-guarda-municipal` | GMI Imperatriz (MA) — Guarda Municipal, Edital 001/2026 | FSADU | 30 + 50 CR | 04/04/2027 | edital publicado |
| `pc-to-2026-oficial-investigador` | PC-TO — Oficial Investigador, Edital 1/2026 | Cebraspe | 323 | 25/04/2027 | edital publicado |
| `pf-sem-edital-2026` | Polícia Federal | — | — | — | sem edital* |
| `prf-sem-edital-2026` | Polícia Rodoviária Federal | — | — | — | sem edital* |

\* Até 30/12/2026 não foi localizado edital novo nem autorização para PF/PRF;
os campos desconhecidos ficam `null` com nota explicando — pedido de vagas ou
criação de cargos **não** vira número de vagas aqui. Veja `notas` em
[`data/editais.json`](data/editais.json).

## Explorar no navegador

Abra [`index.html`](index.html) direto do disco ou sirva a pasta:

```bash
python3 -m http.server 8000   # depois: http://localhost:8000
```

Busca sem acento + filtros por status, UF e banca, sem build e sem
dependências externas.

Clique em **Exportar CSV** para baixar os editais visíveis, na ordem da tela.
O arquivo `editais.csv` usa UTF-8 com BOM e vírgulas como separadores. Datas
seguem o formato AAAA-MM-DD, valores ausentes ficam em branco e zeros são
preservados. A exportação também funciona offline.

## Usar os dados

| Arquivo | O que é |
|---|---|
| [`data/editais.json`](data/editais.json) | fonte da verdade: lista de fichas |
| [`data/bancas.json`](data/bancas.json) | derivado: bancas + ids dos editais |
| [`data/cargos.json`](data/cargos.json) | derivado: cargos + ids dos editais |
| [`data/index.json`](data/index.json) | manifesto com contagens |
| [`schema/edital.schema.json`](schema/edital.schema.json) | JSON Schema (draft 2020-12) de uma ficha |

Datas são ISO `AAAA-MM-DD`; dinheiro é número em BRL (`salario_brl`,
`taxa_inscricao_brl`); desconhecido é `null`, nunca `0`.

## API JavaScript (sem dependências, ESM)

```js
import { readFileSync } from "node:fs";
import { buscar, filtrar, proximasProvas, estatisticas } from "./src/index.js";

const editais = JSON.parse(readFileSync("data/editais.json", "utf8"));
buscar(editais, "guarda imperatriz");                    // busca sem acento
filtrar(editais, { uf: "MA", status: "edital_publicado" });
filtrar(editais, { banca: "cebraspe", salarioMinimo: 5000 });
proximasProvas(editais, "2027-01-01");                   // ordenadas por data
estatisticas(editais);                                   // contagens rápidas
```

Funções: `normalizar`, `buscar`, `filtrar`, `porId`, `listarBancas`,
`listarCargos`, `proximasProvas`, `inscricoesAbertasEm`,
`inscricoesEncerrandoEm`, `estatisticas`
(tipos em [`src/index.d.ts`](src/index.d.ts); exemplo rodável em
[`examples/uso.mjs`](examples/uso.mjs)).

## Servidor MCP (para assistentes de IA)

```bash
node mcp/server.mjs
```

Expõe `buscar_editais`, `filtrar_editais`, `obter_edital`, `listar_bancas`,
`listar_cargos`, `proximas_provas`, `inscricoes_abertas_em` e
`estatisticas` via stdio/JSON-RPC. Configuração de cliente e limites do
stub em [`mcp/README.md`](mcp/README.md).

## Validar e testar

```bash
python3 scripts/build-derived.py   # regenera bancas/cargos/index + fallback do explorador
python3 scripts/validate.py        # schema + regras de coerência + derivados (stdlib, sem rede)
python3 -m unittest discover -s tests -p 'test_*.py' -v
node --test tests/api.test.mjs tests/mcp.test.mjs                 # API JS + servidor MCP
# ou tudo de uma vez:
npm test
```

## Regras de ouro dos dados

1. **Só com link oficial** — página do órgão ou da banca organizadora.
   Blog de curso, notícia e rede social servem para descobrir, não como fonte.
2. **Incerto = `null` + nota.** Nunca invente vaga, salário ou data.
   `0` só quando a fonte diz explicitamente que não há.
3. **Salário é o da fonte** (base/subsídio inicial); adicional vai em `notas`.
4. **Status honesto:** `sem_edital`, `aguardando_autorizacao`, `autorizado`,
   `edital_publicado`, `inscricoes_abertas`, `inscricoes_encerradas`,
   `prova_realizada`, `homologado`, `suspenso`, `cancelado`.
5. **Derivados não se editam à mão** — corrija `data/editais.json` e rode
   `python3 scripts/build-derived.py`.

## Estrutura

```
data/        editais.json (fonte da verdade) + bancas/cargos/index derivados
schema/      JSON Schemas de edital, banca e cargo
src/         API JavaScript (index.js + index.d.ts)
mcp/         servidor MCP stub documentado (server.mjs + README.md)
scripts/     validate.py e build-derived.py (Python stdlib)
tests/       unittest (Python) + node:test (API e MCP)
examples/    uso.mjs rodável + ficha fictícia para copiar
docs/        dicionário de dados, fontes/verificação, good first issues
index.html   explorador web estático (busca + filtros)
```

Quer adicionar ou corrigir um edital? Veja [CONTRIBUTING.md](CONTRIBUTING.md)
e as [good first issues](docs/good-first-issues.md).

## Licença

[MIT](LICENSE) © 2026 Brenno. Os dados factuais apontam para as fontes
oficiais citadas em cada ficha; confira sempre o edital na origem antes de
se inscrever ou pagar qualquer taxa.
