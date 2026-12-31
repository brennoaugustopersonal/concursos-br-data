# Changelog

Formato inspirado em [Keep a Changelog](https://keepachangelog.com/pt-BR/).
Datas em ISO (AAAA-MM-DD).

## [Não lançado]

## [0.1.0] - 2026-12-30

### Adicionado

- Dataset inicial com 4 fichas verificadas em fonte oficial:
  GMI Imperatriz 001/2026 (FSADU), PC-TO Oficial Investigador 1/2026
  (Cebraspe) e PF/PRF como `sem_edital` (campos desconhecidos `null`).
- Schemas JSON de edital, banca e cargo; validador Python stdlib
  (`scripts/validate.py`) e gerador de derivados
  (`scripts/build-derived.py`: bancas, cargos, manifesto e fallback do
  explorador).
- API JavaScript sem dependências (`src/index.js` + tipos): busca,
  filtro, bancas, cargos, próximas provas, inscrições abertas e
  estatísticas.
- Explorador web estático (`index.html`) com busca e filtros.
- Servidor MCP stub documentado (`mcp/server.mjs`) com 8 tools de leitura.
- Testes Python (unittest) e Node (`node:test`), CI no GitHub Actions,
  templates de issue/PR, README PT/EN, CONTRIBUTING e docs.
