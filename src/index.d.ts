export interface Fonte {
  titulo: string;
  url: string;
  acessado_em: string;
}

export type Status =
  | "sem_edital" | "aguardando_autorizacao" | "autorizado"
  | "edital_publicado" | "inscricoes_abertas" | "inscricoes_encerradas"
  | "prova_realizada" | "homologado" | "suspenso" | "cancelado";

export interface Edital {
  id: string;
  orgao: string;
  orgao_sigla: string | null;
  cargo: string | null;
  banca: string | null;
  edital_numero: string | null;
  data_publicacao: string | null;
  esfera: "federal" | "estadual" | "municipal" | "distrital" | null;
  uf: string | null;
  municipio: string | null;
  escolaridade: string | null;
  vagas_imediatas: number | null;
  vagas_cadastro_reserva: number | null;
  salario_brl: number | null;
  taxa_inscricao_brl: number | null;
  inscricoes: { inicio: string | null; fim: string | null };
  data_prova: string | null;
  requisitos_resumo: string | null;
  link_oficial: string;
  status: Status;
  fontes: Fonte[];
  notas: string;
  atualizado_em: string;
}

export interface CriteriosFiltro {
  uf?: string;
  esfera?: string;
  status?: Status | string;
  banca?: string;
  orgaoSigla?: string;
  escolaridade?: string;
  salarioMinimo?: number;
  vagasMinimas?: number;
  provaDe?: string;
  provaAte?: string;
}

export declare function normalizar(texto: unknown): string;
export declare function buscar(editais: Edital[], termo: string): Edital[];
export declare function filtrar(editais: Edital[], criterios?: CriteriosFiltro): Edital[];
export declare function porId(editais: Edital[], id: string): Edital | null;
export declare function listarBancas(editais: Edital[]):
  { nome: string; editais: string[]; total_editais: number }[];
export declare function listarCargos(editais: Edital[]):
  { cargo: string; orgao_sigla: string | null; escolaridade: string | null; edital: string }[];
export declare function proximasProvas(editais: Edital[], referencia?: string): Edital[];
export declare function inscricoesAbertasEm(editais: Edital[], referencia?: string): Edital[];
export declare function estatisticas(editais: Edital[]): {
  total: number;
  totalBancas: number;
  totalCargos: number;
  vagasImediatasConhecidas: number;
  porStatus: Record<string, number>;
  porUf: Record<string, number>;
  atualizadoEm: string;
};
