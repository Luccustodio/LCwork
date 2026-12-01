import type { Timestamp } from "firebase/firestore";

export type TipoPessoa = "fisica" | "juridica";

export interface DadosClienteAvulso {
  nome: string;
  tipoPessoa: TipoPessoa;
  documento: string;
  responsavel: string;
  telefone: string;
  email: string;
  observacoes: string;
  ativo: boolean;
}

export interface ClienteAvulso extends DadosClienteAvulso {
  id: string;
  criadoEm: Timestamp;
  criadoPor: string;
  atualizadoEm: Timestamp;
  atualizadoPor: string;
}

export function novoClienteAvulso(): DadosClienteAvulso {
  return {
    nome: "",
    tipoPessoa: "fisica",
    documento: "",
    responsavel: "",
    telefone: "",
    email: "",
    observacoes: "",
    ativo: true
  };
}
