import {
  consultarResumoFinanceiroDespesa
} from "../../../services/pagamentosDespesas";

import type {
  ResumoFinanceiroDespesa
} from "../../../services/pagamentosDespesas";

import { situacoesPagamentoDespesa } from "../../../types/despesa";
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
  PagamentoDespesaDetalhado
} from "../../../types/despesa";

import { formasPagamento } from "../../../types/cobranca";
import { formatarMoeda } from "../../../types/licenca";

import {
  listarPagamentosDetalhadosDespesa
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
  const [pagamentos, setPagamentos] = useState<PagamentoDespesaDetalhado[]>([]);
  const [cursor, setCursor] = useState<
    QueryDocumentSnapshot<DocumentData> | undefined
  >();

  const [possuiMais, setPossuiMais] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const [resumo, setResumo] =
    useState<ResumoFinanceiroDespesa | null>(null);

  const [erroResumo, setErroResumo] = useState("");
  const [tentativaResumo, setTentativaResumo] = useState(0);

  useEffect(() => {
    let cancelado = false;

    consultarResumoFinanceiroDespesa(despesa.id)
      .then(resultado => {
        if (!cancelado) {
          setResumo(resultado);
          setErroResumo("");
        }
      })
      .catch(error => {
        if (!cancelado) {
          setResumo(null);
          setErroResumo(
            error instanceof Error
              ? error.message
              : "Não foi possível consultar o resumo."
          );
        }
      });

    return () => {
      cancelado = true;
    };
  }, [despesa.id, tentativaResumo]);

  function tentarResumoNovamente() {
    setResumo(null);
    setErroResumo("");
    setTentativaResumo(anterior => anterior + 1);
  }

  const percentualQuitado = resumo &&
    resumo.valorDespesaCentavos > 0
      ? Math.min(
          100,
          Math.max(
            0,
            resumo.totalLiquidoCentavos /
              resumo.valorDespesaCentavos * 100
          )
        )
      : 0;

  useEffect(() => {
    let cancelado = false;

    listarPagamentosDetalhadosDespesa(despesa.id)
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
      const resultado = await listarPagamentosDetalhadosDespesa(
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

            {resumo ? (
              <div className="despesa-resumo-acumulado">
                <div className="despesa-resumo-grid">
                  <div>
                    <small>Valor da despesa</small>
                    <strong>
                      {formatarMoeda(resumo.valorDespesaCentavos)}
                    </strong>
                  </div>

                  <div>
                    <small>Total de pagamentos</small>
                    <strong>
                      {formatarMoeda(resumo.totalPagamentosCentavos)}
                    </strong>
                  </div>

                  <div className="pagamento-valor-estornado">
                    <small>Total de estornos</small>
                    <strong>
                      {formatarMoeda(resumo.totalEstornosCentavos)}
                    </strong>
                  </div>

                  <div className="pagamento-valor-liquido">
                    <small>Total pago líquido</small>
                    <strong>
                      {formatarMoeda(resumo.totalLiquidoCentavos)}
                    </strong>
                  </div>
                </div>

                {resumo.cancelada ? (
                  <div className="despesa-aviso">
                    Despesa cancelada. O histórico financeiro
                    permanece disponível para auditoria.
                  </div>
                ) : (
                  <>
                    <div className="despesa-quitacao-cabecalho">
                      <span>Saldo pendente</span>
                      <strong>
                        {formatarMoeda(resumo.saldoCentavos)}
                      </strong>
                    </div>

                    <progress
                      className="despesa-quitacao-barra"
                      value={percentualQuitado}
                      max={100}
                      aria-label="Percentual quitado"
                    />

                    <small>
                      {percentualQuitado.toFixed(1)}% quitado
                    </small>
                  </>
                )}

                <small>
                  Totais de todo o histórico, independentemente
                  da quantidade de registros carregados.
                </small>
              </div>
            ) : erroResumo ? (
              <div className="despesa-aviso" role="alert">
                <p>{erroResumo}</p>
                <button
                  type="button"
                  className="fornecedor-secundario"
                  disabled={ocupado}
                  onClick={tentarResumoNovamente}
                >
                  Tentar novamente
                </button>
              </div>
            ) : (
              <p>Consultando resumo financeiro...</p>
            )}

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

                  <span className={
                    "despesa-status pagamento-" + item.situacao
                  }>
                    {situacoesPagamentoDespesa[item.situacao]}
                  </span>
                </div>

                <div className="pagamento-valores-individuais">
                  <div>
                    <small>Valor original</small>
                    <strong>
                      {formatarMoeda(item.valorCentavos)}
                    </strong>
                  </div>

                  <div className="pagamento-valor-estornado">
                    <small>Valor estornado</small>
                    <strong>
                      {item.totalEstornadoCentavos === null
                        ? "Indisponível"
                        : formatarMoeda(item.totalEstornadoCentavos)}
                    </strong>
                  </div>

                  <div className="pagamento-valor-liquido">
                    <small>Valor líquido</small>
                    <strong>
                      {item.valorLiquidoCentavos === null
                        ? "Indisponível"
                        : formatarMoeda(item.valorLiquidoCentavos)}
                    </strong>
                  </div>
                </div>

                {item.situacao === "indisponivel" && (
                  <div className="despesa-aviso">
                    Não foi possível confirmar os valores deste
                    pagamento. Reabra o histórico para tentar novamente.
                  </div>
                )}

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

                {!despesa.cancelada &&
                  item.valorLiquidoCentavos !== null &&
                  item.valorLiquidoCentavos > 0 && (
                    <EstornoDespesaFormulario
                      despesa={despesa}
                      pagamento={item}
                      ocupado={ocupado}
                      aoOcupar={setOcupado}
                      aoSalvar={aoAtualizar}
                    />
                  )}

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
