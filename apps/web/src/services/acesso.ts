import {
  collection,
  doc,
  getDocsFromServer,
  runTransaction,
  serverTimestamp,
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
  Empresa,
  StatusEmpresa
} from "../types/empresa";

import type {
  AcaoAcesso,
  HistoricoAcesso
} from "../types/acesso";

import {
  acoesPermitidas,
  destinoAcaoAcesso
} from "../types/acesso";

export async function alterarAcesso(
  empresaCodigo: string,
  statusEsperado: StatusEmpresa,
  acao: AcaoAcesso,
  justificativa: string
): Promise<StatusEmpresa> {
  const usuario = centralAuth.currentUser;

  if (!usuario) {
    throw new Error("Sessão inválida.");
  }

  const motivo = justificativa.trim();

  if (!motivo || motivo.length > 2000) {
    throw new Error("Informe uma justificativa válida.");
  }

  if (!Object.hasOwn(destinoAcaoAcesso, acao)) {
    throw new Error("Ação de acesso inválida.");
  }

  const empresaRef = doc(
    centralDb,
    "empresas",
    empresaCodigo
  );

  const licencaRef = doc(
    centralDb,
    "licencas",
    empresaCodigo
  );

  const historicoRef = doc(
    collection(empresaRef, "historicoAcesso")
  );

  const novoStatus = destinoAcaoAcesso[acao];

  await runTransaction(centralDb, async transacao => {
    const resultado = await transacao.get(empresaRef);

    if (!resultado.exists()) {
      throw new Error("Empresa não encontrada.");
    }

    const empresa = resultado.data() as Empresa;

    if (empresa.status !== statusEsperado) {
      throw new Error(
        "O status foi alterado por outro administrador. Atualize a página."
      );
    }

    if (!acoesPermitidas[empresa.status]?.includes(acao)) {
      throw new Error("Esta alteração de acesso não é permitida.");
    }

    if (novoStatus === "ativa" || novoStatus === "demonstracao") {
      const licenca = await transacao.get(licencaRef);

      if (!licenca.exists()) {
        throw new Error(
          "Cadastre uma licença antes de liberar o acesso."
        );
      }
    }

    transacao.update(empresaRef, {
      status: novoStatus,
      ultimaAlteracaoAcessoId: historicoRef.id,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });

    transacao.set(historicoRef, {
      id: historicoRef.id,
      empresaCodigo,
      acao,
      statusAnterior: empresa.status,
      statusNovo: novoStatus,
      justificativa: motivo,
      realizadoPor: usuario.uid,
      realizadoEm: serverTimestamp()
    });
  });

  return novoStatus;
}

export async function listarHistoricoAcesso(
  empresaCodigo: string,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const referencia = collection(
    centralDb,
    "empresas",
    empresaCodigo,
    "historicoAcesso"
  );

  const consulta = cursor
    ? query(
        referencia,
        orderBy("realizadoEm", "desc"),
        startAfter(cursor),
        limit(25)
      )
    : query(
        referencia,
        orderBy("realizadoEm", "desc"),
        limit(25)
      );

  const resultado = await getDocsFromServer(consulta);

  return {
    historico: resultado.docs.map(documento => ({
      ...documento.data(),
      id: documento.id
    } as HistoricoAcesso)),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === 25
  };
}
