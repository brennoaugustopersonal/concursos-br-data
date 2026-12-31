# Dicionário de dados

Uma ficha de `data/editais.json` = um concurso/cargo. Schema formal em
[`schema/edital.schema.json`](../schema/edital.schema.json); validação em
`scripts/validate.py`. **Campo incerto é `null`** e o motivo vai em `notas`.

| Campo | Tipo | Significado |
|---|---|---|
| `id` | string | Identificador estável em kebab-case. Nunca reutilizar. |
| `orgao` | string | Órgão responsável, por extenso. |
| `orgao_sigla` | string \| null | Sigla usual (GMI, PC-TO, PF, PRF). |
| `cargo` | string \| null | Cargo do edital; `null` se ainda não há edital. |
| `banca` | string \| null | Banca organizadora como consta na fonte; `null` se indefinida. |
| `edital_numero` | string \| null | Número/ano do edital, ex.: `001/2026`. |
| `data_publicacao` | data ISO \| null | Publicação do edital. |
| `esfera` | enum \| null | `federal`, `estadual`, `municipal` ou `distrital`. |
| `uf` | string \| null | Sigla da UF em maiúsculas; `null` em concurso nacional/sem local. |
| `municipio` | string \| null | Município do órgão/cargo, quando aplicável. |
| `escolaridade` | string \| null | Escolaridade exigida, como consta na fonte. |
| `vagas_imediatas` | inteiro \| null | Vagas imediatas. `0` só se a fonte disser que não há. |
| `vagas_cadastro_reserva` | inteiro \| null | Vagas de cadastro de reserva; mesma regra do `0`. |
| `salario_brl` | número \| null | Remuneração/subsídio/vencimento-base inicial em BRL, como na fonte. Adicionais em `notas`. |
| `taxa_inscricao_brl` | número \| null | Taxa de inscrição em BRL. |
| `inscricoes.inicio` / `inscricoes.fim` | data ISO \| null | Janela de inscrições (datas; horários/fuso em `notas`). |
| `data_prova` | data ISO \| null | Prova objetiva (ou primeira prova), se definida. |
| `requisitos_resumo` | string \| null | Resumo curto e factual; o edital oficial prevalece. |
| `link_oficial` | URL | Página oficial do órgão ou da banca. Nunca blog/curso/notícia. |
| `status` | enum | Ver tabela abaixo. |
| `fontes[]` | lista | `{titulo, url, acessado_em}` — pelo menos 1 fonte oficial. |
| `notas` | string | Incertezas, o que o salário inclui/não inclui, por que há `null`. |
| `atualizado_em` | data ISO | Última conferência da ficha contra as fontes. |

## Status

| Status | Quando usar |
|---|---|
| `sem_edital` | Nenhum edital/autorização localizado; banca/cargo/vagas/datas `null`. |
| `aguardando_autorizacao` | Pedido oficial existe, autorização ainda não saiu. |
| `autorizado` | Autorização publicada, edital ainda não. |
| `edital_publicado` | Edital publicado (inscrições podem não ter aberto). |
| `inscricoes_abertas` | Janela de inscrições em curso na última conferência. |
| `inscricoes_encerradas` | Inscrições encerradas, prova ainda não realizada. |
| `prova_realizada` | Prova aplicada, resultado/homologação pendentes. |
| `homologado` | Resultado final homologado. |
| `suspenso` | Suspenso por decisão oficial/judicial (explicar em `notas`). |
| `cancelado` | Cancelado oficialmente (explicar em `notas`). |

## Arquivos derivados (não editar à mão)

Gerados por `python3 scripts/build-derived.py` a partir de
`data/editais.json`: `data/bancas.json`, `data/cargos.json`,
`data/index.json` e o fallback embutido em `index.html`. O validador
falha se eles não conferirem com a fonte da verdade.
