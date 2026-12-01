import { ChevronLeft, ChevronRight, Search } from "lucide-react";

import {
  calcularPeriodoFinanceiro,
  navegarPeriodoFinanceiro,
  validarIntervaloFinanceiro
} from "../../utils/periodoFinanceiro";

import type {
  PeriodoFinanceiro,
  TipoPeriodoFinanceiro
} from "../../utils/periodoFinanceiro";

import "./FiltroPeriodo.css";

interface Props {
  periodo: PeriodoFinanceiro;
  aoAlterar: (periodo: PeriodoFinanceiro) => void;
  aoConsultar: () => void;
  ocupado?: boolean;
}

const tipos: {
  valor: TipoPeriodoFinanceiro;
  nome: string;
}[] = [
  { valor: "dia", nome: "Dia" },
  { valor: "semana", nome: "Semana" },
  { valor: "mes", nome: "Mes" },
  { valor: "ano", nome: "Ano" },
  { valor: "personalizado", nome: "Personalizado" }
];

export default function FiltroPeriodo({
  periodo,
  aoAlterar,
  aoConsultar,
  ocupado = false
}: Props) {
  function alterarTipo(tipo: TipoPeriodoFinanceiro) {
    aoAlterar({
      ...periodo,
      tipo,
      ...(tipo === "personalizado"
        ? {}
        : calcularPeriodoFinanceiro(
            tipo,
            periodo.referencia
          ))
    });
  }

  function alterarReferencia(referencia: string) {
    if (!referencia) return;

    aoAlterar({
      ...periodo,
      referencia,
      ...calcularPeriodoFinanceiro(
        periodo.tipo,
        referencia
      )
    });
  }

  const valido = validarIntervaloFinanceiro(periodo);

  return (
    <section
      className="lc-filtro-periodo"
      aria-label="Periodo financeiro"
    >
      <div className="lc-filtro-periodo-tipos">
        {tipos.map(tipo => (
          <button
            key={tipo.valor}
            type="button"
            disabled={ocupado}
            aria-pressed={periodo.tipo === tipo.valor}
            className={
              periodo.tipo === tipo.valor
                ? "selecionado"
                : ""
            }
            onClick={() => alterarTipo(tipo.valor)}
          >
            {tipo.nome === "Mes" ? "Mês" : tipo.nome}
          </button>
        ))}
      </div>

      <div className="lc-filtro-periodo-campos">
        {periodo.tipo === "personalizado" ? (
          <>
            <label>
              Data inicial
              <input
                type="date"
                value={periodo.inicio}
                disabled={ocupado}
                onChange={evento => aoAlterar({
                  ...periodo,
                  inicio: evento.target.value
                })}
              />
            </label>

            <label>
              Data final
              <input
                type="date"
                value={periodo.fim}
                disabled={ocupado}
                onChange={evento => aoAlterar({
                  ...periodo,
                  fim: evento.target.value
                })}
              />
            </label>
          </>
        ) : (
          <>
            <button
              type="button"
              aria-label="Periodo anterior"
              disabled={ocupado}
              onClick={() => aoAlterar(
                navegarPeriodoFinanceiro(periodo, -1)
              )}
            >
              <ChevronLeft size={18} />
            </button>

            <label>
              {periodo.tipo === "mes"
                ? "Mês de referência"
                : periodo.tipo === "ano"
                  ? "Ano de referência"
                  : "Data de referência"}

              {periodo.tipo === "mes" ? (
                <input
                  type="month"
                  value={periodo.referencia.slice(0, 7)}
                  disabled={ocupado}
                  onChange={evento => {
                    if (evento.target.value) {
                      alterarReferencia(
                        evento.target.value + "-01"
                      );
                    }
                  }}
                />
              ) : periodo.tipo === "ano" ? (
                <select
                  disabled={ocupado}
                  value={periodo.referencia.slice(0, 4)}
                  onChange={evento => alterarReferencia(
                    evento.target.value + "-01-01"
                  )}
                >
                  {Array.from(
                    { length: 101 },
                    (_, indice) => 1950 + indice
                  ).map(ano => (
                    <option key={ano} value={ano}>
                      {ano}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="date"
                  value={periodo.referencia}
                  disabled={ocupado}
                  onChange={evento =>
                    alterarReferencia(evento.target.value)
                  }
                />
              )}
            </label>

            <button
              type="button"
              aria-label="Proximo periodo"
              disabled={ocupado}
              onClick={() => aoAlterar(
                navegarPeriodoFinanceiro(periodo, 1)
              )}
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}

        <button
          type="button"
          className="lc-filtro-periodo-consultar"
          disabled={ocupado || !valido}
          onClick={aoConsultar}
        >
          <Search size={16} />
          {ocupado ? "Consultando..." : "Consultar"}
        </button>
      </div>

      <small>
        {valido
          ? "Vencimentos de " +
            periodo.inicio.split("-").reverse().join("/") +
            " até " +
            periodo.fim.split("-").reverse().join("/")
          : "Selecione um intervalo válido."}
      </small>
    </section>
  );
}
