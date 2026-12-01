import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
  getDocsFromServer,
  getDocFromServer,
  query,
  orderBy,
  limit,
  startAfter
} from "firebase/firestore";

import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import { centralAuth, centralDb } from "../config/firebase";

import type {
  DadosEstorno,
  ControleEstorno
} from "../types/cobranca";

import type {
  Despesa,
  PagamentoDespesa,
  EstornoDespesa
} from "../types/despesa";

export async function registrarEstornoDespesa(
  despesaId: string,
  pagamentoId: string,
  dados: DadosEstorno
) {
  const usuario = centralAuth.currentUser;

  if (!usuario) {
    throw new Error("Sessão inválida.");
  }

  if (
    !Number.isSafeInteger(dados.valorCentavos) ||
    dados.valorCentavos <= 0 ||
    dados.valorCentavos > 99999999999
  ) {
    throw new Error("Informe um valor de estorno válido.");
  }

  const justificativa = dados.justificativa.trim();

  if (!justificativa || justificativa.length > 2000) {
    throw new Error("Informe uma justificativa válida.");
  }

  const despesaRef = doc(
    centralDb,
    "despesas",
    despesaId
  );

  const pagamentoRef = doc(
    collection(despesaRef, "pagamentos"),
    pagamentoId
  );

  const controleRef = doc(
    collection(despesaRef, "controleEstornos"),
    pagamentoId
  );

  const estornoRef = doc(
    collection(despesaRef, "estornos")
  );

  await runTransaction(centralDb, async transacao => {
    const resultadoDespesa = await transacao.get(despesaRef);
    const resultadoPagamento = await transacao.get(pagamentoRef);
    const resultadoControle = await transacao.get(controleRef);

    if (!resultadoDespesa.exists()) {
      throw new Error("Despesa não encontrada.");
    }

    if (!resultadoPagamento.exists()) {
      throw new Error("Pagamento não encontrado.");
    }

    const despesa = resultadoDespesa.data() as Despesa;
    const pagamento =
      resultadoPagamento.data() as PagamentoDespesa;

    if (despesa.cancelada) {
      throw new Error("A despesa está cancelada.");
    }

    const totalEstornado = resultadoControle.exists()
      ? (resultadoControle.data() as ControleEstorno)
          .totalEstornadoCentavos
      : 0;

    const disponivel =
      pagamento.valorCentavos - totalEstornado;

    if (dados.valorCentavos > disponivel) {
      throw new Error(
        "O estorno supera o valor disponível neste pagamento."
      );
    }

    if (dados.valorCentavos > despesa.valorPagoCentavos) {
      throw new Error(
        "O estorno supera o total pago da despesa."
      );
    }

    const novoValorPago =
      despesa.valorPagoCentavos - dados.valorCentavos;

    const novoSaldo =
      despesa.valorCentavos - novoValorPago;

    transacao.set(estornoRef, {
      id: estornoRef.id,
      despesaId,
      pagamentoId,
      empresaCodigo: pagamento.empresaCodigo,
      responsavelPagamento: pagamento.responsavelPagamento,
      valorCentavos: dados.valorCentavos,
      justificativa,
      criadoEm: serverTimestamp(),
      criadoPor: usuario.uid
    });

    transacao.set(controleRef, {
      pagamentoId,
      totalEstornadoCentavos:
        totalEstornado + dados.valorCentavos,
      ultimoEstornoId: estornoRef.id,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });

    transacao.update(despesaRef, {
      valorPagoCentavos: novoValorPago,
      saldoCentavos: novoSaldo,
      ultimaMovimentacaoId: estornoRef.id,
      ultimaMovimentacaoTipo: "estorno",
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });
  });

  return estornoRef.id;
}

export async function listarEstornosDespesa(
  despesaId: string,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const referencia = collection(
    centralDb,
    "despesas",
    despesaId,
    "estornos"
  );

  const consulta = cursor
    ? query(
        referencia,
        orderBy("criadoEm", "desc"),
        startAfter(cursor),
        limit(25)
      )
    : query(
        referencia,
        orderBy("criadoEm", "desc"),
        limit(25)
      );

  const resultado = await getDocsFromServer(consulta);

  return {
    estornos: resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as EstornoDespesa)),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === 25
  };
}

export async function consultarControleEstornoDespesa(
  despesaId: string,
  pagamentoId: string
): Promise<number> {
  const referencia = doc(
    centralDb,
    "despesas",
    despesaId,
    "controleEstornos",
    pagamentoId
  );

  const resultado = await getDocFromServer(referencia);

  return resultado.exists()
    ? (resultado.data() as ControleEstorno)
        .totalEstornadoCentavos
    : 0;
}
