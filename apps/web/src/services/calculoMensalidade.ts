import type { Licenca } from "../types/licenca";
import {
  composicaoLegada,
  calcularComposicao
} from "../types/composicaoFinanceira";

export function calcularMensalidade(
  licenca: Licenca,
  vencimento: string
) {
  const composicao = licenca.composicaoFinanceira ??
    composicaoLegada(
      licenca.financeiro.mensalidadeCentavos,
      licenca.financeiro.descontoCentavos
    );

  const resumo = calcularComposicao(composicao, vencimento);

  return {
    versao: 1 as const,
    dataReferencia: vencimento,
    componentes: composicao.componentes,
    descontosAplicados: resumo.descontosAplicados,
    valorOriginalCentavos: resumo.valorCobradoCentavos,
    descontoCentavos: resumo.descontoCentavos,
    valorLiquidoCentavos: resumo.mensalidadeLiquidaCentavos,
    valorDiretoCentavos: resumo.valorDiretoCentavos,
    custoEstimadoCentavos: resumo.custoEstimadoCentavos,
    resultadoEstimadoCentavos: resumo.resultadoEstimadoCentavos,
    valido: resumo.valido
  };
}
