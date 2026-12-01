import {
  validarIntervaloFinanceiro
} from "../utils/periodoFinanceiro";

import type {
  IntervaloFinanceiro
} from "../utils/periodoFinanceiro";

import {
  where,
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
  categoriasDespesa,
  tiposDespesa,
  frequenciasDespesa,
  destinacoesDespesa,
  responsaveisDespesa
} from "../types/despesa";

import type {
  DadosDespesa,
  Despesa
} from "../types/despesa";

import { dataValida } from "../types/cobranca";

const despesasRef = collection(centralDb, "despesas");

const TAMANHO_PAGINA = 25;
const VALOR_MAXIMO = 99999999999;

function usuarioAtual() {
  const usuario = centralAuth.currentUser;

  if (!usuario) {
    throw new Error("Sessão inválida.");
  }

  return usuario;
}

function pertence(
  opcoes: object,
  valor: string
) {
  return Object.prototype.hasOwnProperty.call(
    opcoes,
    valor
  );
}

function validarDespesa(dados: DadosDespesa) {
  if (
    !dados.descricao.trim() ||
    dados.descricao.length > 200
  ) {
    throw new Error(
      "Informe uma descrição de até 200 caracteres."
    );
  }

  if (!pertence(categoriasDespesa, dados.categoria)) {
    throw new Error("Categoria inválida.");
  }

  if (!pertence(tiposDespesa, dados.tipo)) {
    throw new Error("Tipo de despesa inválido.");
  }

  if (!pertence(frequenciasDespesa, dados.frequencia)) {
    throw new Error("Frequência inválida.");
  }

  if (!pertence(destinacoesDespesa, dados.destinacao)) {
    throw new Error("Destinação inválida.");
  }

  if (
    !pertence(
      responsaveisDespesa,
      dados.responsavelPagamento
    )
  ) {
    throw new Error("Responsável pelo pagamento inválido.");
  }

  if (
    dados.destinacao === "direta" &&
    !dados.empresaCodigo
  ) {
    throw new Error(
      "Selecione a empresa vinculada ao custo direto."
    );
  }

  if (
    dados.destinacao === "operacional" &&
    dados.empresaCodigo !== null
  ) {
    throw new Error(
      "Despesas operacionais não devem possuir empresa vinculada."
    );
  }

  if (
    dados.responsavelPagamento === "cliente" &&
    (
      dados.destinacao !== "direta" ||
      !dados.empresaCodigo
    )
  ) {
    throw new Error(
      "Pagamentos diretos pelo cliente exigem uma empresa vinculada."
    );
  }

  if (
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(dados.competencia)
  ) {
    throw new Error("Competência inválida.");
  }

  if (!dataValida(dados.vencimento)) {
    throw new Error("Data de vencimento inválida.");
  }

  if (
    !Number.isSafeInteger(dados.valorCentavos) ||
    dados.valorCentavos <= 0 ||
    dados.valorCentavos > VALOR_MAXIMO
  ) {
    throw new Error("Informe um valor de despesa válido.");
  }

  if (dados.notaFiscal.length > 100) {
    throw new Error(
      "O número da nota fiscal excede o limite permitido."
    );
  }

  if (dados.observacoes.length > 5000) {
    throw new Error(
      "As observações excedem o limite permitido."
    );
  }

  if (
    dados.fornecedorId !== null &&
    !/^[A-Za-z0-9_-]{1,128}$/.test(dados.fornecedorId)
  ) {
    throw new Error("Fornecedor inválido.");
  }

  if (
    dados.empresaCodigo !== null &&
    !/^[A-Z0-9-]{3,30}$/.test(dados.empresaCodigo)
  ) {
    throw new Error("Empresa inválida.");
  }

  if (dados.produtoCodigo !== null) {
    throw new Error(
      "O cadastro de produtos ainda não está disponível."
    );
  }
}

export async function listarDespesas(
  cursor?: QueryDocumentSnapshot<DocumentData>,
  periodo?: IntervaloFinanceiro
) {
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
    despesasRef,
    ...filtrosPeriodo,
    orderBy("vencimento", "desc"),
    ...(cursor ? [startAfter(cursor)] : []),
    limit(TAMANHO_PAGINA)
  );

  const resultado = await getDocsFromServer(consulta);

  return {
    despesas: resultado.docs.map(
      documento => ({
        ...documento.data(),
        id: documento.id
      }) as Despesa
    ),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === TAMANHO_PAGINA
  };
}

export async function salvarDespesa(
  dados: DadosDespesa,
  despesaId?: string
) {
  const usuario = usuarioAtual();

  validarDespesa(dados);

  const referencia = despesaId
    ? doc(despesasRef, despesaId)
    : doc(despesasRef);

  await runTransaction(centralDb, async transacao => {
    const existente = await transacao.get(referencia);

    if (despesaId && !existente.exists()) {
      throw new Error("Despesa não encontrada.");
    }

    if (!despesaId && existente.exists()) {
      throw new Error("Identificador já utilizado.");
    }

    const anterior = existente.exists()
      ? existente.data() as Despesa
      : undefined;

    if (anterior?.cancelada) {
      throw new Error(
        "Não é possível editar uma despesa cancelada."
      );
    }

    if (
      anterior &&
      (
        anterior.valorPagoCentavos > 0 ||
        anterior.ultimaMovimentacaoId
      )
    ) {
      throw new Error(
        "Despesas com histórico financeiro não podem ser editadas, mesmo após estorno integral."
      );
    }

    if (dados.fornecedorId) {
      const fornecedorRef = doc(
        centralDb,
        "fornecedores",
        dados.fornecedorId
      );

      const fornecedor = await transacao.get(fornecedorRef);

      if (!fornecedor.exists()) {
        throw new Error("Fornecedor não encontrado.");
      }

      const mantendoFornecedor =
        anterior?.fornecedorId === dados.fornecedorId;

      if (
        !fornecedor.data().ativo &&
        !mantendoFornecedor
      ) {
        throw new Error(
          "Não é possível vincular um fornecedor inativo."
        );
      }
    }

    if (dados.empresaCodigo) {
      const empresaRef = doc(
        centralDb,
        "empresas",
        dados.empresaCodigo
      );

      const empresa = await transacao.get(empresaRef);

      if (!empresa.exists()) {
        throw new Error("Empresa não encontrada.");
      }
    }

    const registro = {
      id: referencia.id,
      descricao: dados.descricao.trim(),
      categoria: dados.categoria,
      fornecedorId: dados.fornecedorId,
      tipo: dados.tipo,
      frequencia: dados.frequencia,
      destinacao: dados.destinacao,
      empresaCodigo: dados.empresaCodigo,
      produtoCodigo: dados.produtoCodigo,
      responsavelPagamento: dados.responsavelPagamento,
      competencia: dados.competencia,
      vencimento: dados.vencimento,
      valorCentavos: dados.valorCentavos,
      notaFiscal: dados.notaFiscal.trim(),
      observacoes: dados.observacoes.trim(),
      valorPagoCentavos: 0,
      saldoCentavos: dados.valorCentavos,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    };

    if (anterior) {
      transacao.update(referencia, registro);
    } else {
      transacao.set(referencia, {
        ...registro,
        cancelada: false,
        motivoCancelamento: "",
        criadoEm: serverTimestamp(),
        criadoPor: usuario.uid
      });
    }
  });

  return referencia.id;
}

export async function excluirDespesa(
  despesaId: string,
  justificativa: string
) {
  const usuario = usuarioAtual();
  const motivo = justificativa.trim();

  if (!motivo || motivo.length > 2000) {
    throw new Error(
      "Informe uma justificativa de até 2000 caracteres."
    );
  }

  const referencia = doc(despesasRef, despesaId);

  await runTransaction(centralDb, async transacao => {
    const registro = await transacao.get(referencia);

    if (!registro.exists()) {
      throw new Error("Despesa não encontrada.");
    }

    const despesa = registro.data() as Despesa;

    if (despesa.cancelada) {
      throw new Error("Esta despesa já foi excluída.");
    }

    if (despesa.valorPagoCentavos > 0) {
      throw new Error(
        "Não é possível excluir uma despesa com pagamentos registrados."
      );
    }

    transacao.update(referencia, {
      cancelada: true,
      motivoCancelamento: motivo,
      canceladaEm: serverTimestamp(),
      canceladaPor: usuario.uid,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });
  });
}
