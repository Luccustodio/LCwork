import type { Timestamp } from "firebase/firestore";
import type { StatusEmpresa } from "./empresa";

export type AcaoAcesso =
  | "demonstracao"
  | "ativacao"
  | "suspensao"
  | "reativacao"
  | "desativacao";

export interface HistoricoAcesso {
  id: string;
  empresaCodigo: string;
  acao: AcaoAcesso;
  statusAnterior: StatusEmpresa;
  statusNovo: StatusEmpresa;
  justificativa: string;
  realizadoPor: string;
  realizadoEm: Timestamp;
}

export const nomesAcaoAcesso: Record<AcaoAcesso, string> = {
  demonstracao: "Liberar demonstração",
  ativacao: "Ativar empresa",
  suspensao: "Suspender acesso",
  reativacao: "Reativar empresa",
  desativacao: "Desativar empresa"
};

export const destinoAcaoAcesso: Record<AcaoAcesso, StatusEmpresa> = {
  demonstracao: "demonstracao",
  ativacao: "ativa",
  suspensao: "suspensa",
  reativacao: "ativa",
  desativacao: "inativa"
};

export const acoesPermitidas: Record<StatusEmpresa, AcaoAcesso[]> = {
  configuracao: ["demonstracao", "ativacao", "desativacao"],
  demonstracao: ["ativacao", "desativacao"],
  ativa: ["suspensao", "desativacao"],
  suspensa: ["reativacao", "desativacao"],
  inativa: ["demonstracao", "ativacao"]
};
