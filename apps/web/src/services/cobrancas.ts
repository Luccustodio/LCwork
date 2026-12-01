import {
  validarIntervaloFinanceiro
} from "../utils/periodoFinanceiro";

import type {
  IntervaloFinanceiro
} from "../utils/periodoFinanceiro";

import { calcularMensalidade } from "./calculoMensalidade";
import type { Licenca } from "../types/licenca";

import {
  registrarEstorno,
  consultarControleEstorno
} from "./estornos";

import {
  collection,
  doc,
  getDocsFromServer,
  query,
  orderBy,
  where,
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
  cursor?: QueryDocumentSnapshot<DocumentData>,
  periodo?: IntervaloFinanceiro
) {
  const referencia = cobrancasRef(empresaCodigo);

  if (periodo && !validarIntervaloFinanceiro(periodo)) {
    throw new Error("Informe um periodo valido.");
  }

  const filtrosPeriodo = periodo
    ? [
        where("vencimento", ">=", periodo.inicio),
        where("vencimento", "<=", periodo.fim)
      ]
    : [];

  const consulta = query(
    referencia,
    ...filtrosPeriodo,
    orderBy("vencimento", "desc"),
    ...(cursor ? [startAfter(cursor)] : []),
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
  const cobrancaRef = doc(referencia);

  const chave = dados.tipo === "mensalidade"
    ? `mensalidade-${dados.competencia}`
    : dados.tipo === "implantacao"
      ? "implantacao"
      : null;

  const licencaRef = doc(
    centralDb,
    "licencas",
    dados.empresaCodigo
  );

  const controleRef = chave
    ? doc(collection(licencaRef, "controleCobrancas"), chave)
    : null;

  if (dados.tipo === "implantacao") {
    const implantacoes = await consultarImplantacoes(
      dados.empresaCodigo
    );

    if (implantacoes.some(item => !item.cancelada)) {
      throw new Error(
        "Esta empresa ja possui uma cobranca de implantacao ativa."
      );
    }
  }

  await runTransaction(centralDb, async transacao => {
    const licenca = await transacao.get(licencaRef);

    if (!licenca.exists()) {
      throw new Error("A empresa nao possui licenca cadastrada.");
    }

    const composicaoEmissao = dados.tipo === "mensalidade"
      ? calcularMensalidade(
          licenca.data() as Licenca,
          dados.vencimento
        )
      : null;

    if (composicaoEmissao) {
      if (
        !composicaoEmissao.valido ||
        !valorValido(composicaoEmissao.valorOriginalCentavos) ||
        !valorValido(composicaoEmissao.descontoCentavos) ||
        !valorValido(composicaoEmissao.valorLiquidoCentavos)
      ) {
        throw new Error(
          "Os descontos vigentes superam a mensalidade ou possuem valores invalidos."
        );
      }

      if (
        dados.valorOriginalCentavos !== composicaoEmissao.valorOriginalCentavos ||
        dados.descontoCentavos !== composicaoEmissao.descontoCentavos
      ) {
        throw new Error(
          "Os valores contratuais foram alterados. Atualize a licenca antes de emitir."
        );
      }
    }

    const valorLiquido =
      dados.valorOriginalCentavos - dados.descontoCentavos;

    if (controleRef && chave) {
      const controle = await transacao.get(controleRef);

      const anteriorId = controle.exists()
        ? String(controle.data().cobrancaId)
        : chave;

      const anterior = await transacao.get(
        doc(referencia, anteriorId)
      );

      if (anterior.exists() && !anterior.data().cancelada) {
        throw new Error(
          "Ja existe uma cobranca ativa para este lancamento."
        );
      }

      transacao.set(controleRef, {
        chave,
        empresaCodigo: dados.empresaCodigo,
        cobrancaId: cobrancaRef.id,
        atualizadoEm: serverTimestamp(),
        atualizadoPor: usuario.uid
      });
    }

    transacao.set(cobrancaRef, {
      ...dados,
      ...(composicaoEmissao ? { composicaoEmissao } : {}),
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


export async function consultarImplantacoes(
  empresaCodigo: string
): Promise<Cobranca[]> {
  usuarioAtual();

  const consulta = query(
    cobrancasRef(empresaCodigo),
    where("tipo", "==", "implantacao"), where("cancelada", "==", false), limit(1)
  );

  const resultado = await getDocsFromServer(consulta);

  return resultado.docs.map(documento => ({
    ...documento.data(),
    id: documento.id
  } as Cobranca));
}

export async function excluirCobranca(
  empresaCodigo: string,
  cobrancaId: string,
  motivo: string,
  valorPagoEsperado: number
) {
  usuarioAtual();

  const justificativa = motivo.trim();

  if (!justificativa || justificativa.length > 2000) {
    throw new Error("Informe uma justificativa valida.");
  }

  const pendentes: {
    pagamentoId: string;
    valorCentavos: number;
  }[] = [];

  if (valorPagoEsperado > 0) {
    let cursor: QueryDocumentSnapshot<DocumentData> | undefined;

    do {
      const pagina = await listarPagamentos(
        empresaCodigo,
        cobrancaId,
        cursor
      );

      for (const pagamento of pagina.pagamentos) {
        const estornado = await consultarControleEstorno(
          empresaCodigo,
          cobrancaId,
          pagamento.id
        );

        const restante = pagamento.valorCentavos - estornado;

        if (restante > 0) {
          pendentes.push({
            pagamentoId: pagamento.id,
            valorCentavos: restante
          });
        }
      }

      cursor = pagina.possuiMais ? pagina.cursor : undefined;

    } while (cursor);

    const total = pendentes.reduce(
      (soma, item) => soma + item.valorCentavos,
      0
    );

    if (total !== valorPagoEsperado) {
      throw new Error(
        "Os recebimentos foram alterados. Atualize a pagina antes de excluir."
      );
    }
  }

  let estornosRealizados = 0;

  try {
    for (const item of pendentes) {
      await registrarEstorno(
        empresaCodigo,
        cobrancaId,
        item.pagamentoId,
        {
          valorCentavos: item.valorCentavos,
          justificativa
        }
      );

      estornosRealizados++;
    }

    await cancelarCobranca(
      empresaCodigo,
      cobrancaId,
      justificativa
    );

  } catch (error) {
    if (estornosRealizados > 0) {
      throw new Error(
        "Exclusao incompleta. Alguns estornos foram registrados. " +
        "Feche esta janela, atualize a lista e confira o historico antes de tentar novamente.", { cause: error }
      );
    }

    throw error;
  }
}

