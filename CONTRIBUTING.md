# Como contribuir — concursos-br-data

Obrigado pelo interesse! Este dataset só vale alguma coisa se cada ficha
for **verificável na fonte oficial**. Contribuição boa aqui é pequena,
citada e validada.

## O que aceitamos

- **Novo edital** com link oficial do órgão ou da banca.
- **Correção** de ficha existente (retificação, nova data, status mudou),
  sempre com a fonte oficial da mudança.
- **Melhoria de código/docs** (API JS, MCP, explorador, validador, testes).
- Comece pelas [good first issues](docs/good-first-issues.md).

## O que não aceitamos

- Questões, provas, gabaritos ou texto republicado de edital.
- Número sem fonte oficial (blog de curso/notícia não é fonte).
- Vaga/salário/data “estimados”: incerto é `null` + explicação em `notas`.
- Edição manual de `data/bancas.json`, `data/cargos.json`, `data/index.json`
  ou do fallback embutido em `index.html` (são gerados).

## Seu primeiro PR

1. **Escolha uma tarefa e faça o fork.** Veja as
   [good first issues](docs/good-first-issues.md), confira se alguém já está
   trabalhando nela e comente na issue qual parte você quer fazer. No GitHub,
   clique em **Fork** no repositório original.
2. **Clone seu fork.** Troque `SEU-USUARIO` pelo seu usuário no GitHub.

   ```bash
   git clone https://github.com/SEU-USUARIO/concursos-br-data.git
   cd concursos-br-data
   ```

3. **Crie uma branch a partir de `main`.** Não trabalhe direto na `main`.

   ```bash
   git switch -c minha-primeira-contribuicao main
   ```

4. **Edite apenas o necessário para a tarefa.** Veja os exemplos abaixo.
   Para alterações no explorador, rode `npm run serve` e acesse
   <http://localhost:8000>. Não é preciso instalar dependências do projeto;
   use Python 3 e Node.js 18+ com npm.
5. **Valide e teste na raiz.** Se você editou `data/editais.json`,
   rode `npm run build:derived` primeiro. Depois, rode:

   ```bash
   npm run validate
   npm test
   git status --short
   ```

6. **Envie a branch e abra o PR.** Use `git add` com os caminhos dos arquivos
   que fazem parte da contribuição, depois:

   ```bash
   git commit -m "Descreve a contribuição"
   git push -u origin minha-primeira-contribuicao
   ```

   Abra o PR da branch do seu fork para a `main` do repositório original.
   Preencha o template com a issue relacionada, o que mudou e os resultados
   dos checks. Se você alterou dados, inclua a fonte oficial. Aguarde a
   revisão: o merge na `main` depende do aval do Brenno.

## Exemplos de contribuição

| Tipo | Exemplo | Tempo estimado |
|---|---|---|
| Documentação | Atualizar a tabela de ferramentas em `mcp/README.md` com um exemplo de resposta paginada. | 15–30 min |
| Código, testes ou acessibilidade | Adicionar um teste para início de inscrição posterior ao fim em `tests/test_validate.py` ou realçar o foco do teclado nos filtros em `index.html`. | 30–60 min |
| Dados | Corrigir o prazo de uma ficha em `data/editais.json` usando uma retificação oficial, com link e data de acesso. | 30–45 min |

## Adicionando ou corrigindo um edital

1. Copie o formato de [`examples/edital.exemplo.json`](examples/edital.exemplo.json)
   e confira os campos no [dicionário de dados](docs/dicionario-de-dados.md)
   e em [`schema/edital.schema.json`](schema/edital.schema.json).
2. `id` estável em kebab-case, ex.: `pc-to-2026-oficial-investigador`.
   Nunca reutilize um id para outro concurso.
3. `link_oficial` e cada item de `fontes` devem ser páginas do órgão ou da
   banca, com `acessado_em` = data em que você conferiu.
4. Salário é o valor da fonte (base/subsídio inicial); adicionais e
   incertezas vão em `notas`. `0` só se a fonte disser que não há.
5. Status honesto: pedido de vagas não é `autorizado`; autorização não é
   `edital_publicado`. Na dúvida, status mais conservador + nota.
6. Regenere os derivados e valide:

   ```bash
   python3 scripts/build-derived.py
   python3 scripts/validate.py
   npm test
   ```

7. Abra o PR preenchendo o template (fonte oficial, o que mudou, como
   conferiu). Um edital por PR facilita a revisão.

## Mexendo no código

- Sem dependências novas sem discutir antes: o projeto roda com Python
  stdlib + Node ≥ 18 puros, de propósito.
- Toda função nova da API/MCP precisa de teste em `tests/`.
- Rode `npm test` antes de abrir o PR. Ele inclui a suíte JavaScript de
  paginação do MCP, que o workflow atual não executa.

## Revisão

Mantenedores conferem a fonte oficial citada antes de mesclar. Se a fonte
sair do ar ou mudar, a ficha é corrigida com nota — histórico fica no git.

## Código de conduta

Seja respeitoso e direto; critique a ficha/fonte, não a pessoa. Veja
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
