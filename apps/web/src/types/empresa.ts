import type { Timestamp } from "firebase/firestore";

export type StatusEmpresa =
  | "configuracao"
  | "demonstracao"
  | "ativa"
  | "suspensa"
  | "inativa";

export const statusEmpresa: Record<StatusEmpresa, string> = {
  configuracao: "Em configuração",
  demonstracao: "Em demonstração",
  ativa: "Ativa",
  suspensa: "Suspensa",
  inativa: "Inativa"
};

export const modulosDisponiveis = [
  { id: "ponto", nome: "Ponto eletrônico" },
  { id: "escalas", nome: "Escalas e jornadas" },
  { id: "bancoHoras", nome: "Banco de horas" },
  { id: "ferias", nome: "Férias e afastamentos" },
  { id: "comercial", nome: "Metas e desempenho" },
  { id: "relatorios", nome: "Relatórios" },
  { id: "comunicados", nome: "Comunicados" }
];

export interface DadosEmpresa {
  codigo: string;
  nomeFantasia: string;
  razaoSocial: string;
  cnpj: string;
  endereco: string;

  responsavel: string;
  email: string;
  telefone: string;

  status: StatusEmpresa;

  identidade: {
    logoUrl: string;
    corPrincipal: string;
    corSecundaria: string;
  };

  modulos: string[];

  firebase: {
    projectId: string;
    ambiente: "dev" | "hml" | "prod";
  };
}

export interface Empresa extends DadosEmpresa {
  criadoEm: Timestamp;
  criadoPor: string;
  atualizadoEm: Timestamp;
  atualizadoPor: string;
}

export function novaEmpresa(): DadosEmpresa {
  return {
    codigo: "",
    nomeFantasia: "",
    razaoSocial: "",
    cnpj: "",
    endereco: "",
    responsavel: "",
    email: "",
    telefone: "",
    status: "configuracao",

    identidade: {
      logoUrl: "",
      corPrincipal: "#102438",
      corSecundaria: "#2563eb"
    },

    modulos: [],

    firebase: {
      projectId: "",
      ambiente: "dev"
    }
  };
}
