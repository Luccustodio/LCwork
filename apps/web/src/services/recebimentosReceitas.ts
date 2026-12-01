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

import {
  dataAtualBrasil,
  dataValida,
  formasPagamento
} from "../types/cobranca";

import type {
  DadosPagamento,
  DadosEstorno
} from "../types/cobranca";

import type {
  Receita,
  RecebimentoReceita,
  EstornoReceita,
  ControleEstornoReceita
} from "../types/receita";

function usuarioAtual() {
  const usuario = centralAuth.currentUser;

  if (!usuario) {
    throw new Error("Sessão inválida.");
  }

  return usuario;
}

function validarValor(valor: number) {
  if (
    !Number.isSafeInteger(valor) ||
    valor <= 0 ||
    valor > 99999999999
  ) {
    throw new Error("Informe um valor válido.");
  }
}

export async function registrarRecebimentoReceita(
  receitaId: string,
  dados: DadosPagamento
) {
  const usuario = usuarioAtual();

  validarValor(dados.valorCentavos);

  if (
    !dataValida(dados.dataPagamento) ||
    dados.dataPagamento > dataAtualBrasil()
  ) {
    throw new Error("Data de recebimento inválida.");
  }

  if (!Object.prototype.hasOwnProperty.call(
    formasPagamento, dados.formaPagamento
  )) {
    throw new Error("Forma de pagamento inválida.");
  }

  if (
    dados.referencia.length > 200 ||
    dados.observacoes.length > 2000
  ) {
    throw new Error("Limite de caracteres ultrapassado.");
  }

  const receitaRef = doc(centralDb, "receitas", receitaId);
  const pagamentoRef = doc(collection(receitaRef, "pagamentos"));

  await runTransaction(centralDb, async transacao => {
    const resultado = await transacao.get(receitaRef);

    if (!resultado.exists()) {
      throw new Error("Receita não encontrada.");
    }

    const receita = resultado.data() as Receita;

    if (receita.cancelada || receita.saldoCentavos <= 0) {
      throw new Error("Receita indisponível para recebimento.");
    }

    if (dados.valorCentavos > receita.saldoCentavos) {
      throw new Error("Recebimento superior ao saldo.");
    }

    const novoPago =
      receita.valorPagoCentavos + dados.valorCentavos;

    transacao.set(pagamentoRef, {
      id: pagamentoRef.id,
      receitaId,
      valorCentavos: dados.valorCentavos,
      dataPagamento: dados.dataPagamento,
      formaPagamento: dados.formaPagamento,
      referencia: dados.referencia.trim(),
      observacoes: dados.observacoes.trim(),
      criadoEm: serverTimestamp(),
      criadoPor: usuario.uid
    });

    transacao.update(receitaRef, {
      valorPagoCentavos: novoPago,
      saldoCentavos: receita.valorLiquidoCentavos - novoPago,
      ultimaMovimentacaoId: pagamentoRef.id,
      ultimaMovimentacaoTipo: "pagamento",
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });
  });
}

export async function registrarEstornoReceita(
  receitaId: string,
  pagamentoId: string,
  dados: DadosEstorno
) {
  const usuario = usuarioAtual();

  validarValor(dados.valorCentavos);

  const justificativa = dados.justificativa.trim();

  if (!justificativa || justificativa.length > 2000) {
    throw new Error("Informe uma justificativa válida.");
  }

  const receitaRef = doc(centralDb, "receitas", receitaId);
  const pagamentoRef = doc(receitaRef, "pagamentos", pagamentoId);
  const controleRef = doc(receitaRef, "controleEstornos", pagamentoId);
  const estornoRef = doc(collection(receitaRef, "estornos"));

  await runTransaction(centralDb, async transacao => {
    const registroReceita = await transacao.get(receitaRef);
    const registroPagamento = await transacao.get(pagamentoRef);
    const registroControle = await transacao.get(controleRef);

    if (!registroReceita.exists() || !registroPagamento.exists()) {
      throw new Error("Receita ou recebimento não encontrado.");
    }

    const receita = registroReceita.data() as Receita;
    const pagamento = registroPagamento.data() as RecebimentoReceita;

    if (receita.cancelada) {
      throw new Error("Receita cancelada.");
    }

    const totalEstornado = registroControle.exists()
      ? (registroControle.data() as ControleEstornoReceita)
          .totalEstornadoCentavos
      : 0;

    if (
      !Number.isSafeInteger(totalEstornado) ||
      totalEstornado < 0 ||
      totalEstornado > pagamento.valorCentavos
    ) {
      throw new Error("Controle de estornos inconsistente.");
    }

    const disponivel = pagamento.valorCentavos - totalEstornado;

    if (
      dados.valorCentavos > disponivel ||
      dados.valorCentavos > receita.valorPagoCentavos
    ) {
      throw new Error("Estorno superior ao valor disponível.");
    }

    const novoPago =
      receita.valorPagoCentavos - dados.valorCentavos;

    transacao.set(estornoRef, {
      id: estornoRef.id,
      receitaId,
      pagamentoId,
      valorCentavos: dados.valorCentavos,
      justificativa,
      criadoEm: serverTimestamp(),
      criadoPor: usuario.uid
    });

    transacao.set(controleRef, {
      pagamentoId,
      totalEstornadoCentavos: totalEstornado + dados.valorCentavos,
      ultimoEstornoId: estornoRef.id,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });

    transacao.update(receitaRef, {
      valorPagoCentavos: novoPago,
      saldoCentavos: receita.valorLiquidoCentavos - novoPago,
      ultimaMovimentacaoId: estornoRef.id,
      ultimaMovimentacaoTipo: "estorno",
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });
  });
}

async function listarMovimentacoes<T>(
  receitaId: string,
  subcolecao: "pagamentos" | "estornos",
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  usuarioAtual();

  const referencia = collection(
    centralDb, "receitas", receitaId, subcolecao
  );

  const consulta = cursor
    ? query(referencia, orderBy("criadoEm", "desc"),
        startAfter(cursor), limit(25))
    : query(referencia, orderBy("criadoEm", "desc"), limit(25));

  const resultado = await getDocsFromServer(consulta);

  return {
    registros: resultado.docs.map(item => ({
      ...item.data(),
      id: item.id
    } as T)),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === 25
  };
}

export function listarRecebimentosReceita(
  receitaId: string,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  return listarMovimentacoes<RecebimentoReceita>(
    receitaId, "pagamentos", cursor
  );
}

export function listarEstornosReceita(
  receitaId: string,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  return listarMovimentacoes<EstornoReceita>(
    receitaId, "estornos", cursor
  );
}

export async function consultarControleEstornoReceita(
  receitaId: string,
  pagamentoId: string
) {
  usuarioAtual();

  const resultado = await getDocFromServer(
    doc(centralDb, "receitas", receitaId,
      "controleEstornos", pagamentoId)
  );

  return resultado.exists()
    ? (resultado.data() as ControleEstornoReceita)
        .totalEstornadoCentavos
    : 0;
}
