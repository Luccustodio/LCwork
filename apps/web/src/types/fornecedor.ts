import type { Timestamp } from "firebase/firestore";

export const categoriasFornecedor = {
  bancoDados: "Banco de dados",
  hospedagem: "Hospedagem",
  dominio: "Domínio",
  armazenamento: "Armazenamento",
  api: "APIs e integrações",
  software: "Ferramentas e softwares",
  contabilidade: "Contabilidade",
  terceirizados: "Serviços terceirizados",
  outros: "Outros"
} as const;

export type CategoriaFornecedor = keyof typeof categoriasFornecedor;

export interface DadosFornecedor {
  nome: string;
  razaoSocial: string;
  documento: string;
  categoria: CategoriaFornecedor;
  responsavel: string;
  telefone: string;
  email: string;
  site: string;
  observacoes: string;
  ativo: boolean;
}

export interface Fornecedor extends DadosFornecedor {
  id: string;
  criadoEm: Timestamp;
  criadoPor: string;
  atualizadoEm: Timestamp;
  atualizadoPor: string;
}

export function novoFornecedor(): DadosFornecedor {
  return {
    nome: "",
    razaoSocial: "",
    documento: "",
    categoria: "outros",
    responsavel: "",
    telefone: "",
    email: "",
    site: "",
    observacoes: "",
    ativo: true
  };
}
