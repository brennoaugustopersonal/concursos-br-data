"""Testes do aviso de inscrições encerradas há mais de 90 dias (issue #12)."""
import contextlib
import io
import json
import sys
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import validate  # noqa: E402

HOJE = date(2026, 12, 30)


def ficha(fim, ident="exemplo"):
    return {"id": ident, "inscricoes": {"inicio": None, "fim": fim}}


def dias_atras(dias, base=HOJE):
    return (base - timedelta(days=dias)).isoformat()


def ficha_valida(fim):
    dados = {campo: None for campo in validate.CAMPOS}
    fonte = "https://exemplo.gov.br/edital"
    dados.update(
        id="orgao-exemplo", orgao="Orgao Exemplo", status="suspenso",
        inscricoes={"inicio": None, "fim": fim}, link_oficial=fonte,
        fontes=[{"titulo": "Edital", "url": fonte, "acessado_em": "2026-01-01"}],
        notas="ficha de teste", atualizado_em="2026-01-01")
    return dados


class AvisosAntigosTest(unittest.TestCase):
    def avisos(self, editais):
        return validate.avisos_antigos(editais, hoje=HOJE)

    def test_limite_de_dias(self):
        casos = [(0, 0), (1, 0), (89, 0), (90, 0), (91, 1), (365, 1), (3650, 1)]
        for dias, esperado in casos:
            with self.subTest(dias=dias):
                self.assertEqual(len(self.avisos([ficha(dias_atras(dias))])), esperado)

    def test_data_futura_nao_avisa(self):
        self.assertEqual(self.avisos([ficha(dias_atras(-30))]), [])

    def test_mensagem_informa_id_e_dias(self):
        aviso = self.avisos([ficha(dias_atras(100), "pc-exemplo")])[0]
        self.assertIn("pc-exemplo", aviso)
        self.assertIn("100 dias", aviso)

    def test_ficha_sem_id(self):
        aviso = self.avisos([{"inscricoes": {"fim": dias_atras(100)}}])[0]
        self.assertIn("<sem id>", aviso)

    def test_datas_ausentes_ou_invalidas_sao_ignoradas(self):
        for fim in (None, "", "ontem", "31/12/2020", "2020-13-01", 20200101, [], {}):
            with self.subTest(fim=fim):
                self.assertEqual(self.avisos([ficha(fim)]), [])

    def test_estruturas_invalidas_nao_quebram(self):
        editais = ["texto", 1, None, [], {}, {"inscricoes": None},
                   {"inscricoes": "x"}, {"inscricoes": {}}]
        self.assertEqual(self.avisos(editais), [])

    def test_lista_vazia(self):
        self.assertEqual(self.avisos([]), [])

    def test_somente_antigos_e_na_ordem(self):
        editais = [ficha(dias_atras(200), "a"), ficha(dias_atras(10), "b"),
                   ficha(None, "c"), ficha(dias_atras(91), "d")]
        avisos = self.avisos(editais)
        self.assertEqual([a.split(":")[0] for a in avisos], ["a", "d"])

    def test_nao_altera_os_dados(self):
        editais = [ficha(dias_atras(200))]
        antes = json.dumps(editais)
        self.avisos(editais)
        self.assertEqual(json.dumps(editais), antes)

    def test_usa_a_data_de_hoje_por_padrao(self):
        fim = dias_atras(91, date.today())
        self.assertEqual(len(validate.avisos_antigos([ficha(fim)])), 1)


class CodigoDeSaidaTest(unittest.TestCase):
    def rodar(self, conteudo):
        with tempfile.TemporaryDirectory() as pasta:
            caminho = Path(pasta) / "editais.json"
            caminho.write_text(json.dumps(conteudo), encoding="utf-8")
            saida = io.StringIO()
            with contextlib.redirect_stdout(saida):
                codigo = validate.main(["validate.py", str(caminho)])
        return codigo, saida.getvalue()

    def test_so_aviso_nao_faz_falhar(self):
        codigo, saida = self.rodar([ficha_valida(dias_atras(200, date.today()))])
        self.assertEqual(codigo, 0, saida)
        self.assertIn("AVISO", saida)
        self.assertIn("- orgao-exemplo:", saida)
        self.assertIn("OK:", saida)

    def test_ficha_recente_nao_mostra_aviso(self):
        codigo, saida = self.rodar([ficha_valida(dias_atras(5, date.today()))])
        self.assertEqual(codigo, 0, saida)
        self.assertNotIn("AVISO", saida)

    def test_erro_continua_falhando_mesmo_com_aviso(self):
        errada = ficha_valida(dias_atras(200, date.today()))
        errada["status"] = "inexistente"
        codigo, saida = self.rodar([errada])
        self.assertEqual(codigo, 1)
        self.assertIn("AVISO", saida)
        self.assertIn("FALHOU", saida)

    def test_arquivo_que_nao_e_lista(self):
        for conteudo in (None, 5, {}, "x", []):
            with self.subTest(conteudo=conteudo):
                codigo, saida = self.rodar(conteudo)
                self.assertEqual(codigo, 1)
                self.assertNotIn("AVISO", saida)


if __name__ == "__main__":
    unittest.main()
