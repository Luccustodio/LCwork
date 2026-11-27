import type { Timestamp } from "firebase/firestore";

export const diasSemana = [
  { id: "segunda", nome: "Segunda-feira" },
  { id: "terca", nome: "Terça-feira" },
  { id: "quarta", nome: "Quarta-feira" },
  { id: "quinta", nome: "Quinta-feira" },
  { id: "sexta", nome: "Sexta-feira" },
  { id: "sabado", nome: "Sábado" },
  { id: "domingo", nome: "Domingo" }
] as const;

export type DiaSemana = typeof diasSemana[number]["id"];

export interface HorarioUnidade {
  aberto: boolean;
  abertura: string;
  fechamento: string;
}

export interface DadosUnidade {
  empresaCodigo: string;
  codigo: string;
  nome: string;
  cnpj: string;
  shopping: string;
  numeroLoja: string;
  telefone: string;
  ativo: boolean;

  endereco: {
    cep: string;
    logradouro: string;
    numero: string;
    complemento: string;
    bairro: string;
    cidade: string;
    estado: string;
  };

  localizacao: {
    latitude: number;
    longitude: number;
  };

  ponto: {
    raioMetros: number;
    fusoHorario: string;
  };

  funcionamento: Record<DiaSemana, HorarioUnidade>;
}

export interface Unidade extends DadosUnidade {
  criadoEm: Timestamp;
  criadoPor: string;
  atualizadoEm: Timestamp;
  atualizadoPor: string;
}

export function novaUnidade(
  empresaCodigo: string
): DadosUnidade {
  return {
    empresaCodigo,
    codigo: "",
    nome: "",
    cnpj: "",
    shopping: "",
    numeroLoja: "",
    telefone: "",
    ativo: true,

    endereco: {
      cep: "",
      logradouro: "",
      numero: "",
      complemento: "",
      bairro: "",
      cidade: "",
      estado: ""
    },

    localizacao: {
      latitude: 0,
      longitude: 0
    },

    ponto: {
      raioMetros: 100,
      fusoHorario: "America/Sao_Paulo"
    },

    funcionamento: Object.fromEntries(
      diasSemana.map(({ id }) => [
        id,
        {
          aberto: false,
          abertura: "10:00",
          fechamento: "22:00"
        }
      ])
    ) as Record<DiaSemana, HorarioUnidade>
  };
}
