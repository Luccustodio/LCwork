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
  categoriasFornecedor
} from "../types/fornecedor";

import type {
  DadosFornecedor,
  Fornecedor
} from "../types/fornecedor";

const fornecedoresRef = collection(
  centralDb,
  "fornecedores"
);

const TAMANHO_PAGINA = 25;

function usuarioAtual() {
  const usuario = centralAuth.currentUser;

  if (!usuario) {
    throw new Error("Sessão inválida.");
  }

  return usuario;
}

function validarFornecedor(dados: DadosFornecedor) {
  if (!dados.nome.trim()) {
    throw new Error("Informe o nome do fornecedor.");
  }

  if (
    !Object.prototype.hasOwnProperty.call(
      categoriasFornecedor,
      dados.categoria
    )
  ) {
    throw new Error("Categoria inválida.");
  }

  const campos = [
    { valor: dados.nome, limite: 150, nome: "Nome" },
    { valor: dados.razaoSocial, limite: 200, nome: "Razão social" },
    { valor: dados.documento, limite: 30, nome: "Documento" },
    { valor: dados.responsavel, limite: 150, nome: "Responsável" },
    { valor: dados.telefone, limite: 40, nome: "Telefone" },
    { valor: dados.email, limite: 200, nome: "E-mail" },
    { valor: dados.site, limite: 500, nome: "Site" },
    { valor: dados.observacoes, limite: 5000, nome: "Observações" }
  ];

  for (const campo of campos) {
    if (campo.valor.length > campo.limite) {
      throw new Error(
        `${campo.nome} excede o limite de caracteres.`
      );
    }
  }

  if (
    dados.email.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email.trim())
  ) {
    throw new Error("Informe um e-mail válido.");
  }

  if (dados.site.trim()) {
    try {
      const endereco = new URL(dados.site.trim());

      if (!["http:", "https:"].includes(endereco.protocol)) {
        throw new Error();
      }
    } catch {
      throw new Error(
        "Informe um site válido, começando com http:// ou https://."
      );
    }
  }

  if (typeof dados.ativo !== "boolean") {
    throw new Error("Status inválido.");
  }
}

export async function listarFornecedores(
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const consulta = cursor
    ? query(
        fornecedoresRef,
        orderBy("nome"),
        startAfter(cursor),
        limit(TAMANHO_PAGINA)
      )
    : query(
        fornecedoresRef,
        orderBy("nome"),
        limit(TAMANHO_PAGINA)
      );

  const resultado = await getDocsFromServer(consulta);

  return {
    fornecedores: resultado.docs.map(
      documento => ({
        ...documento.data(),
        id: documento.id
      }) as Fornecedor
    ),
    cursor: resultado.docs[resultado.docs.length - 1],
    possuiMais: resultado.docs.length === TAMANHO_PAGINA
  };
}

export async function salvarFornecedor(
  dados: DadosFornecedor,
  fornecedorId?: string
) {
  const usuario = usuarioAtual();

  validarFornecedor(dados);

  const referencia = fornecedorId
    ? doc(fornecedoresRef, fornecedorId)
    : doc(fornecedoresRef);

  const registro = {
    id: referencia.id,
    nome: dados.nome.trim(),
    razaoSocial: dados.razaoSocial.trim(),
    documento: dados.documento.trim(),
    categoria: dados.categoria,
    responsavel: dados.responsavel.trim(),
    telefone: dados.telefone.trim(),
    email: dados.email.trim(),
    site: dados.site.trim(),
    observacoes: dados.observacoes.trim(),
    ativo: dados.ativo,
    atualizadoEm: serverTimestamp(),
    atualizadoPor: usuario.uid
  };

  await runTransaction(centralDb, async transacao => {
    const existente = await transacao.get(referencia);

    if (fornecedorId) {
      if (!existente.exists()) {
        throw new Error("Fornecedor não encontrado.");
      }

      transacao.update(referencia, registro);
    } else {
      if (existente.exists()) {
        throw new Error("Identificador já utilizado.");
      }

      transacao.set(referencia, {
        ...registro,
        criadoEm: serverTimestamp(),
        criadoPor: usuario.uid
      });
    }
  });

  return referencia.id;
}

export async function alterarStatusFornecedor(
  fornecedorId: string,
  ativo: boolean
) {
  const usuario = usuarioAtual();

  if (typeof ativo !== "boolean") {
    throw new Error("Status inválido.");
  }

  const referencia = doc(
    fornecedoresRef,
    fornecedorId
  );

  await runTransaction(centralDb, async transacao => {
    const existente = await transacao.get(referencia);

    if (!existente.exists()) {
      throw new Error("Fornecedor não encontrado.");
    }

    if (existente.data().ativo === ativo) {
      return;
    }

    transacao.update(referencia, {
      ativo,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario.uid
    });
  });
}
