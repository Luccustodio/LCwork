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

import type {
  ClienteAvulso,
  DadosClienteAvulso
} from "../types/clienteAvulso";

const referencia = collection(centralDb, "clientesAvulsos");

export async function listarClientesAvulsos(
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const consulta = cursor
    ? query(referencia, orderBy("nome"), startAfter(cursor), limit(25))
    : query(referencia, orderBy("nome"), limit(25));

  const resultado = await getDocsFromServer(consulta);

  return {
    clientes: resultado.docs.map(item => ({
      ...item.data(),
      id: item.id
    } as ClienteAvulso)),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === 25
  };
}

export async function salvarClienteAvulso(
  dados: DadosClienteAvulso,
  id?: string
) {
  const usuario = centralAuth.currentUser;

  if (!usuario) {
    throw new Error("Sessão inválida.");
  }

  const registro: DadosClienteAvulso = {
    nome: dados.nome.trim(),
    tipoPessoa: dados.tipoPessoa,
    documento: dados.documento.trim(),
    responsavel: dados.responsavel.trim(),
    telefone: dados.telefone.trim(),
    email: dados.email.trim(),
    observacoes: dados.observacoes.trim(),
    ativo: dados.ativo
  };

  if (!registro.nome || registro.nome.length > 200) {
    throw new Error("Informe um nome válido.");
  }

  if (!["fisica", "juridica"].includes(registro.tipoPessoa)) {
    throw new Error("Tipo de pessoa inválido.");
  }

  if (
    registro.documento.length > 30 ||
    registro.responsavel.length > 200 ||
    registro.telefone.length > 30 ||
    registro.email.length > 200 ||
    registro.observacoes.length > 5000 ||
    typeof registro.ativo !== "boolean"
  ) {
    throw new Error("Dados do cliente inválidos.");
  }

  if (
    registro.email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registro.email)
  ) {
    throw new Error("E-mail inválido.");
  }

  const clienteRef = id
    ? doc(referencia, id)
    : doc(referencia);

  await runTransaction(centralDb, async transacao => {
    const existente = await transacao.get(clienteRef);

    if (id && !existente.exists()) {
      throw new Error("Cliente não encontrado.");
    }

    if (!id && existente.exists()) {
      throw new Error("Identificador já utilizado.");
    }

    const atualizacao = {
      ...registro,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    };

    if (id) {
      transacao.update(clienteRef, atualizacao);
    } else {
      transacao.set(clienteRef, {
        ...atualizacao,
        criadoEm: serverTimestamp(),
        criadoPor: usuario.uid
      });
    }
  });

  return clienteRef.id;
}
