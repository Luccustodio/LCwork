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
  Cobranca,
  Pagamento,
  DadosEstorno,
  Estorno,
  ControleEstorno
} from "../types/cobranca";

export async function registrarEstorno(
  empresaCodigo: string,
  cobrancaId: string,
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

  const cobrancaRef = doc(
    centralDb,
    "licencas",
    empresaCodigo,
    "cobrancas",
    cobrancaId
  );

  const pagamentoRef = doc(
    collection(cobrancaRef, "pagamentos"),
    pagamentoId
  );

  const controleRef = doc(
    collection(cobrancaRef, "controleEstornos"),
    pagamentoId
  );

  const estornoRef = doc(
    collection(cobrancaRef, "estornos")
  );

  await runTransaction(centralDb, async transacao => {
    const resultadoCobranca = await transacao.get(cobrancaRef);
    const resultadoPagamento = await transacao.get(pagamentoRef);
    const resultadoControle = await transacao.get(controleRef);

    if (!resultadoCobranca.exists()) {
      throw new Error("Cobrança não encontrada.");
    }

    if (!resultadoPagamento.exists()) {
      throw new Error("Pagamento não encontrado.");
    }

    const cobranca = resultadoCobranca.data() as Cobranca;
    const pagamento = resultadoPagamento.data() as Pagamento;

    if (cobranca.cancelada) {
      throw new Error("A cobrança está cancelada.");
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

    if (dados.valorCentavos > cobranca.valorPagoCentavos) {
      throw new Error(
        "O estorno supera o valor recebido da cobrança."
      );
    }

    const novoValorPago =
      cobranca.valorPagoCentavos - dados.valorCentavos;

    const novoSaldo =
      cobranca.valorLiquidoCentavos - novoValorPago;

    transacao.set(estornoRef, {
      id: estornoRef.id,
      empresaCodigo,
      cobrancaId,
      pagamentoId,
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

    transacao.update(cobrancaRef, {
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

export async function listarEstornos(
  empresaCodigo: string,
  cobrancaId: string,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const referencia = collection(
    centralDb,
    "licencas",
    empresaCodigo,
    "cobrancas",
    cobrancaId,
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
    } as Estorno)),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === 25
  };
}

export async function consultarControleEstorno(
  empresaCodigo: string,
  cobrancaId: string,
  pagamentoId: string
): Promise<number> {


  const referencia = doc(
    centralDb,
    "licencas",
    empresaCodigo,
    "cobrancas",
    cobrancaId,
    "controleEstornos",
    pagamentoId
  );

  const resultado = await getDocFromServer(referencia);

  return resultado.exists()
    ? (resultado.data() as ControleEstorno).totalEstornadoCentavos
    : 0;
}

