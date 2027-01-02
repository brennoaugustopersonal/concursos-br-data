# concursos-br-data

[![CI](https://github.com/brennoaugustopersonal/concursos-br-data/actions/workflows/ci.yml/badge.svg)](https://github.com/brennoaugustopersonal/concursos-br-data/actions/workflows/ci.yml)
![MIT License](https://img.shields.io/badge/license-MIT-green)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-blue)

**Open, validated dataset of Brazilian public-service exam notices
(*editais de concursos públicos*)** — agency, role, examining board
(*banca*), openings, salary, registration window, exam date, status and an
**official source link** in every record — plus a JavaScript API, a static
web explorer and an MCP server so AI assistants can query it without
scraping PDFs.

**[Versão em português](README.md)** · [Contributing](CONTRIBUTING.md) ·
[Good first issues](docs/good-first-issues.md) ·
[Data dictionary (PT-BR)](docs/dicionario-de-dados.md)

> **What this repository is NOT:** no question bank, no republished exams,
> answer keys or notice text, and it never replaces the official source.
> Each record is a factual summary linking back to the origin.
> **Uncertain = `null` + an explanatory note. Never a guess.**

## Initial dataset (updated 2026-12-30)

| id | Agency / role | Board | Openings | Exam | Status |
|---|---|---|---|---|---|
| `gmi-imperatriz-2026-guarda-municipal` | GMI Imperatriz (MA) — Municipal Guard, Notice 001/2026 | FSADU | 30 + 50 reserve | 2027-04-04 | notice published |
| `pc-to-2026-oficial-investigador` | PC-TO — Investigator Officer, Notice 1/2026 | Cebraspe | 323 | 2027-04-25 | notice published |
| `pf-sem-edital-2026` | Federal Police (PF) | — | — | — | no notice* |
| `prf-sem-edital-2026` | Federal Highway Police (PRF) | — | — | — | no notice* |

\* As of 2026-12-30 no new notice or authorization was found for PF/PRF;
unknown fields stay `null` with a note — a request for openings is **not**
an openings count. See `notas` in [`data/editais.json`](data/editais.json).
Field names are in Portuguese; see the
[data dictionary](docs/dicionario-de-dados.md).

## Browse it

Open [`index.html`](index.html) from disk or serve the folder:

```bash
python3 -m http.server 8000   # then: http://localhost:8000
```

Accent-insensitive search plus status/UF/board filters, no build step and
no external dependencies.

Select **Exportar CSV** to download visible records in display order.
The comma-separated `editais.csv` uses UTF-8 with a BOM and YYYY-MM-DD dates.
Missing values are blank and zeros are preserved. Export also works offline.

## Use the data

| File | What it is |
|---|---|
| [`data/editais.json`](data/editais.json) | source of truth: list of records |
| [`data/bancas.json`](data/bancas.json) | derived: boards + record ids |
| [`data/cargos.json`](data/cargos.json) | derived: roles + record ids |
| [`data/index.json`](data/index.json) | manifest with counts |
| [`schema/edital.schema.json`](schema/edital.schema.json) | JSON Schema (draft 2020-12) for one record |

Dates are ISO `YYYY-MM-DD`; money is a number in BRL (`salario_brl`,
`taxa_inscricao_brl`); unknown is `null`, never `0`.

## JavaScript API (zero dependencies, ESM)

```js
import { readFileSync } from "node:fs";
import { buscar, filtrar, proximasProvas, estatisticas } from "./src/index.js";

const editais = JSON.parse(readFileSync("data/editais.json", "utf8"));
buscar(editais, "guarda imperatriz");                    // accent-insensitive search
filtrar(editais, { uf: "MA", status: "edital_publicado" });
filtrar(editais, { banca: "cebraspe", salarioMinimo: 5000 });
proximasProvas(editais, "2027-01-01");                   // upcoming exams, sorted
estatisticas(editais);                                   // quick counts
```

Functions: `normalizar`, `buscar`, `filtrar`, `porId`, `listarBancas`,
`listarCargos`, `proximasProvas`, `inscricoesAbertasEm`, `estatisticas`
(types in [`src/index.d.ts`](src/index.d.ts); runnable example in
[`examples/uso.mjs`](examples/uso.mjs)).

## MCP server (for AI assistants)

```bash
node mcp/server.mjs
```

Exposes `buscar_editais`, `filtrar_editais`, `obter_edital`,
`listar_bancas`, `listar_cargos`, `proximas_provas`,
`inscricoes_abertas_em` and `estatisticas` over stdio/JSON-RPC. Client
configuration and stub limits in [`mcp/README.md`](mcp/README.md).

## Validate and test

```bash
python3 scripts/build-derived.py   # regenerate derived files + explorer fallback
python3 scripts/validate.py        # schema + consistency rules (stdlib, offline)
python3 -m unittest discover -s tests -p 'test_*.py' -v
node --test tests/api.test.mjs tests/mcp.test.mjs                 # JS API + MCP server
# or everything at once:
npm test
```

## Golden rules for the data

1. **Official link only** — agency or examining-board page. Prep-course
   blogs, news and social media are for discovery, not as sources.
2. **Uncertain = `null` + note.** Never invent openings, salary or dates.
   `0` only when the source explicitly says there are none.
3. **Salary as stated in the source** (initial base/subsidy); bonuses go in
   `notas`.
4. **Honest status:** `sem_edital`, `aguardando_autorizacao`, `autorizado`,
   `edital_publicado`, `inscricoes_abertas`, `inscricoes_encerradas`,
   `prova_realizada`, `homologado`, `suspenso`, `cancelado`.
5. **Never hand-edit derived files** — fix `data/editais.json` and run
   `python3 scripts/build-derived.py`.

## License

[MIT](LICENSE) © 2026 Brenno. Factual data points to the official sources
cited in each record; always check the notice at the origin before
registering or paying any fee.
