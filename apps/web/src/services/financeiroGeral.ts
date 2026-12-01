import {
  collection,
  getDocsFromServer,
  query,
  where,
  limit
} from "firebase/firestore";

import { centralDb, centralAuth } from "../config/firebase";
import { dataValida } from "../types/cobranca";

import type { Cobranca } from "../types/cobranca";
import type { Despesa } from "../types/despesa";
import type { Receita } from "../types/receita";

export interface DadosFinanceiroGeral {
  cobrancas: Cobranca[];
  receitas: Receita[];
  despesas: Despesa[];
  empresas: string[];
  consultadoEm: Date;
}

const LIMITE_REGISTROS = 1000;
const LIMITE_EMPRESAS = 100;

export async function consultarFinanceiroGeral(
  inicio: string,
  fim: string
): Promise<DadosFinanceiroGeral> {
  if (!centralAuth.currentUser) {
    throw new Error("Sessão inválida.");
  }

  if (!dataValida(inicio) || !dataValida(fim) || inicio > fim) {
    throw new Error("Informe um período válido.");
  }

  const licencas = await getDocsFromServer(
    query(
      collection(centralDb, "licencas"),
      limit(LIMITE_EMPRESAS + 1)
    )
  );

  if (licencas.size > LIMITE_EMPRESAS) {
    throw new Error("Limite de empresas da consulta excedido.");
  }

  const empresas = licencas.docs.map(item => item.id);

  const despesasResultado = await getDocsFromServer(
    query(
      collection(centralDb, "despesas"),
      where("vencimento", ">=", inicio),
      where("vencimento", "<=", fim),
      limit(LIMITE_REGISTROS + 1)
    )
  );

  if (despesasResultado.size > LIMITE_REGISTROS) {
    throw new Error("Selecione um período menor para as despesas.");
  }

  const despesas = despesasResultado.docs.map(item => ({
    ...item.data(),
    id: item.id
  }) as Despesa);

  const receitasResultado = await getDocsFromServer(
    query(
      collection(centralDb, "receitas"),
      where("vencimento", ">=", inicio),
      where("vencimento", "<=", fim),
      limit(LIMITE_REGISTROS + 1)
    )
  );

  if (receitasResultado.size > LIMITE_REGISTROS) {
    throw new Error("Selecione um período menor para as receitas.");
  }

  const receitas = receitasResultado.docs.map(item => ({
    ...item.data(),
    id: item.id
  }) as Receita);

  const cobrancas: Cobranca[] = [];

  for (const empresaCodigo of empresas) {
    const resultado = await getDocsFromServer(
      query(
        collection(
          centralDb,
          "licencas",
          empresaCodigo,
          "cobrancas"
        ),
        where("vencimento", ">=", inicio),
        where("vencimento", "<=", fim),
        limit(LIMITE_REGISTROS + 1)
      )
    );

    if (cobrancas.length + resultado.size > LIMITE_REGISTROS) {
      throw new Error("Selecione um período menor para as cobranças.");
    }

    cobrancas.push(
      ...resultado.docs.map(item => ({
        ...item.data(),
        id: item.id,
        empresaCodigo
      }) as Cobranca)
    );
  }

  return {
    cobrancas,
    despesas,
    empresas,
    receitas,
    consultadoEm: new Date()
  };
}

export function calcularIndicadoresFinanceiros(
  cobrancas: (Cobranca | Receita)[],
  despesas: Despesa[]
) {
  const receitas = cobrancas.filter(item => !item.cancelada);
  const gastos = despesas.filter(item => !item.cancelada);

  const gastosLC = gastos.filter(
    item => item.responsavelPagamento === "lc"
  );

  const gastosCliente = gastos.filter(
    item => item.responsavelPagamento === "cliente"
  );

  const faturamento = receitas.reduce(
    (total, item) => total + item.valorOriginalCentavos, 0
  );

  const descontos = receitas.reduce(
    (total, item) => total + item.descontoCentavos, 0
  );

  const faturamentoLiquido = receitas.reduce(
    (total, item) => total + item.valorLiquidoCentavos, 0
  );

  const recebido = receitas.reduce(
    (total, item) => total + item.valorPagoCentavos, 0
  );

  const receber = receitas.reduce(
    (total, item) => total + item.saldoCentavos, 0
  );

  const custosDiretos = gastosLC
    .filter(item => item.destinacao === "direta")
    .reduce((total, item) => total + item.valorPagoCentavos, 0);

  const operacionais = gastosLC
    .filter(item => item.destinacao === "operacional")
    .reduce((total, item) => total + item.valorPagoCentavos, 0);

  const pagar = gastosLC.reduce(
    (total, item) => total + item.saldoCentavos, 0
  );

  const pagarCliente = gastosCliente.reduce(
    (total, item) => total + item.saldoCentavos, 0
  );

  const pagoCliente = gastosCliente.reduce(
    (total, item) => total + item.valorPagoCentavos, 0
  );

  const resultado = recebido - custosDiretos - operacionais;

  return {
    faturamento,
    descontos,
    faturamentoLiquido,
    recebido,
    receber,
    custosDiretos,
    operacionais,
    pagar,
    pagarCliente,
    pagoCliente,
    resultado
  };
}
