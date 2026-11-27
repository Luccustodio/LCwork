import type { ComposicaoFinanceira } from "./composicaoFinanceira";
import type { Timestamp } from "firebase/firestore";

export type TipoLicenca =
  | "demonstracao"
  | "cortesia"
  | "comercial";

export type SituacaoFinanceira =
  | "emDia"
  | "emAtraso"
  | "isenta"
  | "emNegociacao";

export const tiposLicenca: Record<TipoLicenca, string> = {
  demonstracao: "Demonstração",
  cortesia: "Cortesia",
  comercial: "Comercial"
};

export const situacoesFinanceiras: Record<SituacaoFinanceira, string> = {
  emDia: "Em dia",
  emAtraso: "Em atraso",
  isenta: "Isenta",
  emNegociacao: "Em negociação"
};

export interface DadosLicenca {
  empresaCodigo: string;
  tipo: TipoLicenca;
  inicioVigencia: string;
  fimVigencia: string;
  renovacaoAutomatica: boolean;

  composicaoFinanceira?: ComposicaoFinanceira;

  financeiro: {
    mensalidadeCentavos: number;
    implantacaoCentavos: number;
    descontoCentavos: number;
    diaVencimento: number;
    situacao: SituacaoFinanceira;
  };

  limites: {
    funcionarios: number | null;
    unidades: number | null;
  };

  observacoes: string;
}

export interface Licenca extends DadosLicenca {
  criadoEm: Timestamp;
  criadoPor: string;
  atualizadoEm: Timestamp;
  atualizadoPor: string;
}

export function novaLicenca(
  empresaCodigo: string
): DadosLicenca {
  return {
    empresaCodigo,
    tipo: "demonstracao",
    inicioVigencia: "",
    fimVigencia: "",
    renovacaoAutomatica: false,

    financeiro: {
      mensalidadeCentavos: 0,
      implantacaoCentavos: 0,
      descontoCentavos: 0,
      diaVencimento: 10,
      situacao: "isenta"
    },

    limites: {
      funcionarios: null,
      unidades: null
    },

    observacoes: ""
  };
}

export function formatarMoeda(centavos: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  }).format(centavos / 100);
}
