<!-- Obrigado pela contribuição! Preencha o que se aplica e apague o resto. -->

## O que muda

<!-- Resumo em 1–3 frases. Um edital por PR facilita a revisão. -->

## Fonte oficial (obrigatório para mudança de dados)

- Ficha(s): `id-da-ficha`
- Link oficial conferido: https://…
- Conferido em: AAAA-MM-DD
- Campos alterados e por quê (retificação? status? correção?):
- Campos que ficaram `null` e o motivo (vai em `notas`):

## Checklist

- [ ] Só fonte oficial do órgão/banca (nada de blog de curso/notícia como fonte)
- [ ] Incerto ficou `null` + nota; nenhum número inventado; `0` só se a fonte diz
- [ ] Rodei `python3 scripts/build-derived.py` (derivados regenerados, não editados à mão)
- [ ] Rodei `python3 scripts/validate.py` — OK
- [ ] Rodei `npm test` — tudo verde
- [ ] (Código) função nova tem teste e, se for API, tipo em `src/index.d.ts`
