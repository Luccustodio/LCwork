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
  query,
  orderBy,
  limit,
  startAfter,
  getDocsFromServer,
  runTransaction,
  serverTimestamp
} from "firebase/firestore";

import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import { centralAuth, centralDb } from "../config/firebase";
import { dataValida } from "../types/cobranca";
import { categoriasReceita } from "../types/receita";

import type {
  DadosReceita,
  Receita
} from "../types/receita";

const referencia = collection(centralDb, "receitas");

function usuarioAtual() {
  const usuario = centralAuth.currentUser;

  if (!usuario) {
    throw new Error("Sessão inválida.");
  }

  return usuario;
}

function valorValido(valor: number) {
  return Number.isSafeInteger(valor)
    && valor >= 0
    && valor <= 99999999999;
}

function validarReceita(dados: DadosReceita) {
  if (!["empresa", "clienteAvulso", "semVinculo"].includes(dados.vinculo)) {
    throw new Error("Vínculo inválido.");
  }

  if (
    dados.vinculo === "empresa" &&
    (!dados.empresaCodigo || dados.clienteAvulsoId !== null)
  ) {
    throw new Error("Selecione uma empresa válida.");
  }

  if (
    dados.vinculo === "clienteAvulso" &&
    (!dados.clienteAvulsoId || dados.empresaCodigo !== null)
  ) {
    throw new Error("Selecione um cliente válido.");
  }

  if (
    dados.vinculo === "semVinculo" &&
    (dados.empresaCodigo !== null || dados.clienteAvulsoId !== null)
  ) {
    throw new Error("Vínculo incompatível.");
  }

  if (
    dados.empresaCodigo !== null &&
    !/^[A-Z0-9-]{3,30}$/.test(dados.empresaCodigo)
  ) {
    throw new Error("Código de empresa inválido.");
  }

  if (
    dados.clienteAvulsoId !== null &&
    !/^[A-Za-z0-9]{20}$/.test(dados.clienteAvulsoId)
  ) {
    throw new Error("Identificador de cliente inválido.");
  }

  if (dados.produtoCodigo !== null) {
    throw new Error("Cadastro de produtos ainda indisponível.");
  }

  if (
    !dados.descricao.trim() ||
    dados.descricao.length > 200 ||
    dados.notaFiscal.length > 100 ||
    dados.observacoes.length > 5000
  ) {
    throw new Error("Dados descritivos inválidos.");
  }

  if (!Object.prototype.hasOwnProperty.call(
    categoriasReceita, dados.categoria
  )) {
    throw new Error("Categoria inválida.");
  }

  if (
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(dados.competencia) ||
    !dataValida(dados.vencimento)
  ) {
    throw new Error("Competência ou vencimento inválido.");
  }

  if (
    !valorValido(dados.valorOriginalCentavos) ||
    dados.valorOriginalCentavos <= 0 ||
    !valorValido(dados.descontoCentavos) ||
    dados.descontoCentavos > dados.valorOriginalCentavos
  ) {
    throw new Error("Valores financeiros inválidos.");
  }
}

export async function listarReceitas(
  cursor?: QueryDocumentSnapshot<DocumentData>,
  periodo?: IntervaloFinanceiro
) {
  usuarioAtual();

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
    receitas: resultado.docs.map(item => ({
      ...item.data(),
      id: item.id
    } as Receita)),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === 25
  };
}

export async function salvarReceita(
  dados: DadosReceita,
  id?: string
) {
  const usuario = usuarioAtual();

  validarReceita(dados);

  const receitaRef = id
    ? doc(referencia, id)
    : doc(referencia);

  await runTransaction(centralDb, async transacao => {
    const existente = await transacao.get(receitaRef);

    const anterior = existente.exists()
      ? existente.data() as Receita
      : null;

    if (id && !anterior) {
      throw new Error("Receita não encontrada.");
    }

    if (!id && anterior) {
      throw new Error("Identificador já utilizado.");
    }

    if (
      anterior &&
      (anterior.cancelada ||
       anterior.valorPagoCentavos > 0 ||
       anterior.ultimaMovimentacaoId)
    ) {
      throw new Error("Receitas canceladas ou com histórico financeiro não podem ser editadas.");
    }

    let nomeCliente = "Sem vínculo";

    if (dados.vinculo === "empresa" && dados.empresaCodigo) {
      const empresa = await transacao.get(
        doc(centralDb, "empresas", dados.empresaCodigo)
      );

      if (!empresa.exists()) {
        throw new Error("Empresa não encontrada.");
      }

      nomeCliente = empresa.data().nomeFantasia;

      if (anterior?.empresaCodigo === dados.empresaCodigo) {
        nomeCliente = anterior.nomeCliente;
      }
    }

    if (dados.vinculo === "clienteAvulso" && dados.clienteAvulsoId) {
      const cliente = await transacao.get(
        doc(centralDb, "clientesAvulsos", dados.clienteAvulsoId)
      );

      if (!cliente.exists()) {
        throw new Error("Cliente não encontrado.");
      }

      if (
        !cliente.data().ativo &&
        anterior?.clienteAvulsoId !== dados.clienteAvulsoId
      ) {
        throw new Error("Cliente inativo.");
      }

      nomeCliente = anterior?.clienteAvulsoId === dados.clienteAvulsoId
        ? anterior.nomeCliente
        : cliente.data().nome;
    }

    if (typeof nomeCliente !== "string" || !nomeCliente.trim()) {
      throw new Error("Nome do cliente inválido.");
    }

    const valorLiquido =
      dados.valorOriginalCentavos - dados.descontoCentavos;

    const registro = {
      vinculo: dados.vinculo,
      empresaCodigo: dados.empresaCodigo,
      clienteAvulsoId: dados.clienteAvulsoId,
      nomeCliente,
      descricao: dados.descricao.trim(),
      categoria: dados.categoria,
      produtoCodigo: dados.produtoCodigo,
      competencia: dados.competencia,
      vencimento: dados.vencimento,
      valorOriginalCentavos: dados.valorOriginalCentavos,
      descontoCentavos: dados.descontoCentavos,
      notaFiscal: dados.notaFiscal.trim(),
      observacoes: dados.observacoes.trim(),
      valorLiquidoCentavos: valorLiquido,
      valorPagoCentavos: 0,
      saldoCentavos: valorLiquido,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    };

    if (anterior) {
      transacao.update(receitaRef, registro);
    } else {
      transacao.set(receitaRef, {
        ...registro,
        cancelada: false,
        motivoCancelamento: "",
        criadoEm: serverTimestamp(),
        criadoPor: usuario.uid
      });
    }
  });

  return receitaRef.id;
}

export async function cancelarReceita(
  id: string,
  justificativa: string
) {
  const usuario = usuarioAtual();
  const motivo = justificativa.trim();

  if (!motivo || motivo.length > 2000) {
    throw new Error("Informe uma justificativa válida.");
  }

  const receitaRef = doc(referencia, id);

  await runTransaction(centralDb, async transacao => {
    const resultado = await transacao.get(receitaRef);

    if (!resultado.exists()) {
      throw new Error("Receita não encontrada.");
    }

    const receita = resultado.data() as Receita;

    if (receita.cancelada) {
      throw new Error("Receita já cancelada.");
    }

    if (receita.valorPagoCentavos > 0) {
      throw new Error("Estorne os recebimentos antes de cancelar.");
    }

    transacao.update(receitaRef, {
      cancelada: true,
      motivoCancelamento: motivo,
      canceladaEm: serverTimestamp(),
      canceladaPor: usuario.uid,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });
  });
}
