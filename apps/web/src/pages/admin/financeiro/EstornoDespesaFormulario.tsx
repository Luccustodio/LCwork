import { useState } from "react";
import type { FormEvent } from "react";
import { Undo2 } from "lucide-react";

import type {
  Despesa,
  PagamentoDespesa
} from "../../../types/despesa";

import { formatarMoeda } from "../../../types/licenca";

import {
  consultarControleEstornoDespesa,
  registrarEstornoDespesa
} from "../../../services/estornosDespesas";

interface Props {
  despesa: Despesa;
  pagamento: PagamentoDespesa;
  aoSalvar: () => void;
  aoOcupar: (ocupado: boolean) => void;
  ocupado: boolean;
}

export default function EstornoDespesaFormulario({
  despesa,
  pagamento,
  aoSalvar,
  aoOcupar,
  ocupado
}: Props) {
  const [aberto, setAberto] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [totalEstornado, setTotalEstornado] = useState(0);
  const [valor, setValor] = useState("");
  const [justificativa, setJustificativa] = useState("");
  const [erro, setErro] = useState("");

  const disponivel =
    pagamento.valorCentavos - totalEstornado;

  const centavos = Math.round(Number(valor) * 100);

  const valido =
    /^\d+(\.\d{1,2})?$/.test(valor) &&
    Number.isSafeInteger(centavos) &&
    centavos > 0 &&
    centavos <= disponivel &&
    centavos <= despesa.valorPagoCentavos &&
    justificativa.trim().length > 0 &&
    justificativa.trim().length <= 2000;

  async function abrir() {
    if (ocupado || carregando || salvando) return;

    setCarregando(true);
    aoOcupar(true);
    setErro("");

    try {
      const total = await consultarControleEstornoDespesa(
        despesa.id,
        pagamento.id
      );

      setTotalEstornado(total);

      setValor(
        ((pagamento.valorCentavos - total) / 100).toFixed(2)
      );

      setAberto(true);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível consultar o estorno."
      );
    } finally {
      setCarregando(false);
      aoOcupar(false);
    }
  }

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (!valido || ocupado || salvando) return;

    setSalvando(true);
    aoOcupar(true);
    setErro("");

    try {
      await registrarEstornoDespesa(
        despesa.id,
        pagamento.id,
        {
          valorCentavos: centavos,
          justificativa
        }
      );

      setAberto(false);
      aoSalvar();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível registrar o estorno."
      );
    } finally {
      setSalvando(false);
      aoOcupar(false);
    }
  }

  if (despesa.cancelada) return null;

  return (
    <div className="despesa-estorno-container">
      {!aberto && (
        <button
          type="button"
          className="despesa-excluir"
          disabled={ocupado || carregando}
          onClick={() => void abrir()}
        >
          <Undo2 size={16} />
          {carregando ? "Consultando..." : "Consultar / Estornar"}
        </button>
      )}

      {aberto && (
        <form
          className="despesa-estorno-formulario"
          onSubmit={confirmar}
        >
          <div className="despesa-resumo">
            <div>
              <small>Total estornado</small>
              <strong>
                {formatarMoeda(totalEstornado)}
              </strong>
            </div>

            <div>
              <small>Disponível para estorno</small>
              <strong>
                {formatarMoeda(disponivel)}
              </strong>
            </div>
          </div>

          {disponivel > 0 ? (
            <>
              <label>
                Valor do estorno (R$) *
                <input
                  type="number"
                  min="0.01"
                  max={(disponivel / 100).toFixed(2)}
                  step="0.01"
                  required
                  disabled={ocupado}
                  value={valor}
                  onChange={e => setValor(e.target.value)}
                />
              </label>

              <button
                type="button"
                className="fornecedor-secundario"
                disabled={ocupado}
                onClick={() => setValor(
                  (disponivel / 100).toFixed(2)
                )}
              >
                Estornar valor restante
              </button>

              <label>
                Justificativa obrigatória *
                <textarea
                  required
                  rows={3}
                  maxLength={2000}
                  disabled={ocupado}
                  value={justificativa}
                  onChange={e => setJustificativa(e.target.value)}
                  placeholder="Informe o motivo do estorno..."
                />
              </label>

              <div className="despesa-aviso">
                O estorno retornará o valor ao saldo pendente.
                Nenhuma devolução bancária será realizada
                automaticamente.
              </div>
            </>
          ) : (
            <div className="despesa-aviso">
              Este pagamento já foi integralmente estornado.
            </div>
          )}

          <div className="despesa-estorno-acoes">
            <button
              type="button"
              className="fornecedor-secundario"
              disabled={ocupado}
              onClick={() => setAberto(false)}
            >
              Fechar
            </button>

            {disponivel > 0 && (
              <button
                type="submit"
                className="despesa-excluir"
                disabled={!valido || ocupado}
              >
                <Undo2 size={16} />
                {salvando ? "Estornando..." : "Confirmar estorno"}
              </button>
            )}
          </div>
        </form>
      )}

      {erro && (
        <div className="fornecedor-erro" role="alert">
          {erro}
        </div>
      )}
    </div>
  );
}
