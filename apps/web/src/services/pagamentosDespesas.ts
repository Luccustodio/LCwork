import {
  getAggregateFromServer,
  sum,
  getDocFromServer as consultarDespesaNoServidor
} from "firebase/firestore";

import { detalharPagamentoDespesa } from "../types/despesa";
import { consultarControleEstornoDespesa } from "./estornosDespesas";

import {
  collection,
  doc,
  getDocsFromServer,
  query,
  orderBy,
  limit,
  startAfter,
  runTransaction,
  serverTimestamp
} from "firebase/firestore";

import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import { centralAuth, centralDb } from "../config/firebase";

import {
  dataAtualBrasil,
  dataValida,
  formasPagamento
} from "../types/cobranca";

import type { DadosPagamento } from "../types/cobranca";

import type {
  Despesa,
  PagamentoDespesa
} from "../types/despesa";

const TAMANHO_PAGINA = 25;
const VALOR_MAXIMO = 99999999999;

function validarPagamento(dados: DadosPagamento) {
  if (
    !Number.isSafeInteger(dados.valorCentavos) ||
    dados.valorCentavos <= 0 ||
    dados.valorCentavos > VALOR_MAXIMO
  ) {
    throw new Error("Informe um valor de pagamento válido.");
  }

  if (
    !dataValida(dados.dataPagamento) ||
    dados.dataPagamento > dataAtualBrasil()
  ) {
    throw new Error("Informe uma data de pagamento válida.");
  }

  if (
    !Object.prototype.hasOwnProperty.call(
      formasPagamento,
      dados.formaPagamento
    )
  ) {
    throw new Error("Forma de pagamento inválida.");
  }

  if (dados.referencia.length > 200) {
    throw new Error(
      "A referência deve possuir até 200 caracteres."
    );
  }

  if (dados.observacoes.length > 2000) {
    throw new Error(
      "As observações devem possuir até 2000 caracteres."
    );
  }
}

export async function registrarPagamentoDespesa(
  despesaId: string,
  dados: DadosPagamento
) {
  const usuario = centralAuth.currentUser;

  if (!usuario) {
    throw new Error("Sessão inválida.");
  }

  validarPagamento(dados);

  const despesaRef = doc(
    centralDb,
    "despesas",
    despesaId
  );

  const pagamentoRef = doc(
    collection(despesaRef, "pagamentos")
  );

  await runTransaction(centralDb, async transacao => {
    const registro = await transacao.get(despesaRef);

    if (!registro.exists()) {
      throw new Error("Despesa não encontrada.");
    }

    const despesa = registro.data() as Despesa;

    if (despesa.cancelada) {
      throw new Error(
        "Não é possível pagar uma despesa cancelada."
      );
    }

    if (despesa.saldoCentavos <= 0) {
      throw new Error("Esta despesa já está quitada.");
    }

    if (dados.valorCentavos > despesa.saldoCentavos) {
      throw new Error(
        "O pagamento não pode ultrapassar o saldo da despesa."
      );
    }

    const novoValorPago =
      despesa.valorPagoCentavos + dados.valorCentavos;

    const novoSaldo =
      despesa.valorCentavos - novoValorPago;

    transacao.set(pagamentoRef, {
      id: pagamentoRef.id,
      despesaId,
      empresaCodigo: despesa.empresaCodigo,
      responsavelPagamento: despesa.responsavelPagamento,
      valorCentavos: dados.valorCentavos,
      dataPagamento: dados.dataPagamento,
      formaPagamento: dados.formaPagamento,
      referencia: dados.referencia.trim(),
      observacoes: dados.observacoes.trim(),
      criadoEm: serverTimestamp(),
      criadoPor: usuario.uid
    });

    transacao.update(despesaRef, {
      valorPagoCentavos: novoValorPago,
      saldoCentavos: novoSaldo,
      ultimaMovimentacaoId: pagamentoRef.id,
      ultimaMovimentacaoTipo: "pagamento",
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });
  });

  return pagamentoRef.id;
}

export async function listarPagamentosDespesa(
  despesaId: string,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const pagamentosRef = collection(
    centralDb,
    "despesas",
    despesaId,
    "pagamentos"
  );

  const consulta = cursor
    ? query(
        pagamentosRef,
        orderBy("criadoEm", "desc"),
        startAfter(cursor),
        limit(TAMANHO_PAGINA)
      )
    : query(
        pagamentosRef,
        orderBy("criadoEm", "desc"),
        limit(TAMANHO_PAGINA)
      );

  const resultado = await getDocsFromServer(consulta);

  return {
    pagamentos: resultado.docs.map(
      documento => ({
        ...documento.data(),
        id: documento.id
      }) as PagamentoDespesa
    ),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === TAMANHO_PAGINA
  };
}


export async function listarPagamentosDetalhadosDespesa(
  despesaId: string,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const resultado = await listarPagamentosDespesa(
    despesaId,
    cursor
  );

  const pagamentos = await Promise.all(
    resultado.pagamentos.map(async pagamento => {
      try {
        const totalEstornado =
          await consultarControleEstornoDespesa(
            despesaId,
            pagamento.id
          );

        return detalharPagamentoDespesa(
          pagamento,
          totalEstornado
        );
      } catch {
        return detalharPagamentoDespesa(
          pagamento,
          null
        );
      }
    })
  );

  return {
    ...resultado,
    pagamentos
  };
}


export interface ResumoFinanceiroDespesa {
  valorDespesaCentavos: number;
  totalPagamentosCentavos: number;
  totalEstornosCentavos: number;
  totalLiquidoCentavos: number;
  saldoCentavos: number;
  cancelada: boolean;
}

export async function consultarResumoFinanceiroDespesa(
  despesaId: string
): Promise<ResumoFinanceiroDespesa> {
  const despesaRef = doc(
    centralDb,
    "despesas",
    despesaId
  );

  const anterior = await consultarDespesaNoServidor(despesaRef);

  if (!anterior.exists()) {
    throw new Error("Despesa não encontrada.");
  }

  const pagamentosRef = collection(
    despesaRef,
    "pagamentos"
  );

  const estornosRef = collection(
    despesaRef,
    "estornos"
  );

  const [pagamentos, estornos] = await Promise.all([
    getAggregateFromServer(pagamentosRef, {
      total: sum("valorCentavos")
    }),
    getAggregateFromServer(estornosRef, {
      total: sum("valorCentavos")
    })
  ]);

  const posterior = await consultarDespesaNoServidor(despesaRef);

  if (!posterior.exists()) {
    throw new Error("Despesa não encontrada.");
  }

  const antes = anterior.data();
  const dados = posterior.data();

  if (
    antes.ultimaMovimentacaoId !== dados.ultimaMovimentacaoId ||
    antes.valorCentavos !== dados.valorCentavos ||
    antes.valorPagoCentavos !== dados.valorPagoCentavos ||
    antes.saldoCentavos !== dados.saldoCentavos ||
    antes.cancelada !== dados.cancelada
  ) {
    throw new Error(
      "A despesa foi alterada durante a consulta. Tente novamente."
    );
  }

  const totalPagamentos = pagamentos.data().total;
  const totalEstornos = estornos.data().total;
  const totalLiquido = totalPagamentos - totalEstornos;

  const valores = [
    totalPagamentos,
    totalEstornos,
    totalLiquido,
    dados.valorCentavos,
    dados.valorPagoCentavos,
    dados.saldoCentavos
  ];

  if (
    valores.some(valor =>
      !Number.isSafeInteger(valor) || valor < 0
    ) ||
    totalLiquido !== dados.valorPagoCentavos ||
    dados.valorCentavos - totalLiquido !== dados.saldoCentavos
  ) {
    throw new Error(
      "Não foi possível confirmar a consistência do resumo financeiro."
    );
  }

  return {
    valorDespesaCentavos: dados.valorCentavos,
    totalPagamentosCentavos: totalPagamentos,
    totalEstornosCentavos: totalEstornos,
    totalLiquidoCentavos: totalLiquido,
    saldoCentavos: dados.saldoCentavos,
    cancelada: dados.cancelada
  };
}
