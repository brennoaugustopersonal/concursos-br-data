# Good first issues

Tarefas pequenas para quem está chegando. Consulte as
[issues abertas com a etiqueta `good first issue`](https://github.com/brennoaugustopersonal/concursos-br-data/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22)
e confira os comentários e PRs relacionados antes de pegar uma tarefa.
Por exemplo, a [exportação CSV (#9)](https://github.com/brennoaugustopersonal/concursos-br-data/issues/9)
já tem o [PR #19](https://github.com/brennoaugustopersonal/concursos-br-data/pull/19)
em revisão.

Se a ideia abaixo ainda não tiver issue, abra uma usando os templates e
descreva o recorte antes de começar. Siga o
[passo a passo do primeiro PR](../CONTRIBUTING.md#seu-primeiro-pr).
Rode `npm run validate` e `npm test`; se mexer em dados, cite a **fonte
oficial** e use **`null` + nota** para o que não for possível confirmar.

## Dados (só JSON + fonte oficial)

1. **Adicionar um edital municipal/estadual da sua cidade/UF** com link
   oficial do órgão ou da banca, seguindo
   [`examples/edital.exemplo.json`](../examples/edital.exemplo.json).
2. **Conferir uma ficha existente contra a fonte** e atualizar
   `fontes[].acessado_em`/`atualizado_em` (ou corrigir o que mudou por
   retificação, citando a retificação em `notas`).
3. **Preencher `requisitos_resumo` da GMI** a partir do edital oficial na
   FSADU (hoje é `null`), resumindo sem copiar o texto do edital.
4. **Adicionar ficha `aguardando_autorizacao`** de um concurso com pedido
   oficial publicado — vagas/salário/datas `null`, explicando em `notas`
   que pedido não é autorização.
5. **Traduzir o dicionário de dados** (`docs/dicionario-de-dados.md`) para
   inglês em `docs/data-dictionary.en.md`, mantendo os nomes dos campos.

## Código (API JS / explorador)

6. **`filtrar` por `municipio`** na API JS, com teste em `tests/api.test.mjs`
   e tipo em `src/index.d.ts`.
7. **Ordenação no explorador** (`index.html`): select para ordenar cards por
   data da prova, salário ou vagas, tratando `null` como “por último”.
8. **Botão “copiar JSON da ficha”** em cada card do explorador, usando
   `navigator.clipboard` com fallback silencioso.
9. **Realçar o foco do teclado nos filtros** (`index.html`): usar
   `:focus-visible` e conferir com Tab o foco da busca, dos seletores e
   da caixa de seleção.

## MCP / validador / testes

10. **Documentar a paginação já implementada** em `mcp/README.md`: listar
    `limit` e `offset` e mostrar a resposta com `editais`, `total`,
    `limit` e `offset`.
11. **Testar a ordem das datas de inscrição** em `tests/test_validate.py`:
    cobrir a regra que rejeita início posterior ao fim e aceita datas iguais.
12. **Teste de que o fallback do `index.html` confere com
    `data/editais.json`** (parse do bloco `FALLBACK-DATA`), falhando se
    alguém esquecer de rodar `scripts/build-derived.py`.

## Docs

13. **FAQ curto** (`docs/faq.md`): por que `null` e não `0`, por que blog de
    curso não é fonte, como citar o dataset, o que fazer se a fonte sair
    do ar.
