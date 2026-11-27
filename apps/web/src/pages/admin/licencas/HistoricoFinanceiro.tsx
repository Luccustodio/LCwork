import { useEffect, useState } from "react";
import { Undo2, ArrowDownLeft } from "lucide-react";

import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import type {
  Cobranca,
  Pagamento,
  Estorno
} from "../../../types/cobranca";

import { formasPagamento } from "../../../types/cobranca";
import { formatarMoeda } from "../../../types/licenca";

import { listarPagamentos } from "../../../services/cobrancas";

import {
  listarEstornos,
  registrarEstorno,
  consultarControleEstorno
} from "../../../services/estornos";

type Props = {
  cobranca: Cobranca;
  aoAtualizar: () => Promise<void>;
  aoOcupar: (ocupado: boolean) => void;
};

type Cursor = QueryDocumentSnapshot<DocumentData> | undefined;

function mensagemErro(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Não foi possível concluir a operação.";
}

export default function HistoricoFinanceiro({
  cobranca,
  aoAtualizar,
  aoOcupar
}: Props) {
  const empresaCodigo = cobranca.empresaCodigo;
  const cobrancaId = cobranca.id;

  const [aba, setAba] = useState<"pagamentos" | "estornos">("pagamentos");
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [estornos, setEstornos] = useState<Estorno[]>([]);
  const [cursorPagamento, setCursorPagamento] = useState<Cursor>();
  const [cursorEstorno, setCursorEstorno] = useState<Cursor>();
  const [maisPagamentos, setMaisPagamentos] = useState(false);
  const [maisEstornos, setMaisEstornos] = useState(false);
  const [estornosCarregados, setEstornosCarregados] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const [selecionado, setSelecionado] = useState<Pagamento | null>(null);
  const [disponivel, setDisponivel] = useState(0);
  const [valor, setValor] = useState("");
  const [justificativa, setJustificativa] = useState("");

  const [controles, setControles] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelado = false;

    async function iniciar() {
      try {
        const resultado = await listarPagamentos(
          empresaCodigo,
          cobrancaId
        );

        if (!cancelado) {
          setPagamentos(resultado.pagamentos);
          setCursorPagamento(resultado.cursor);
          setMaisPagamentos(resultado.possuiMais);
        }
      } catch (error) {
        if (!cancelado) setErro(mensagemErro(error));
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }

    void iniciar();

    return () => {
      cancelado = true;
    };
  }, [empresaCodigo, cobrancaId]);

  async function carregarPagamentos(mais = false) {
    if (mais && !cursorPagamento) return;

    setCarregando(true);
    setErro("");
    aoOcupar(true);

    try {
      const resultado = await listarPagamentos(
        empresaCodigo,
        cobrancaId,
        mais ? cursorPagamento : undefined
      );

      setPagamentos(anterior => mais
        ? [
            ...anterior,
            ...resultado.pagamentos.filter(
              item => !anterior.some(p => p.id === item.id)
            )
          ]
        : resultado.pagamentos
      );

      setCursorPagamento(resultado.cursor);
      setMaisPagamentos(resultado.possuiMais);
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setCarregando(false);
      aoOcupar(false);
    }
  }

  async function carregarEstornos(mais = false) {
    if (mais && !cursorEstorno) return;

    setCarregando(true);
    setErro("");
    aoOcupar(true);

    try {
      const resultado = await listarEstornos(
        empresaCodigo,
        cobrancaId,
        mais ? cursorEstorno : undefined
      );

      setEstornos(anterior => mais
        ? [
            ...anterior,
            ...resultado.estornos.filter(
              item => !anterior.some(e => e.id === item.id)
            )
          ]
        : resultado.estornos
      );

      setCursorEstorno(resultado.cursor);
      setMaisEstornos(resultado.possuiMais);
      setEstornosCarregados(true);
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setCarregando(false);
      aoOcupar(false);
    }
  }

  async function abrirEstorno(pagamento: Pagamento) {
    setCarregando(true);
    setErro("");
    setMensagem("");
    aoOcupar(true);

    try {
      const total = await consultarControleEstorno(
        empresaCodigo,
        cobrancaId,
        pagamento.id
      );

      setControles(anterior => ({
        ...anterior,
        [pagamento.id]: total
      }));

      const restante = pagamento.valorCentavos - total;

      if (restante <= 0) {
        throw new Error("Este pagamento já foi integralmente estornado.");
      }

      setDisponivel(restante);
      setValor((restante / 100).toFixed(2));
      setJustificativa("");
      setSelecionado(pagamento);
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setCarregando(false);
      aoOcupar(false);
    }
  }

  const valorCentavos = Math.round(Number(valor) * 100);

  const valorValido =
    valor.trim() !== "" &&
    Number.isSafeInteger(valorCentavos) &&
    valorCentavos > 0 &&
    valorCentavos <= disponivel &&
    valorCentavos <= cobranca.valorPagoCentavos;

  async function confirmarEstorno() {
    if (!selecionado || salvando) return;

    if (!valorValido || !justificativa.trim()) {
      setErro("Informe um valor válido e uma justificativa.");
      return;
    }

    setSalvando(true);
    setErro("");
    setMensagem("");
    aoOcupar(true);

    try {
      await registrarEstorno(
        empresaCodigo,
        cobrancaId,
        selecionado.id,
        {
          valorCentavos,
          justificativa
        }
      );

      const pagamentoId = selecionado.id;
      const novoTotal =
        selecionado.valorCentavos - disponivel + valorCentavos;

      setControles(anterior => ({
        ...anterior,
        [pagamentoId]: novoTotal
      }));

      setSelecionado(null);
      setEstornosCarregados(false);
      setEstornos([]);
      setCursorEstorno(undefined);
      setMaisEstornos(false);
      setMensagem("Estorno registrado com sucesso.");

      try {
        await aoAtualizar();
      } catch {
        setErro(
          "Estorno registrado. Não foi possível atualizar os indicadores."
        );
      }
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setSalvando(false);
      aoOcupar(false);
    }
  }

  const ocupado = carregando || salvando;

  return (
    <div className="financeiro-historico">
      <h3>{cobranca.descricao}</h3>

      {cobranca.cancelada && (
        <div className="empresa-info">
          Cancelada: {cobranca.motivoCancelamento}
        </div>
      )}

      <div className="financeiro-resumo-historico">
        <div>
          <small>Recebimento líquido</small>
          <strong>{formatarMoeda(cobranca.valorPagoCentavos)}</strong>
        </div>
        <div>
          <small>Saldo a receber</small>
          <strong>
            {formatarMoeda(cobranca.cancelada ? 0 : cobranca.saldoCentavos)}
          </strong>
        </div>
      </div>

      {erro && <div className="empresa-erro">{erro}</div>}
      {mensagem && <div className="empresa-sucesso">{mensagem}</div>}

      {selecionado ? (
        <fieldset disabled={salvando} className="financeiro-fieldset">
          <h3>Estornar pagamento</h3>

          <div className="empresa-info">
            Pagamento original: {formatarMoeda(selecionado.valorCentavos)}
            <br />
            Disponível para estorno: {formatarMoeda(disponivel)}
          </div>

          <div className="empresa-form-grid">
            <label>
              Valor do estorno (R$)
              <input
                type="number"
                min="0.01"
                max={disponivel / 100}
                step="0.01"
                value={valor}
                onChange={e => setValor(e.target.value)}
              />
            </label>

            <label className="empresa-full">
              Justificativa obrigatória
              <textarea
                maxLength={2000}
                value={justificativa}
                onChange={e => setJustificativa(e.target.value)}
              />
            </label>
          </div>

          {valorValido && (
            <div className="empresa-info">
              Novo saldo: {formatarMoeda(
                cobranca.saldoCentavos + valorCentavos
              )}
            </div>
          )}

          <small className="financeiro-aviso">
            O pagamento original será preservado.
            Esta operação não realiza devolução bancária automática.
          </small>

          <div className="financeiro-acoes">
            <button
              type="button"
              disabled={salvando}
              onClick={() => {
                setSelecionado(null);
                setErro("");
              }}
            >
              Voltar
            </button>

            <button
              type="button"
              className="financeiro-perigo"
              disabled={salvando || !valorValido || !justificativa.trim()}
              onClick={() => void confirmarEstorno()}
            >
              {salvando ? "Registrando..." : "Confirmar estorno"}
            </button>
          </div>
        </fieldset>
      ) : (
        <>
          <div className="empresa-form-tabs">
            <button
              type="button"
              disabled={ocupado}
              className={aba === "pagamentos" ? "active" : ""}
              onClick={() => {
                setAba("pagamentos");
                setErro("");
              }}
            >
              Pagamentos
            </button>

            <button
              type="button"
              disabled={ocupado}
              className={aba === "estornos" ? "active" : ""}
              onClick={() => {
                setAba("estornos");
                setErro("");
                if (!estornosCarregados) void carregarEstornos();
              }}
            >
              Estornos
            </button>
          </div>

          {carregando && <p>Consultando registros...</p>}

          {aba === "pagamentos" && (
            <>
              {!carregando && !erro && pagamentos.length === 0 && (
                <p>Nenhum pagamento registrado.</p>
              )}

              {pagamentos.map(item => {
                const totalEstornado = controles[item.id];
                const integral = totalEstornado !== undefined &&
                  totalEstornado >= item.valorCentavos;

                return (
                  <div className="financeiro-pagamento" key={item.id}>
                    <div className="financeiro-movimento-titulo">
                      <ArrowDownLeft size={18} />
                      <strong>{formatarMoeda(item.valorCentavos)}</strong>
                    </div>

                    <span>
                      {item.dataPagamento.split("-").reverse().join("/")}
                      {" - "}{formasPagamento[item.formaPagamento]}
                    </span>

                    <small>Referência: {item.referencia || "Não informada"}</small>
                    <small>{item.observacoes}</small>
                    <small>ID: {item.id}</small>

                    {totalEstornado !== undefined && (
                      <small>
                        Total estornado: {formatarMoeda(totalEstornado)}
                      </small>
                    )}

                    {integral && (
                      <span className="financeiro-estorno-texto">
                        Integralmente estornado
                      </span>
                    )}

                    {!integral && !cobranca.cancelada &&
                      cobranca.valorPagoCentavos > 0 && (
                      <div className="financeiro-acoes">
                        <button
                          type="button"
                          className="financeiro-perigo"
                          disabled={ocupado}
                          onClick={() => void abrirEstorno(item)}
                        >
                          <Undo2 size={15} /> Estornar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {maisPagamentos && (
                <button
                  type="button"
                  className="empresa-secondary-button"
                  disabled={ocupado}
                  onClick={() => void carregarPagamentos(true)}
                >
                  Carregar mais pagamentos
                </button>
              )}
            </>
          )}

          {aba === "estornos" && (
            <>
              {!carregando && !erro && estornos.length === 0 && (
                <p>Nenhum estorno registrado.</p>
              )}

              {estornos.map(item => (
                <div className="financeiro-pagamento" key={item.id}>
                  <div className="financeiro-movimento-titulo financeiro-estorno-texto">
                    <Undo2 size={18} />
                    <strong>- {formatarMoeda(item.valorCentavos)}</strong>
                  </div>

                  <small>
                    {item.criadoEm.toDate().toLocaleString("pt-BR", {
                      timeZone: "America/Sao_Paulo"
                    })}
                  </small>

                  <span>Justificativa: {item.justificativa}</span>
                  <small>Pagamento: {item.pagamentoId}</small>
                  <small>Responsável: {item.criadoPor}</small>
                </div>
              ))}

              {maisEstornos && (
                <button
                  type="button"
                  className="empresa-secondary-button"
                  disabled={ocupado}
                  onClick={() => void carregarEstornos(true)}
                >
                  Carregar mais estornos
                </button>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
