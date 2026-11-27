import {
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from "firebase/auth";

import { doc, getDocFromServer } from "firebase/firestore";
import { centralAuth, centralDb } from "../config/firebase";

export async function verificarAdministrador(uid: string) {
  const referencia = doc(centralDb, "administradoresLC", uid);
  const documento = await getDocFromServer(referencia);

  if (!documento.exists()) {
    throw new Error("ACESSO_NEGADO");
  }

  const dados = documento.data();

  if (dados.ativo !== true || dados.perfil !== "superadmin") {
    throw new Error("ACESSO_NEGADO");
  }

  return dados;
}

export async function entrar(
  email: string,
  senha: string,
  manterConectado: boolean
) {
  await setPersistence(
    centralAuth,
    manterConectado
      ? browserLocalPersistence
      : browserSessionPersistence
  );

  const credencial = await signInWithEmailAndPassword(
    centralAuth,
    email.trim(),
    senha
  );

  try {
    const administrador = await verificarAdministrador(
      credencial.user.uid
    );

    return {
      usuario: credencial.user,
      administrador
    };
  } catch (erro) {
    await signOut(centralAuth);
    throw erro;
  }
}

export async function sair() {
  await signOut(centralAuth);
}

export async function recuperarSenha(email: string) {
  await sendPasswordResetEmail(centralAuth, email.trim());
}

export function mensagemDeErro(erro: unknown): string {
  const codigo =
    typeof erro === "object" && erro !== null && "code" in erro
      ? String(erro.code)
      : "";

  if (erro instanceof Error && erro.message === "ACESSO_NEGADO") {
    return "Você não possui autorização para acessar este painel.";
  }

  switch (codigo) {
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "E-mail ou senha incorretos.";

    case "auth/invalid-email":
      return "Informe um e-mail válido.";

    case "auth/user-disabled":
      return "Esta conta está desativada.";

    case "auth/too-many-requests":
      return "Muitas tentativas. Aguarde alguns minutos.";

    case "auth/network-request-failed":
    case "unavailable":
      return "Não foi possível conectar. Verifique sua internet.";

    case "permission-denied":
      return "Você não possui autorização para acessar este painel.";

    default:
      return "Não foi possível concluir a operação. Tente novamente.";
  }
}
