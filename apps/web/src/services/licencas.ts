import { validarComposicao } from "../types/composicaoFinanceira";
import { dataAtualBrasil } from "../types/cobranca";

import {
  doc,
  collection,
  getDocFromServer,
  runTransaction,
  serverTimestamp
} from "firebase/firestore";

import { centralAuth, centralDb } from "../config/firebase";

import type {
  DadosLicenca,
  Licenca
} from "../types/licenca";

export async function consultarLicenca(
  empresaCodigo: string
): Promise<Licenca | null> {
  const referencia = doc(
    centralDb,
    "licencas",
    empresaCodigo
  );

  const resultado = await getDocFromServer(referencia);

  return resultado.exists()
    ? resultado.data() as Licenca
    : null;
}

export async function salvarLicenca(
  dados: DadosLicenca,
  justificativa: string
) {
  const usuario = centralAuth.currentUser;

  if (!usuario) {
    throw new Error("Sessão inválida.");
  }

  if (!justificativa.trim()) {
    throw new Error("Informe a justificativa da alteração.");
  }

  if (!/^[A-Z0-9-]{3,30}$/.test(dados.empresaCodigo)) {
    throw new Error("Código de empresa inválido.");
  }

  if (!dados.inicioVigencia) {
    throw new Error("Informe o início da vigência.");
  }

  if (
    dados.fimVigencia &&
    dados.fimVigencia < dados.inicioVigencia
  ) {
    throw new Error("A data final não pode ser anterior à inicial.");
  }

  if (dados.composicaoFinanceira) {
    const resumo = validarComposicao(
      dados.composicaoFinanceira,
      dataAtualBrasil()
    );

    dados = {
      ...dados,
      financeiro: {
        ...dados.financeiro,
        mensalidadeCentavos: resumo.valorCobradoCentavos,
        descontoCentavos: resumo.descontoCentavos
      }
    };
  }

  const valores = [
    dados.financeiro.mensalidadeCentavos,
    dados.financeiro.implantacaoCentavos,
    dados.financeiro.descontoCentavos
  ];

  if (valores.some(
    (valor) => !Number.isSafeInteger(valor) || valor < 0
  )) {
    throw new Error("Informe valores financeiros válidos.");
  }

  if (
    dados.financeiro.descontoCentavos >
    dados.financeiro.mensalidadeCentavos
  ) {
    throw new Error("O desconto não pode superar a mensalidade.");
  }

  const dia = dados.financeiro.diaVencimento;

  if (!Number.isInteger(dia) || dia < 1 || dia > 31) {
    throw new Error("Informe um dia de vencimento válido.");
  }

  const limites = [
    dados.limites.funcionarios,
    dados.limites.unidades
  ];

  if (limites.some(
    (valor) => valor !== null &&
      (!Number.isSafeInteger(valor) || valor < 1)
  )) {
    throw new Error("Informe limites válidos ou ilimitados.");
  }

  const empresaRef = doc(
    centralDb,
    "empresas",
    dados.empresaCodigo
  );

  const licencaRef = doc(
    centralDb,
    "licencas",
    dados.empresaCodigo
  );

  const historicoRef = doc(
    collection(licencaRef, "historico")
  );

  await runTransaction(centralDb, async (transacao) => {
    const empresa = await transacao.get(empresaRef);
    const existente = await transacao.get(licencaRef);

    if (!empresa.exists()) {
      throw new Error("Empresa não encontrada.");
    }

    const registro = {
      ...dados,
      observacoes: dados.observacoes.trim(),
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    };

    if (existente.exists()) {
      transacao.update(licencaRef, registro);
    } else {
      transacao.set(licencaRef, {
        ...registro,
        criadoEm: serverTimestamp(),
        criadoPor: usuario.uid
      });
    }

    transacao.set(historicoRef, {
      empresaCodigo: dados.empresaCodigo,
      acao: existente.exists() ? "alteracao" : "criacao",
      justificativa: justificativa.trim(),
      anterior: existente.exists() ? existente.data() : null,
      novo: dados,
      realizadoPor: usuario.uid,
      realizadoEm: serverTimestamp()
    });
  });
}
