import type { Timestamp } from "firebase/firestore";
import type { DadosPagamento } from "./cobranca";
import { dataAtualBrasil } from "./cobranca";

export type VinculoReceita =
  | "empresa"
  | "clienteAvulso"
  | "semVinculo";

export const vinculosReceita: Record<VinculoReceita, string> = {
  empresa: "Empresa cadastrada",
  clienteAvulso: "Cliente avulso",
  semVinculo: "Sem vinculo"
};

export const categoriasReceita = {
  mensalidade: "Mensalidade de sistema",
  implantacao: "Implantacao de sistema",
  software: "Desenvolvimento de software",
  website: "Desenvolvimento de site",
  suporte: "Suporte tecnico",
  consultoria: "Consultoria",
  licenciamento: "Licenciamento",
  servicos: "Prestacao de servicos",
  outros: "Outras receitas"
} as const;

export type CategoriaReceita = keyof typeof categoriasReceita;

export type StatusReceita =
  | "pendente"
  | "parcial"
  | "recebida"
  | "atrasada"
  | "isenta"
  | "cancelada";

export const statusReceita: Record<StatusReceita, string> = {
  pendente: "Pendente",
  parcial: "Recebimento parcial",
  recebida: "Recebida",
  atrasada: "Em atraso",
  isenta: "Isenta",
  cancelada: "Cancelada"
};

export interface DadosReceita {
  vinculo: VinculoReceita;
  empresaCodigo: string | null;
  clienteAvulsoId: string | null;
  descricao: string;
  categoria: CategoriaReceita;
  produtoCodigo: string | null;
  competencia: string;
  vencimento: string;
  valorOriginalCentavos: number;
  descontoCentavos: number;
  notaFiscal: string;
  observacoes: string;
}

export interface Receita extends DadosReceita {
  id: string;
  nomeCliente: string;
  valorLiquidoCentavos: number;
  valorPagoCentavos: number;
  saldoCentavos: number;
  cancelada: boolean;
  motivoCancelamento: string;
  canceladaEm?: Timestamp;
  canceladaPor?: string;
  ultimaMovimentacaoId?: string;
  ultimaMovimentacaoTipo?: "pagamento" | "estorno";
  criadoEm: Timestamp;
  criadoPor: string;
  atualizadoEm: Timestamp;
  atualizadoPor: string;
}

export interface RecebimentoReceita extends DadosPagamento {
  id: string;
  receitaId: string;
  criadoEm: Timestamp;
  criadoPor: string;
}

export interface EstornoReceita {
  id: string;
  receitaId: string;
  pagamentoId: string;
  valorCentavos: number;
  justificativa: string;
  criadoEm: Timestamp;
  criadoPor: string;
}

export interface ControleEstornoReceita {
  pagamentoId: string;
  totalEstornadoCentavos: number;
  ultimoEstornoId: string;
  atualizadoEm: Timestamp;
  atualizadoPor: string;
}

export function novaReceita(): DadosReceita {
  const hoje = dataAtualBrasil();

  return {
    vinculo: "semVinculo",
    empresaCodigo: null,
    clienteAvulsoId: null,
    descricao: "",
    categoria: "servicos",
    produtoCodigo: null,
    competencia: hoje.slice(0, 7),
    vencimento: hoje,
    valorOriginalCentavos: 0,
    descontoCentavos: 0,
    notaFiscal: "",
    observacoes: ""
  };
}

export function obterStatusReceita(
  receita: Receita,
  hoje = dataAtualBrasil()
): StatusReceita {
  if (receita.cancelada) return "cancelada";
  if (receita.valorLiquidoCentavos === 0) return "isenta";
  if (receita.saldoCentavos === 0) return "recebida";
  if (receita.vencimento < hoje) return "atrasada";
  if (receita.valorPagoCentavos > 0) return "parcial";

  return "pendente";
}
