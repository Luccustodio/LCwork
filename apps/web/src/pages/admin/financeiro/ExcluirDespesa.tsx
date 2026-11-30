import { useState } from "react";
import type { FormEvent } from "react";
import { Trash2, X } from "lucide-react";

import type { Despesa } from "../../../types/despesa";
import { formatarMoeda } from "../../../types/licenca";
import { excluirDespesa } from "../../../services/despesas";

interface Props {
  despesa: Despesa;
  aoFechar: () => void;
  aoExcluir: () => void;
}

export default function ExcluirDespesa({
  despesa,
  aoFechar,
  aoExcluir
}: Props) {
  const [justificativa, setJustificativa] = useState("");
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState("");

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (excluindo || !justificativa.trim()) return;

    setExcluindo(true);
    setErro("");

    try {
      await excluirDespesa(despesa.id, justificativa);
      aoExcluir();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir a despesa."
      );
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <div className="fornecedor-overlay">
      <form
        className="fornecedor-modal despesa-exclusao-modal"
        onSubmit={confirmar}
        role="dialog"
        aria-modal="true"
        aria-labelledby="excluir-despesa-titulo"
      >
        <header className="fornecedor-modal-header">
          <div>
            <h2 id="excluir-despesa-titulo">
              Excluir despesa
            </h2>
            <p>Esta operação exige uma justificativa.</p>
          </div>

          <button
            type="button"
            className="fornecedor-fechar"
            disabled={excluindo}
            onClick={aoFechar}
            aria-label="Fechar"
          >
            <X size={22} />
          </button>
        </header>

        <div className="fornecedor-scroll">
          <fieldset
            className="fornecedor-form-body"
            disabled={excluindo}
          >
            <div className="despesa-exclusao-aviso">
              <strong>{despesa.descricao}</strong>

              <strong>
                {formatarMoeda(despesa.valorCentavos)}
              </strong>

              <p>
                A despesa será cancelada e removida dos
                indicadores financeiros. O registro e a
                justificativa serão preservados.
              </p>
            </div>

            <label>
              Justificativa *
              <textarea
                required
                rows={4}
                maxLength={2000}
                value={justificativa}
                onChange={e => setJustificativa(e.target.value)}
                placeholder="Informe o motivo da exclusão..."
              />
            </label>
          </fieldset>
        </div>

        {erro && (
          <div className="fornecedor-erro" role="alert">
            {erro}
          </div>
        )}

        <footer className="fornecedor-modal-footer">
          <button
            type="button"
            className="fornecedor-secundario"
            onClick={aoFechar}
            disabled={excluindo}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="despesa-excluir"
            disabled={excluindo || !justificativa.trim()}
          >
            <Trash2 size={17} />
            {excluindo ? "Excluindo..." : "Confirmar exclusão"}
          </button>
        </footer>
      </form>
    </div>
  );
}
