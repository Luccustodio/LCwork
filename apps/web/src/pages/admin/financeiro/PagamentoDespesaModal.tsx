import { useState } from "react";
import type { FormEvent } from "react";
import { Wallet, X } from "lucide-react";

import {
  dataAtualBrasil,
  formasPagamento
} from "../../../types/cobranca";

import type {
  FormaPagamento
} from "../../../types/cobranca";

import {
  responsaveisDespesa
} from "../../../types/despesa";

import type { Despesa } from "../../../types/despesa";

import { formatarMoeda } from "../../../types/licenca";

import {
  registrarPagamentoDespesa
} from "../../../services/pagamentosDespesas";

interface Props {
  despesa: Despesa;
  aoFechar: () => void;
  aoSalvar: () => void;
}

export default function PagamentoDespesaModal({
  despesa,
  aoFechar,
  aoSalvar
}: Props) {
  const [valor, setValor] = useState(
    (despesa.saldoCentavos / 100).toFixed(2)
  );

  const [data, setData] = useState(dataAtualBrasil());
  const [forma, setForma] = useState<FormaPagamento>("pix");
  const [referencia, setReferencia] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const centavos = Math.round(Number(valor) * 100);

  const valorValido =
    /^\d+(\.\d{1,2})?$/.test(valor) &&
    Number.isSafeInteger(centavos) &&
    centavos > 0 &&
    centavos <= despesa.saldoCentavos;

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando || !valorValido) return;

    setSalvando(true);
    setErro("");

    try {
      await registrarPagamentoDespesa(despesa.id, {
        valorCentavos: centavos,
        dataPagamento: data,
        formaPagamento: forma,
        referencia,
        observacoes
      });

      aoSalvar();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível registrar o pagamento."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="fornecedor-overlay">
      <form
        className="fornecedor-modal despesa-modal despesa-pagamento-modal"
        onSubmit={confirmar}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pagamento-despesa-titulo"
      >
        <header className="fornecedor-modal-header">
          <div>
            <h2 id="pagamento-despesa-titulo">
              Registrar pagamento
            </h2>
            <p>{despesa.descricao}</p>
          </div>

          <button
            type="button"
            className="fornecedor-fechar"
            disabled={salvando}
            onClick={aoFechar}
            aria-label="Fechar"
          >
            <X size={22} />
          </button>
        </header>

        <div className="fornecedor-scroll">
          <fieldset
            className="fornecedor-form-body"
            disabled={salvando}
          >
            <div className="despesa-resumo despesa-pagamento-resumo">
              <div>
                <small>Valor da despesa</small>
                <strong>
                  {formatarMoeda(despesa.valorCentavos)}
                </strong>
              </div>

              <div>
                <small>Total pago</small>
                <strong>
                  {formatarMoeda(despesa.valorPagoCentavos)}
                </strong>
              </div>

              <div>
                <small>Saldo pendente</small>
                <strong>
                  {formatarMoeda(despesa.saldoCentavos)}
                </strong>
              </div>
            </div>

            <div className="despesa-aviso">
              <strong>
                Responsável: {
                  responsaveisDespesa[despesa.responsavelPagamento]
                }
              </strong>

              <p>
                {despesa.responsavelPagamento === "cliente"
                  ? "Este registro confirma um pagamento realizado pelo cliente e não movimenta o caixa da LC Solutions."
                  : "Este registro será considerado uma saída financeira da LC Solutions."}
              </p>
            </div>

            <label>
              Valor do pagamento (R$) *
              <input
                type="number"
                min="0.01"
                max={(despesa.saldoCentavos / 100).toFixed(2)}
                step="0.01"
                required
                value={valor}
                onChange={e => setValor(e.target.value)}
              />
            </label>

            <button
              type="button"
              className="fornecedor-secundario"
              onClick={() => setValor(
                (despesa.saldoCentavos / 100).toFixed(2)
              )}
            >
              Quitar saldo restante
            </button>

            <label>
              Data do pagamento *
              <input
                type="date"
                required
                max={dataAtualBrasil()}
                value={data}
                onChange={e => setData(e.target.value)}
              />
            </label>

            <label>
              Forma de pagamento *
              <select
                value={forma}
                onChange={e => setForma(
                  e.target.value as FormaPagamento
                )}
              >
                {Object.entries(formasPagamento).map(
                  ([id, titulo]) => (
                    <option key={id} value={id}>
                      {titulo}
                    </option>
                  )
                )}
              </select>
            </label>

            <label>
              Referência
              <input
                maxLength={200}
                value={referencia}
                onChange={e => setReferencia(e.target.value)}
                placeholder="Identificação do comprovante"
              />
            </label>

            <label>
              Observações
              <textarea
                rows={3}
                maxLength={2000}
                value={observacoes}
                onChange={e => setObservacoes(e.target.value)}
              />
            </label>

            {valorValido && (
              <div className="despesa-resumo">
                <div>
                  <small>Saldo após pagamento</small>
                  <strong>
                    {formatarMoeda(
                      despesa.saldoCentavos - centavos
                    )}
                  </strong>
                </div>

                <div>
                  <small>Situação do pagamento</small>
                  <strong>
                    {centavos === despesa.saldoCentavos
                      ? "Quitação integral"
                      : "Pagamento parcial"}
                  </strong>
                </div>
              </div>
            )}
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
            disabled={salvando}
            onClick={aoFechar}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="fornecedor-primario"
            disabled={salvando || !valorValido}
          >
            <Wallet size={17} />
            {salvando ? "Registrando..." : "Registrar pagamento"}
          </button>
        </footer>
      </form>
    </div>
  );
}
