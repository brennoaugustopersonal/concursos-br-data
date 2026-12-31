# Servidor MCP — concursos-br-data

Stub funcional de servidor [MCP (Model Context Protocol)](https://modelcontextprotocol.io)
sobre o dataset deste repositório. Permite que um assistente de IA consulte
editais, bancas, cargos e datas **sem raspar sites** e sempre com a fonte
oficial dentro da ficha retornada.

## Como rodar

```bash
node mcp/server.mjs     # ou: npm run mcp
```

Transporte **stdio** (JSON-RPC 2.0, uma mensagem por linha), sem
dependências e sem rede: o servidor lê `data/editais.json` local.

## Configuração em um cliente MCP

Exemplo genérico (ajuste o caminho absoluto do clone):

```json
{
  "mcpServers": {
    "concursos-br-data": {
      "command": "node",
      "args": ["/caminho/para/concursos-br-data/mcp/server.mjs"]
    }
  }
}
```

## Tools expostas

| Tool | Argumentos | Retorna |
|---|---|---|
| `buscar_editais` | `termo` (obrigatório) | fichas que casam todos os termos (sem acento/caixa) |
| `filtrar_editais` | `uf`, `esfera`, `status`, `banca`, `orgaoSigla`, `escolaridade`, `salarioMinimo`, `vagasMinimas`, `provaDe`, `provaAte` | fichas filtradas (E lógico) |
| `obter_edital` | `id` (obrigatório) | ficha completa, com `fontes` e `notas` |
| `listar_bancas` | — | bancas do dataset + ids dos editais |
| `listar_cargos` | — | cargos do dataset |
| `proximas_provas` | `referencia` (ISO, opcional) | provas a partir da data, em ordem |
| `inscricoes_abertas_em` | `referencia` (ISO, opcional) | editais com inscrição aberta na data |
| `estatisticas` | — | contagens por status/UF, vagas conhecidas |

Métodos JSON-RPC: `initialize`, `ping`, `tools/list`, `tools/call`.
Erros de tool voltam como `isError: true` com a mensagem; método
desconhecido volta como erro JSON-RPC `-32601`.

## Teste rápido manual

```bash
printf '%s\n%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"buscar_editais","arguments":{"termo":"guarda imperatriz"}}}' \
  | node mcp/server.mjs
```

## Limites honestos (é um stub)

- Somente leitura, dataset local carregado na inicialização (reinicie para
  ver dados novos), sem autenticação, sem resources/prompts, sem paginação.
- Não é um serviço hospedado e não busca nada na internet.
- Campo incerto no dataset é `null` — o servidor **não** completa lacunas.
  Quem consome deve mostrar a fonte oficial e mandar conferir o edital.
