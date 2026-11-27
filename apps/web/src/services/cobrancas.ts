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

import type {
  DadosCobranca,
  Cobranca,
  DadosPagamento,
  Pagamento
} from "../types/cobranca";

function usuarioAtual() {
  const usuario = centralAuth.currentUser;

  if (!usuario) {
    throw new Error("Sessão inválida.");
  }

  return usuario;
}

function cobrancasRef(empresaCodigo: string) {
  return collection(
    centralDb,
    "licencas",
    empresaCodigo,
    "cobrancas"
  );
}

function valorValido(valor: number) {
  return Number.isSafeInteger(valor)
    && valor >= 0
    && valor <= 99999999999;
}

export async function listarCobrancas(
  empresaCodigo: string,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const referencia = cobrancasRef(empresaCodigo);

  const consulta = cursor
    ? query(
        referencia,
        orderBy("vencimento", "desc"),
        startAfter(cursor),
        limit(25)
      )
    : query(
        referencia,
        orderBy("vencimento", "desc"),
        limit(25)
      );

  const resultado = await getDocsFromServer(consulta);

  return {
    cobrancas: resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as Cobranca)),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === 25
  };
}

export async function criarCobranca(
  dados: DadosCobranca
) {
  const usuario = usuarioAtual();

  if (!["mensalidade", "implantacao", "avulsa"].includes(dados.tipo)) {
    throw new Error("Tipo de cobrança inválido.");
  }

  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(dados.competencia)) {
    throw new Error("Competência inválida.");
  }

  if (!dados.descricao.trim()) {
    throw new Error("Informe a descrição.");
  }

  if (!dataValida(dados.vencimento)) {
    throw new Error("Informe um vencimento válido.");
  }

  if (
    !valorValido(dados.valorOriginalCentavos) ||
    !valorValido(dados.descontoCentavos)
  ) {
    throw new Error("Valores financeiros inválidos.");
  }

  if (dados.descontoCentavos > dados.valorOriginalCentavos) {
    throw new Error("O desconto supera o valor original.");
  }

  const referencia = cobrancasRef(dados.empresaCodigo);

  const cobrancaRef = dados.tipo === "mensalidade"
    ? doc(referencia, `mensalidade-${dados.competencia}`)
    : doc(referencia);

  const licencaRef = doc(
    centralDb,
    "licencas",
    dados.empresaCodigo
  );

  const valorLiquido =
    dados.valorOriginalCentavos - dados.descontoCentavos;

  await runTransaction(centralDb, async transacao => {
    const licenca = await transacao.get(licencaRef);
    const existente = await transacao.get(cobrancaRef);

    if (!licenca.exists()) {
      throw new Error("A empresa não possui licença cadastrada.");
    }

    if (existente.exists()) {
      throw new Error("Já existe uma mensalidade para esta competência.");
    }

    transacao.set(cobrancaRef, {
      ...dados,
      descricao: dados.descricao.trim(),
      observacoes: dados.observacoes.trim(),
      id: cobrancaRef.id,
      valorLiquidoCentavos: valorLiquido,
      valorPagoCentavos: 0,
      saldoCentavos: valorLiquido,
      cancelada: false,
      motivoCancelamento: "",
      criadoEm: serverTimestamp(),
      criadoPor: usuario.uid,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });
  });

  return cobrancaRef.id;
}

export async function registrarPagamento(
  empresaCodigo: string,
  cobrancaId: string,
  dados: DadosPagamento
) {
  const usuario = usuarioAtual();

  if (!valorValido(dados.valorCentavos) || dados.valorCentavos === 0) {
    throw new Error("Informe um valor de pagamento válido.");
  }

  if (
    !dataValida(dados.dataPagamento) ||
    dados.dataPagamento > dataAtualBrasil()
  ) {
    throw new Error("Informe uma data de pagamento válida.");
  }

  if (!Object.hasOwn(formasPagamento, dados.formaPagamento)) {
    throw new Error("Forma de pagamento inválida.");
  }

  const cobrancaRef = doc(
    cobrancasRef(empresaCodigo),
    cobrancaId
  );

  const pagamentoRef = doc(
    collection(cobrancaRef, "pagamentos")
  );

  await runTransaction(centralDb, async transacao => {
    const resultado = await transacao.get(cobrancaRef);

    if (!resultado.exists()) {
      throw new Error("Cobrança não encontrada.");
    }

    const cobranca = resultado.data() as Cobranca;

    if (cobranca.cancelada) {
      throw new Error("Esta cobrança foi cancelada.");
    }

    if (dados.valorCentavos > cobranca.saldoCentavos) {
      throw new Error("O pagamento supera o saldo pendente.");
    }

    const novoValorPago =
      cobranca.valorPagoCentavos + dados.valorCentavos;

    const novoSaldo =
      cobranca.valorLiquidoCentavos - novoValorPago;

    transacao.set(pagamentoRef, {
      ...dados,
      referencia: dados.referencia.trim(),
      observacoes: dados.observacoes.trim(),
      id: pagamentoRef.id,
      cobrancaId,
      empresaCodigo,
      criadoEm: serverTimestamp(),
      criadoPor: usuario.uid
    });

    transacao.update(cobrancaRef, {
      valorPagoCentavos: novoValorPago,
      saldoCentavos: novoSaldo,
      ultimaMovimentacaoId: pagamentoRef.id,
      ultimaMovimentacaoTipo: "pagamento",
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });
  });
}

export async function listarPagamentos(
  empresaCodigo: string,
  cobrancaId: string,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const referencia = collection(
    cobrancasRef(empresaCodigo),
    cobrancaId,
    "pagamentos"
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
    pagamentos: resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as Pagamento)),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === 25
  };
}

export async function cancelarCobranca(
  empresaCodigo: string,
  cobrancaId: string,
  motivo: string
) {
  const usuario = usuarioAtual();

  if (!motivo.trim() || motivo.trim().length > 2000) {
    throw new Error("Informe uma justificativa válida.");
  }

  const referencia = doc(
    cobrancasRef(empresaCodigo),
    cobrancaId
  );

  await runTransaction(centralDb, async transacao => {
    const resultado = await transacao.get(referencia);

    if (!resultado.exists()) {
      throw new Error("Cobrança não encontrada.");
    }

    const cobranca = resultado.data() as Cobranca;

    if (cobranca.cancelada) {
      throw new Error("Esta cobrança já foi cancelada.");
    }

    if (cobranca.valorPagoCentavos > 0) {
      throw new Error(
        "Cobranças com pagamentos exigem estorno antes do cancelamento."
      );
    }

    transacao.update(referencia, {
      cancelada: true,
      motivoCancelamento: motivo.trim(),
      canceladaEm: serverTimestamp(),
      canceladaPor: usuario.uid,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });
  });
}
