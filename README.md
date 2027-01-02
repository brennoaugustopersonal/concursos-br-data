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

## Como rodar localmente

Você precisa de Git, Python 3 (o CI usa 3.12) e Node.js 18+ com npm
(o CI usa Node.js 20). Não precisa rodar `npm install` nem `pip install`.

```bash
git clone https://github.com/brennoaugustopersonal/concursos-br-data.git
cd concursos-br-data
npm run serve
```

Abra <http://localhost:8000> para usar o explorador. Também dá para abrir
[`index.html`](index.html) direto do disco: nesse caso, se o navegador não
carregar o JSON, a página usa a cópia embutida. Para ver a API JavaScript
em ação, rode `node examples/uso.mjs` na raiz.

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

## Como validar e testar

```bash
npm run build:derived  # só se mudou data/editais.json: regenera catálogos e cópia do explorador
npm run validate       # valida fichas e derivados, sem acessar a rede
npm test               # roda os testes Python e JavaScript
```

Para rodar as suítes de testes separadamente:

```bash
python3 -m unittest discover -s tests -p 'test_*.py' -v
node --test tests/api.test.mjs tests/mcp.test.mjs tests/mcp-pagination.test.mjs
```

O validador não confirma se a página oficial está no ar ou se os dados
batem com o edital: confira a fonte antes de propor alterações nas fichas.

## Exemplos de contribuição

| Tipo | Exemplo | Tempo estimado |
|---|---|---|
| Código/testes | Adicionar um teste que rejeita inscrições com início após o fim em `tests/test_validate.py`. | 30–60 min |
| Documentação | Explicar os parâmetros e a resposta da paginação em `mcp/README.md`. | 30 min |
| Dados | Corrigir o prazo de uma única ficha em `data/editais.json`, com link para a retificação oficial. | 30–45 min |

Quer abrir seu primeiro PR? Escolha uma [tarefa de entrada](docs/good-first-issues.md)
e siga o [passo a passo](CONTRIBUTING.md#seu-primeiro-pr).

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
