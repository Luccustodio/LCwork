import type { DadosPagamento } from "./cobranca";
import type { Timestamp } from "firebase/firestore";

export const categoriasDespesa = {
  bancoDados: "Banco de dados",
  hospedagem: "Hospedagem",
  dominio: "Domínio",
  armazenamento: "Armazenamento",
  api: "APIs e integrações",
  software: "Ferramentas e softwares",
  contabilidade: "Contabilidade",
  terceirizados: "Serviços terceirizados",
  impostos: "Impostos e taxas",
  equipamentos: "Equipamentos",
  marketing: "Marketing e publicidade",
  administrativa: "Despesas administrativas",
  outros: "Outros"
} as const;

export type CategoriaDespesa =
  keyof typeof categoriasDespesa;

export const tiposDespesa = {
  fixa: "Fixa",
  variavel: "Variável"
} as const;

export type TipoDespesa =
  keyof typeof tiposDespesa;

export const frequenciasDespesa = {
  avulsa: "Avulsa",
  semanal: "Semanal",
  mensal: "Mensal",
  trimestral: "Trimestral",
  semestral: "Semestral",
  anual: "Anual"
} as const;

export type FrequenciaDespesa =
  keyof typeof frequenciasDespesa;

export const destinacoesDespesa = {
  direta: "Custo direto",
  operacional: "Despesa operacional"
} as const;

export type DestinacaoDespesa =
  keyof typeof destinacoesDespesa;

export const responsaveisDespesa = {
  lc: "LC Solutions",
  cliente: "Empresa cliente"
} as const;

export type ResponsavelDespesa =
  keyof typeof responsaveisDespesa;

export const statusDespesa = {
  pendente: "Pendente",
  parcial: "Parcial",
  paga: "Paga",
  atrasada: "Atrasada",
  cancelada: "Cancelada"
} as const;

export type StatusDespesa =
  keyof typeof statusDespesa;

export interface DadosDespesa {
  descricao: string;
  categoria: CategoriaDespesa;

  fornecedorId: string | null;

  tipo: TipoDespesa;
  frequencia: FrequenciaDespesa;
  destinacao: DestinacaoDespesa;

  empresaCodigo: string | null;
  produtoCodigo: string | null;

  responsavelPagamento: ResponsavelDespesa;

  competencia: string;
  vencimento: string;

  valorCentavos: number;

  notaFiscal: string;
  observacoes: string;
}

export interface Despesa extends DadosDespesa {
  id: string;

  valorPagoCentavos: number;
  saldoCentavos: number;

  cancelada: boolean;
  motivoCancelamento: string;

  canceladaEm?: Timestamp;
  canceladaPor?: string;

  recorrenciaId?: string;

  ultimaMovimentacaoId?: string;
  ultimaMovimentacaoTipo?: "pagamento" | "estorno";

  criadoEm: Timestamp;
  criadoPor: string;

  atualizadoEm: Timestamp;
  atualizadoPor: string;
}

export function novaDespesa(
  dataReferencia: string
): DadosDespesa {
  return {
    descricao: "",
    categoria: "outros",

    fornecedorId: null,

    tipo: "variavel",
    frequencia: "avulsa",
    destinacao: "operacional",

    empresaCodigo: null,
    produtoCodigo: null,

    responsavelPagamento: "lc",

    competencia: dataReferencia.slice(0, 7),
    vencimento: dataReferencia,

    valorCentavos: 0,

    notaFiscal: "",
    observacoes: ""
  };
}

export function obterStatusDespesa(
  despesa: Despesa,
  dataAtual: string
): StatusDespesa {
  if (despesa.cancelada) {
    return "cancelada";
  }

  if (despesa.saldoCentavos === 0) {
    return "paga";
  }

  if (despesa.vencimento < dataAtual) {
    return "atrasada";
  }

  if (despesa.valorPagoCentavos > 0) {
    return "parcial";
  }

  return "pendente";
}


export interface PagamentoDespesa extends DadosPagamento {
  id: string;
  despesaId: string;
  empresaCodigo: string | null;
  responsavelPagamento: ResponsavelDespesa;
  criadoEm: Timestamp;
  criadoPor: string;
}
export interface EstornoDespesa {
  id: string;
  despesaId: string;
  pagamentoId: string;
  empresaCodigo: string | null;
  responsavelPagamento: ResponsavelDespesa;
  valorCentavos: number;
  justificativa: string;
  criadoEm: Timestamp;
  criadoPor: string;
}


export const situacoesPagamentoDespesa = {
  registrado: "Registrado",
  estornadoParcialmente: "Estornado parcialmente",
  estornadoIntegralmente: "Estornado integralmente",
  indisponivel: "Indisponível"
} as const;

export type SituacaoPagamentoDespesa =
  keyof typeof situacoesPagamentoDespesa;

export interface PagamentoDespesaDetalhado
  extends PagamentoDespesa {
  totalEstornadoCentavos: number | null;
  valorLiquidoCentavos: number | null;
  situacao: SituacaoPagamentoDespesa;
}

export function detalharPagamentoDespesa(
  pagamento: PagamentoDespesa,
  totalEstornado: number | null
): PagamentoDespesaDetalhado {
  if (
    totalEstornado === null ||
    !Number.isSafeInteger(totalEstornado) ||
    !Number.isSafeInteger(pagamento.valorCentavos) ||
    pagamento.valorCentavos <= 0 ||
    totalEstornado < 0 ||
    totalEstornado > pagamento.valorCentavos
  ) {
    return {
      ...pagamento,
      totalEstornadoCentavos: null,
      valorLiquidoCentavos: null,
      situacao: "indisponivel"
    };
  }

  const valorLiquido =
    pagamento.valorCentavos - totalEstornado;

  const situacao: SituacaoPagamentoDespesa =
    totalEstornado === 0
      ? "registrado"
      : valorLiquido === 0
        ? "estornadoIntegralmente"
        : "estornadoParcialmente";

  return {
    ...pagamento,
    totalEstornadoCentavos: totalEstornado,
    valorLiquidoCentavos: valorLiquido,
    situacao
  };
}
