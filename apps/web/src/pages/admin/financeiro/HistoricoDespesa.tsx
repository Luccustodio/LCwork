import HistoricoEstornosDespesa from "./HistoricoEstornosDespesa";
import EstornoDespesaFormulario from "./EstornoDespesaFormulario";
import { useEffect, useState } from "react";
import { History, X, ChevronDown } from "lucide-react";

import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import type {
  Despesa,
  PagamentoDespesa
} from "../../../types/despesa";

import { formasPagamento } from "../../../types/cobranca";
import { formatarMoeda } from "../../../types/licenca";

import {
  listarPagamentosDespesa
} from "../../../services/pagamentosDespesas";

interface Props {
  despesa: Despesa;
  aoFechar: () => void;
  aoAtualizar: () => void;
}

export default function HistoricoDespesa({
  despesa,
  aoFechar,
  aoAtualizar
}: Props) {
  const [pagamentos, setPagamentos] = useState<PagamentoDespesa[]>([]);
  const [cursor, setCursor] = useState<
    QueryDocumentSnapshot<DocumentData> | undefined
  >();

  const [possuiMais, setPossuiMais] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let cancelado = false;

    listarPagamentosDespesa(despesa.id)
      .then(resultado => {
        if (cancelado) return;

        setPagamentos(resultado.pagamentos);
        setCursor(resultado.cursor);
        setPossuiMais(resultado.possuiMais);
      })
      .catch(error => {
        if (!cancelado) {
          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível consultar os pagamentos."
          );
        }
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [despesa.id]);

  async function carregarMais() {
    if (carregando || !possuiMais || !cursor) return;

    setCarregando(true);
    setErro("");

    try {
      const resultado = await listarPagamentosDespesa(
        despesa.id,
        cursor
      );

      setPagamentos(anteriores => {
        const registros = new Map(
          anteriores.map(item => [item.id, item])
        );

        resultado.pagamentos.forEach(item => {
          registros.set(item.id, item);
        });

        return Array.from(registros.values());
      });

      setCursor(resultado.cursor);
      setPossuiMais(resultado.possuiMais);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar mais pagamentos."
      );
    } finally {
      setCarregando(false);
    }
  }

  function formatarData(data: string) {
    return data.split("-").reverse().join("/");
  }

  return (
    <div className="fornecedor-overlay">
      <section
        className="fornecedor-modal despesa-historico-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="historico-despesa-titulo"
      >
        <header className="fornecedor-modal-header">
          <div>
            <h2 id="historico-despesa-titulo">
              Histórico de pagamentos
            </h2>
            <p>{despesa.descricao}</p>
          </div>

          <button
            type="button"
            className="fornecedor-fechar"
            disabled={ocupado}
            onClick={aoFechar}
            aria-label="Fechar"
          >
            <X size={22} />
          </button>
        </header>

        <div className="fornecedor-scroll">
          <div className="despesa-historico-conteudo">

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

            {despesa.responsavelPagamento === "cliente" && (
              <div className="despesa-aviso">
                Pagamentos de responsabilidade do cliente.
                Estes valores não compõem o caixa da LC Solutions.
              </div>
            )}

            <h3>Pagamentos registrados</h3>

            {carregando && pagamentos.length === 0 && (
              <p>Carregando pagamentos...</p>
            )}

            {!carregando && !erro && pagamentos.length === 0 && (
              <div className="fg-vazio">
                <History size={30} />
                <p>Nenhum pagamento registrado.</p>
              </div>
            )}

            {pagamentos.map(item => (
              <article
                className="despesa-historico-item"
                key={item.id}
              >
                <div className="despesa-historico-topo">
                  <div>
                    <small>Pagamento registrado</small>
                    <strong>
                      {formatarMoeda(item.valorCentavos)}
                    </strong>
                  </div>

                  <span className="despesa-status paga">
                    Registrado
                  </span>
                </div>

                <div className="despesa-historico-dados">
                  <div>
                    <small>Data do pagamento</small>
                    <span>
                      {formatarData(item.dataPagamento)}
                    </span>
                  </div>

                  <div>
                    <small>Forma de pagamento</small>
                    <span>
                      {formasPagamento[item.formaPagamento]}
                    </span>
                  </div>

                  <div>
                    <small>Referência</small>
                    <span>{item.referencia || "—"}</span>
                  </div>

                  <div>
                    <small>Registrado em</small>
                    <span>
                      {item.criadoEm.toDate().toLocaleString(
                        "pt-BR",
                        { timeZone: "America/Sao_Paulo" }
                      )}
                    </span>
                  </div>
                </div>

                {item.observacoes && (
                  <div className="despesa-historico-observacoes">
                    <small>Observações</small>
                    <p>{item.observacoes}</p>
                  </div>
                )}

                <div className="despesa-historico-auditoria">
                  <small>Identificador do pagamento: {item.id}</small>
                  <small>Registrado por: {item.criadoPor}</small>
                </div>

                <EstornoDespesaFormulario
                  despesa={despesa}
                  pagamento={item}
                  ocupado={ocupado}
                  aoOcupar={setOcupado}
                  aoSalvar={aoAtualizar}
                />

              </article>
            ))}

            {possuiMais && (
              <button
                type="button"
                className="fornecedor-secundario"
                disabled={carregando || ocupado}
                onClick={() => void carregarMais()}
              >
                <ChevronDown size={16} />
                {carregando ? "Carregando..." : "Carregar mais"}
              </button>
            )}

            <HistoricoEstornosDespesa
              despesaId={despesa.id}
            />

          </div>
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
            disabled={ocupado}
            onClick={aoFechar}
          >
            Fechar
          </button>
        </footer>
      </section>
    </div>
  );
}
