# Fontes e verificação

Como uma ficha entra (e continua) neste dataset.

## O que conta como fonte oficial

- Página do **órgão** (prefeitura, secretaria, polícia, tribunal, universidade)
  ou da **banca organizadora** contratada.
- Diário oficial / publicação oficial do edital ou da retificação.

## O que NÃO conta

Blog ou site de curso preparatório, portal de notícias, rede social,
agregador de concursos, PDF espelhado fora do domínio oficial. Eles servem
para **descobrir** que um edital saiu; a ficha só nasce depois de conferir
no órgão/banca.

## Checklist de conferência

1. Abrir `link_oficial` e cada URL de `fontes`; confirmar que são do órgão
   ou da banca e que falam deste concurso/cargo.
2. Conferir campo a campo: banca, número do edital, vagas (imediatas ×
   cadastro de reserva), salário (base × adicionais), taxa, janela de
   inscrições (com horário/fuso em `notas`), data da prova.
3. Campo que a fonte não informa → `null` + motivo em `notas`.
   Pedido de vagas/criação de cargos ≠ vagas de edital.
4. Atualizar `fontes[].acessado_em` e `atualizado_em` para a data da
   conferência.
5. Rodar `python3 scripts/build-derived.py && python3 scripts/validate.py
   && npm test`.

## Retificações e mudanças

Data/vaga/taxa mudou por retificação? Atualize a ficha, cite a retificação
em `fontes`/`notas` e ajuste `atualizado_em`. O histórico fica no git —
não apague a nota antiga se ela explicar um `null` que continua valendo.

## Fonte fora do ar

Não invente substituta: abra issue de correção com o que você encontrou.
Se houver nova página oficial equivalente, troque o link citando-a; se não
houver, a ficha ganha nota registrando a indisponibilidade e a data.
