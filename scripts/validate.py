#!/usr/bin/env python3
"""Validador do dataset concursos-br-data (Python stdlib, sem rede).

Uso:
    python3 scripts/validate.py                 # valida data/*.json do repo
    python3 scripts/validate.py caminho.json    # valida um arquivo de editais

Regras além do JSON Schema (schema/*.schema.json):
- ids únicos em kebab-case; nenhum campo fora do schema;
- datas ISO válidas e coerentes (inscrição início <= fim; prova >= publicação);
- status sem_edital exige banca/cargo/vagas/salário/datas null;
- status com edital exige banca, cargo e número do edital não-null;
- toda ficha tem >= 1 fonte oficial com URL http(s) e data de acesso;
- link_oficial aparece entre as fontes ou compartilha o domínio de uma fonte;
- data/bancas.json, data/cargos.json e data/index.json conferem com
  data/editais.json (são derivados; regenere com scripts/build-derived.py).
"""
from __future__ import annotations

import json
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
STATUS = {
    "sem_edital", "aguardando_autorizacao", "autorizado", "edital_publicado",
    "inscricoes_abertas", "inscricoes_encerradas", "prova_realizada",
    "homologado", "suspenso", "cancelado",
}
ESFERAS = {"federal", "estadual", "municipal", "distrital", None}
COM_EDITAL = {"edital_publicado", "inscricoes_abertas", "inscricoes_encerradas",
              "prova_realizada", "homologado"}
CAMPOS = {
    "id", "orgao", "orgao_sigla", "cargo", "banca", "edital_numero",
    "data_publicacao", "esfera", "uf", "municipio", "escolaridade",
    "vagas_imediatas", "vagas_cadastro_reserva", "salario_brl",
    "taxa_inscricao_brl", "inscricoes", "data_prova", "requisitos_resumo",
    "link_oficial", "status", "fontes", "notas", "atualizado_em",
}
ID_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
UF_RE = re.compile(r"^[A-Z]{2}$")


def _data(valor, campo, erros, ctx):
    if valor is None:
        return None
    if not isinstance(valor, str):
        erros.append(f"{ctx}: {campo} deve ser string ISO ou null")
        return None
    try:
        return date.fromisoformat(valor)
    except ValueError:
        erros.append(f"{ctx}: {campo}={valor!r} não é data ISO válida (AAAA-MM-DD)")
        return None


def _url_ok(valor):
    if not isinstance(valor, str):
        return False
    p = urlparse(valor)
    return p.scheme in ("http", "https") and bool(p.netloc)


def validar_edital(e, erros):
    ctx = e.get("id", "<sem id>") if isinstance(e, dict) else "<não-objeto>"
    if not isinstance(e, dict):
        erros.append(f"{ctx}: ficha deve ser um objeto JSON")
        return
    faltando = CAMPOS - e.keys()
    extras = e.keys() - CAMPOS
    if faltando:
        erros.append(f"{ctx}: campos faltando: {sorted(faltando)}")
    if extras:
        erros.append(f"{ctx}: campos fora do schema: {sorted(extras)}")
    if not ID_RE.match(str(e.get("id", ""))):
        erros.append(f"{ctx}: id fora do padrão kebab-case")
    if not isinstance(e.get("orgao"), str) or len(e["orgao"]) < 2:
        erros.append(f"{ctx}: orgao é obrigatório")
    if e.get("esfera") not in ESFERAS:
        erros.append(f"{ctx}: esfera inválida: {e.get('esfera')!r}")
    if e.get("uf") is not None and not UF_RE.match(str(e["uf"])):
        erros.append(f"{ctx}: uf deve ser sigla maiúscula de 2 letras ou null")
    if e.get("status") not in STATUS:
        erros.append(f"{ctx}: status inválido: {e.get('status')!r}")
    for campo in ("vagas_imediatas", "vagas_cadastro_reserva"):
        v = e.get(campo)
        if v is not None and (not isinstance(v, int) or isinstance(v, bool) or v < 0):
            erros.append(f"{ctx}: {campo} deve ser inteiro >= 0 ou null (nunca chute)")
    for campo in ("salario_brl", "taxa_inscricao_brl"):
        v = e.get(campo)
        if v is not None and (not isinstance(v, (int, float)) or isinstance(v, bool) or v < 0):
            erros.append(f"{ctx}: {campo} deve ser número >= 0 ou null")
    pub = _data(e.get("data_publicacao"), "data_publicacao", erros, ctx)
    prova = _data(e.get("data_prova"), "data_prova", erros, ctx)
    _data(e.get("atualizado_em"), "atualizado_em", erros, ctx)
    if e.get("atualizado_em") is None:
        erros.append(f"{ctx}: atualizado_em é obrigatório")
    insc = e.get("inscricoes")
    ini = fim = None
    if not isinstance(insc, dict) or set(insc) != {"inicio", "fim"}:
        erros.append(f"{ctx}: inscricoes deve ser {{inicio, fim}}")
    else:
        ini = _data(insc["inicio"], "inscricoes.inicio", erros, ctx)
        fim = _data(insc["fim"], "inscricoes.fim", erros, ctx)
    if ini and fim and ini > fim:
        erros.append(f"{ctx}: inscrições começam depois de terminar")
    if pub and prova and prova < pub:
        erros.append(f"{ctx}: data_prova anterior à publicação do edital")
    if not _url_ok(e.get("link_oficial")):
        erros.append(f"{ctx}: link_oficial deve ser URL http(s) do órgão/banca")
    fontes = e.get("fontes")
    if not isinstance(fontes, list) or not fontes:
        erros.append(f"{ctx}: fontes deve ter pelo menos 1 fonte oficial")
        fontes = []
    dominios = set()
    for f in fontes:
        if not isinstance(f, dict) or set(f) != {"titulo", "url", "acessado_em"}:
            erros.append(f"{ctx}: cada fonte deve ter titulo, url e acessado_em")
            continue
        if not _url_ok(f["url"]):
            erros.append(f"{ctx}: fonte com URL inválida: {f['url']!r}")
        else:
            dominios.add(urlparse(f["url"]).netloc)
        _data(f["acessado_em"], "fontes[].acessado_em", erros, ctx)
    if _url_ok(e.get("link_oficial")) and dominios \
            and urlparse(e["link_oficial"]).netloc not in dominios:
        erros.append(f"{ctx}: link_oficial fora dos domínios das fontes citadas")
    if not isinstance(e.get("notas"), str) or not e["notas"].strip():
        erros.append(f"{ctx}: notas é obrigatório (explique os nulls)")
    if e.get("status") == "sem_edital":
        for campo in ("banca", "cargo", "edital_numero", "data_publicacao",
                      "vagas_imediatas", "vagas_cadastro_reserva",
                      "salario_brl", "taxa_inscricao_brl", "data_prova"):
            if e.get(campo) is not None:
                erros.append(f"{ctx}: status sem_edital exige {campo}=null")
        if ini or fim:
            erros.append(f"{ctx}: status sem_edital exige inscrições null")
    if e.get("status") in COM_EDITAL:
        for campo in ("banca", "cargo", "edital_numero"):
            if not e.get(campo):
                erros.append(f"{ctx}: status {e['status']} exige {campo} preenchido")


def validar_editais(editais):
    erros = []
    if not isinstance(editais, list) or not editais:
        return ["dataset deve ser uma lista não vazia de fichas"]
    ids = [e.get("id") for e in editais if isinstance(e, dict)]
    if len(ids) != len(set(ids)):
        erros.append("ids duplicados no dataset")
    for e in editais:
        validar_edital(e, erros)
    return erros


def avisos_antigos(editais, hoje=None):
    hoje = hoje or date.today()
    avisos = []
    for e in editais:
        insc = e.get("inscricoes") if isinstance(e, dict) else None
        if not isinstance(insc, dict):
            continue
        try:
            fim = date.fromisoformat(insc.get("fim"))
        except (TypeError, ValueError):
            continue
        dias = (hoje - fim).days
        if dias > 90:
            avisos.append(f"{e.get('id', '<sem id>')}: inscrições encerradas há {dias} dias, revisar")
    return avisos


def validar_derivados(editais, bancas, cargos, indice):
    erros = []
    esperado_bancas = {}
    for e in editais:
        if e.get("banca"):
            esperado_bancas.setdefault(e["banca"], []).append(e["id"])
    obtido = {b.get("nome"): sorted(b.get("editais", [])) for b in bancas} \
        if isinstance(bancas, list) else {}
    if obtido != {k: sorted(v) for k, v in esperado_bancas.items()}:
        erros.append("data/bancas.json não confere com editais.json; "
                     "rode: python3 scripts/build-derived.py")
    for b in bancas if isinstance(bancas, list) else []:
        if b.get("total_editais") != len(b.get("editais", [])):
            erros.append(f"banca {b.get('nome')!r}: total_editais incorreto")
    esperado_cargos = sorted(
        (e["cargo"], e["id"]) for e in editais if e.get("cargo"))
    obtido_cargos = sorted(
        (c.get("cargo"), i)
        for c in (cargos if isinstance(cargos, list) else [])
        for i in c.get("editais", []))
    if obtido_cargos != esperado_cargos:
        erros.append("data/cargos.json não confere com editais.json; "
                     "rode: python3 scripts/build-derived.py")
    if isinstance(indice, dict):
        if indice.get("total_editais") != len(editais):
            erros.append("data/index.json: total_editais incorreto")
        if indice.get("total_bancas") != len(esperado_bancas):
            erros.append("data/index.json: total_bancas incorreto")
    else:
        erros.append("data/index.json deve ser um objeto")
    return erros


def main(argv):
    if len(argv) > 1:
        caminho = Path(argv[1])
        editais = json.loads(caminho.read_text(encoding="utf-8"))
        erros = validar_editais(editais)
    else:
        dados = ROOT / "data"
        editais = json.loads((dados / "editais.json").read_text(encoding="utf-8"))
        erros = validar_editais(editais)
        try:
            bancas = json.loads((dados / "bancas.json").read_text(encoding="utf-8"))
            cargos = json.loads((dados / "cargos.json").read_text(encoding="utf-8"))
            indice = json.loads((dados / "index.json").read_text(encoding="utf-8"))
            erros += validar_derivados(editais, bancas, cargos, indice)
        except FileNotFoundError as exc:
            erros.append(f"arquivo derivado faltando: {exc.filename}; "
                         "rode: python3 scripts/build-derived.py")
    avisos = avisos_antigos(editais) if isinstance(editais, list) else []
    if avisos:
        print(f"AVISO: {len(avisos)} edital(is) antigo(s) para revisar:")
        for aviso in avisos:
            print(f"  - {aviso}")
    if erros:
        print(f"FALHOU com {len(erros)} erro(s):")
        for erro in erros:
            print(f"  - {erro}")
        return 1
    print(f"OK: {len(editais)} edital(is) válido(s), fontes oficiais e "
          "derivados conferem.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
