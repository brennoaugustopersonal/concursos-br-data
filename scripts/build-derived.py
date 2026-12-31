#!/usr/bin/env python3
"""Gera os arquivos derivados a partir de data/editais.json (fonte da verdade).

Gera:
- data/bancas.json   bancas presentes no dataset + ids dos seus editais
- data/cargos.json   cargos (não-null) + órgão/escolaridade + ids
- data/index.json    manifesto com contagens e data de atualização máxima
- bloco de fallback embutido em index.html (entre os marcadores
  FALLBACK-DATA:START/END), para o explorador abrir também via file://

Nada é inventado: tudo é agregação das fichas. Rode após editar editais.json:
    python3 scripts/build-derived.py && python3 scripts/validate.py
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def derivar(editais):
    bancas = {}
    cargos = {}
    for e in editais:
        if e.get("banca"):
            bancas.setdefault(e["banca"], []).append(e["id"])
        if e.get("cargo"):
            chave = (e["cargo"], e.get("orgao_sigla"), e.get("escolaridade"))
            cargos.setdefault(chave, []).append(e["id"])
    bancas_json = [
        {"nome": nome, "editais": sorted(ids), "total_editais": len(ids)}
        for nome, ids in sorted(bancas.items())
    ]
    cargos_json = [
        {"cargo": cargo, "orgao_sigla": sigla, "escolaridade": esc,
         "editais": sorted(ids)}
        for (cargo, sigla, esc), ids in sorted(cargos.items(),
                                               key=lambda kv: kv[0][0])
    ]
    indice = {
        "dataset": "concursos-br-data",
        "versao": "0.1.0",
        "atualizado_em": max(e["atualizado_em"] for e in editais),
        "total_editais": len(editais),
        "total_bancas": len(bancas_json),
        "total_cargos": len(cargos_json),
        "arquivos": ["data/editais.json", "data/bancas.json",
                     "data/cargos.json", "schema/edital.schema.json",
                     "schema/banca.schema.json", "schema/cargo.schema.json"],
        "regra": "Campo incerto é null com explicação em notas; toda ficha "
                 "aponta para fonte oficial. Confira sempre o edital na origem.",
    }
    return bancas_json, cargos_json, indice


def main():
    dados = ROOT / "data"
    editais = json.loads((dados / "editais.json").read_text(encoding="utf-8"))
    bancas, cargos, indice = derivar(editais)
    for nome, conteudo in (("bancas.json", bancas), ("cargos.json", cargos),
                           ("index.json", indice)):
        (dados / nome).write_text(
            json.dumps(conteudo, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8")
        print(f"gerado data/{nome}")
    html_path = ROOT / "index.html"
    if html_path.exists():
        html = html_path.read_text(encoding="utf-8")
        bloco = ("/* FALLBACK-DATA:START (gerado por "
                 "scripts/build-derived.py; não edite à mão) */\n"
                 "const FALLBACK_EDITAIS = "
                 + json.dumps(editais, ensure_ascii=False) + ";\n"
                 "/* FALLBACK-DATA:END */")
        novo, n = re.subn(
            r"/\* FALLBACK-DATA:START.*?FALLBACK-DATA:END \*/",
            lambda _m: bloco, html, flags=re.DOTALL)
        if n:
            html_path.write_text(novo, encoding="utf-8")
            print("atualizado fallback embutido em index.html")
        else:
            print("AVISO: marcadores FALLBACK-DATA não encontrados em index.html")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
