import {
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

import type {
  DadosUnidade,
  Unidade
} from "../types/unidade";

export async function listarUnidades(
  empresaCodigo: string,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const referencia = collection(
    centralDb,
    "empresas",
    empresaCodigo,
    "unidades"
  );

  const consulta = cursor
    ? query(
        referencia,
        orderBy("nome"),
        startAfter(cursor),
        limit(25)
      )
    : query(
        referencia,
        orderBy("nome"),
        limit(25)
      );

  const resultado = await getDocsFromServer(consulta);

  return {
    unidades: resultado.docs.map(
      (item) => item.data() as Unidade
    ),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === 25
  };
}

export async function salvarUnidade(
  dados: DadosUnidade,
  editando: boolean
) {
  const usuario = centralAuth.currentUser;

  if (!usuario) {
    throw new Error("Sessão inválida.");
  }

  const codigo = dados.codigo.trim().toUpperCase();

  if (!/^[A-Z0-9-]{2,30}$/.test(codigo)) {
    throw new Error("Informe um código de unidade válido.");
  }

  if (!dados.nome.trim()) {
    throw new Error("Informe o nome da unidade.");
  }

  const { latitude, longitude } = dados.localizacao;

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180 ||
    (latitude === 0 && longitude === 0)
  ) {
    throw new Error("Informe as coordenadas da unidade.");
  }

  if (
    !Number.isInteger(dados.ponto.raioMetros) ||
    dados.ponto.raioMetros < 25 ||
    dados.ponto.raioMetros > 5000
  ) {
    throw new Error("O raio deve estar entre 25 e 5000 metros.");
  }

  const empresaRef = doc(
    centralDb,
    "empresas",
    dados.empresaCodigo
  );

  const unidadeRef = doc(
    empresaRef,
    "unidades",
    codigo
  );

  await runTransaction(centralDb, async (transacao) => {
    const empresa = await transacao.get(empresaRef);
    const existente = await transacao.get(unidadeRef);

    if (!empresa.exists()) {
      throw new Error("Empresa não encontrada.");
    }

    if (!editando && existente.exists()) {
      throw new Error("Já existe uma unidade com esse código nesta empresa.");
    }

    if (editando && !existente.exists()) {
      throw new Error("Unidade não encontrada.");
    }

    const registro = {
      ...dados,
      codigo,
      nome: dados.nome.trim(),
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    };

    if (editando) {
      transacao.update(unidadeRef, registro);
    } else {
      transacao.set(unidadeRef, {
        ...registro,
        criadoEm: serverTimestamp(),
        criadoPor: usuario.uid
      });
    }
  });
}
