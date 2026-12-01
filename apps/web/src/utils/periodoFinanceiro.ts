import { dataAtualBrasil, dataValida } from "../types/cobranca";

export type TipoPeriodoFinanceiro =
  | "dia"
  | "semana"
  | "mes"
  | "ano"
  | "personalizado";

export interface IntervaloFinanceiro {
  inicio: string;
  fim: string;
}

export interface PeriodoFinanceiro extends IntervaloFinanceiro {
  tipo: TipoPeriodoFinanceiro;
  referencia: string;
}

function converter(data: string): Date {
  if (!dataValida(data)) {
    throw new Error("Data invalida.");
  }

  return new Date(data + "T12:00:00Z");
}

function formatar(data: Date): string {
  return data.toISOString().slice(0, 10);
}

export function calcularPeriodoFinanceiro(
  tipo: TipoPeriodoFinanceiro,
  referencia: string
): IntervaloFinanceiro {
  const data = converter(referencia);
  const ano = data.getUTCFullYear();
  const mes = data.getUTCMonth();

  switch (tipo) {
    case "dia":
      return {
        inicio: referencia,
        fim: referencia
      };

    case "semana": {
      const inicio = new Date(data);
      const deslocamento = (inicio.getUTCDay() + 6) % 7;

      inicio.setUTCDate(
        inicio.getUTCDate() - deslocamento
      );

      const fim = new Date(inicio);
      fim.setUTCDate(fim.getUTCDate() + 6);

      return {
        inicio: formatar(inicio),
        fim: formatar(fim)
      };
    }

    case "mes":
      return {
        inicio: formatar(
          new Date(Date.UTC(ano, mes, 1))
        ),
        fim: formatar(
          new Date(Date.UTC(ano, mes + 1, 0))
        )
      };

    case "ano":
      return {
        inicio: formatar(
          new Date(Date.UTC(ano, 0, 1))
        ),
        fim: formatar(
          new Date(Date.UTC(ano, 11, 31))
        )
      };

    case "personalizado":
      return {
        inicio: referencia,
        fim: referencia
      };
  }
}

export function periodoFinanceiroInicial(): PeriodoFinanceiro {
  const referencia = dataAtualBrasil();

  return {
    tipo: "mes",
    referencia,
    ...calcularPeriodoFinanceiro("mes", referencia)
  };
}

export function validarIntervaloFinanceiro(
  intervalo: IntervaloFinanceiro
): boolean {
  return (
    dataValida(intervalo.inicio) &&
    dataValida(intervalo.fim) &&
    intervalo.inicio <= intervalo.fim
  );
}

export function navegarPeriodoFinanceiro(
  periodo: PeriodoFinanceiro,
  direcao: -1 | 1
): PeriodoFinanceiro {
  if (periodo.tipo === "personalizado") {
    return periodo;
  }

  const data = converter(periodo.referencia);

  switch (periodo.tipo) {
    case "dia":
      data.setUTCDate(data.getUTCDate() + direcao);
      break;

    case "semana":
      data.setUTCDate(data.getUTCDate() + 7 * direcao);
      break;

    case "mes":
      data.setUTCDate(1);
      data.setUTCMonth(data.getUTCMonth() + direcao);
      break;

    case "ano":
      data.setUTCDate(1);
      data.setUTCMonth(0);
      data.setUTCFullYear(
        data.getUTCFullYear() + direcao
      );
      break;
  }

  const referencia = formatar(data);

  return {
    tipo: periodo.tipo,
    referencia,
    ...calcularPeriodoFinanceiro(
      periodo.tipo,
      referencia
    )
  };
}
