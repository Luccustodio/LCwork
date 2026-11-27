import type { calcularMensalidade } from "../services/calculoMensalidade";
import type { Timestamp } from "firebase/firestore";

export type TipoCobranca =
  | "mensalidade"
  | "implantacao"
  | "avulsa";

export type StatusCobranca =
  | "pendente"
  | "parcial"
  | "paga"
  | "atrasada"
  | "isenta"
  | "cancelada";

export type FormaPagamento =
  | "pix"
  | "boleto"
  | "transferencia"
  | "dinheiro"
  | "cartao"
  | "outros";

export const tiposCobranca: Record<TipoCobranca, string> = {
  mensalidade: "Mensalidade",
  implantacao: "Implantação",
  avulsa: "Cobrança avulsa"
};

export const statusCobranca: Record<StatusCobranca, string> = {
  pendente: "Pendente",
  parcial: "Pagamento parcial",
  paga: "Paga",
  atrasada: "Em atraso",
  isenta: "Isenta",
  cancelada: "Cancelada"
};

export const formasPagamento: Record<FormaPagamento, string> = {
  pix: "Pix",
  boleto: "Boleto",
  transferencia: "Transferência",
  dinheiro: "Dinheiro",
  cartao: "Cartão",
  outros: "Outros"
};

export interface DadosCobranca {
  empresaCodigo: string;
  tipo: TipoCobranca;
  competencia: string;
  descricao: string;
  vencimento: string;
  valorOriginalCentavos: number;
  descontoCentavos: number;
  observacoes: string;
}

export interface Cobranca extends DadosCobranca {
  composicaoEmissao?: ReturnType<typeof calcularMensalidade>;
  id: string;
  valorLiquidoCentavos: number;
  valorPagoCentavos: number;
  saldoCentavos: number;
  ultimaMovimentacaoId?: string;
  ultimaMovimentacaoTipo?: "pagamento" | "estorno";
  cancelada: boolean;
  motivoCancelamento: string;
  canceladaEm?: Timestamp;
  canceladaPor?: string;
  criadoEm: Timestamp;
  criadoPor: string;
  atualizadoEm: Timestamp;
  atualizadoPor: string;
}

export interface DadosPagamento {
  valorCentavos: number;
  dataPagamento: string;
  formaPagamento: FormaPagamento;
  referencia: string;
  observacoes: string;
}

export interface Pagamento extends DadosPagamento {
  id: string;
  cobrancaId: string;
  empresaCodigo: string;
  criadoEm: Timestamp;
  criadoPor: string;
}

export function dataAtualBrasil(): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

export function dataValida(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    return false;
  }

  const valor = new Date(data + "T00:00:00Z");

  return !Number.isNaN(valor.getTime())
    && valor.toISOString().slice(0, 10) === data;
}

export function calcularVencimento(
  competencia: string,
  dia: number
): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(competencia)) {
    throw new Error("Competência inválida.");
  }

  if (!Number.isInteger(dia) || dia < 1 || dia > 31) {
    throw new Error("Dia de vencimento inválido.");
  }

  const [ano, mes] = competencia.split("-").map(Number);

  const ultimoDia = new Date(
    Date.UTC(ano, mes, 0)
  ).getUTCDate();

  return competencia + "-" +
    String(Math.min(dia, ultimoDia)).padStart(2, "0");
}

export function obterStatusCobranca(
  cobranca: Cobranca,
  hoje = dataAtualBrasil()
): StatusCobranca {
  if (cobranca.cancelada) return "cancelada";

  if (cobranca.valorLiquidoCentavos === 0) {
    return "isenta";
  }

  if (cobranca.saldoCentavos === 0) {
    return "paga";
  }

  if (cobranca.vencimento < hoje) {
    return "atrasada";
  }

  if (cobranca.valorPagoCentavos > 0) {
    return "parcial";
  }

  return "pendente";
}

export interface DadosEstorno {
  valorCentavos: number;
  justificativa: string;
}

export interface Estorno extends DadosEstorno {
  id: string;
  empresaCodigo: string;
  cobrancaId: string;
  pagamentoId: string;
  criadoEm: Timestamp;
  criadoPor: string;
}

export interface ControleEstorno {
  pagamentoId: string;
  totalEstornadoCentavos: number;
  ultimoEstornoId: string;
  atualizadoEm: Timestamp;
  atualizadoPor: string;
}


