import { useEffect, useRef } from "react";
import {
  ShieldCheck,
  Wallet,
  AlertTriangle,
  X
} from "lucide-react";

import "./Confirmacao.css";

export interface DadosConfirmacao {
  titulo: string;
  descricao: string;
  valor?: string;
  rotuloValor?: string;
  textoConfirmar?: string;
  tipo?: "normal" | "sucesso" | "perigo";
}

interface Props extends DadosConfirmacao {
  aoConfirmar: () => void;
  aoCancelar: () => void;
}

export default function Confirmacao({
  titulo,
  descricao,
  valor,
  rotuloValor = "Valor",
  textoConfirmar = "Confirmar",
  tipo = "normal",
  aoConfirmar,
  aoCancelar
}: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const elemento = dialogo.current;

    if (!elemento) return;

    const focoAnterior = document.activeElement;

    if (!elemento.open) {
      elemento.showModal();
    }

    cancelar.current?.focus();

    return () => {
      if (elemento.open) {
        elemento.close();
      }

      if (focoAnterior instanceof HTMLElement &&
          focoAnterior.isConnected) {
        focoAnterior.focus();
      }
    };
  }, []);

  const Icone = tipo === "perigo"
    ? AlertTriangle
    : tipo === "sucesso"
      ? Wallet
      : ShieldCheck;

  const dark = localStorage.getItem("lcwork-tema") === "dark";

  return (
    <dialog
      ref={dialogo}
      className={`lc-confirmacao lc-confirmacao-${tipo} ${dark ? "lc-confirmacao-dark" : ""}`}
      aria-labelledby="lc-confirmacao-titulo"
      aria-describedby="lc-confirmacao-descricao"
      onCancel={evento => {
        evento.preventDefault();
        aoCancelar();
      }}
    >
      <div className="lc-confirmacao-topo">
        <div className="lc-confirmacao-icone">
          <Icone size={25} />
        </div>

        <button
          type="button"
          className="lc-confirmacao-fechar"
          aria-label="Cancelar confirmação"
          onClick={aoCancelar}
        >
          <X size={20} />
        </button>
      </div>

      <h2 id="lc-confirmacao-titulo">{titulo}</h2>

      <p id="lc-confirmacao-descricao">
        {descricao}
      </p>

      {valor && (
        <div className="lc-confirmacao-valor">
          <small>{rotuloValor}</small>
          <strong>{valor}</strong>
        </div>
      )}

      <footer className="lc-confirmacao-rodape">
        <button
          ref={cancelar}
          type="button"
          className="lc-confirmacao-cancelar"
          onClick={aoCancelar}
        >
          Cancelar
        </button>

        <button
          type="button"
          className="lc-confirmacao-confirmar"
          onClick={aoConfirmar}
        >
          {textoConfirmar}
        </button>
      </footer>
    </dialog>
  );
}
