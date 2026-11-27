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
import type { DadosEmpresa, Empresa } from "../types/empresa";

const empresasRef = collection(centralDb, "empresas");

export async function listarEmpresas(
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const consulta = cursor
    ? query(
        empresasRef,
        orderBy("nomeFantasia"),
        startAfter(cursor),
        limit(25)
      )
    : query(
        empresasRef,
        orderBy("nomeFantasia"),
        limit(25)
      );

  const resultado = await getDocsFromServer(consulta);

  return {
    empresas: resultado.docs.map(
      (documento) => documento.data() as Empresa
    ),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === 25
  };
}

export async function salvarEmpresa(
  dados: DadosEmpresa,
  editando: boolean
) {
  const usuario = centralAuth.currentUser;

  if (!usuario) {
    throw new Error("Sessão inválida.");
  }

  const codigo = dados.codigo.trim().toUpperCase();

  if (!/^[A-Z0-9-]{3,30}$/.test(codigo)) {
    throw new Error(
      "O código deve conter de 3 a 30 letras, números ou hífens."
    );
  }

  if (!dados.nomeFantasia.trim()) {
    throw new Error("Informe o nome fantasia.");
  }

  const referencia = doc(empresasRef, codigo);

  await runTransaction(centralDb, async (transacao) => {
    const existente = await transacao.get(referencia);

    if (!editando && existente.exists()) {
      throw new Error("Já existe uma empresa com esse código.");
    }

    if (editando && !existente.exists()) {
      throw new Error("Empresa não encontrada.");
    }

    const registro = {
      ...dados,
      codigo,
      nomeFantasia: dados.nomeFantasia.trim(),
      status: existente.exists()
        ? (existente.data() as Empresa).status
        : "configuracao",
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    };

    if (editando) {
      transacao.update(referencia, registro);
    } else {
      transacao.set(referencia, {
        ...registro,
        criadoEm: serverTimestamp(),
        criadoPor: usuario.uid
      });
    }
  });
}
