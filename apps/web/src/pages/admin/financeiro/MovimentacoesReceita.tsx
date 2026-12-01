import { useState } from "react";
import type { FormEvent } from "react";
import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import {
  registrarRecebimentoReceita,
  registrarEstornoReceita,
  listarRecebimentosReceita,
  listarEstornosReceita,
  consultarControleEstornoReceita
} from "../../../services/recebimentosReceitas";

import {
  dataAtualBrasil,
  formasPagamento
} from "../../../types/cobranca";

import type { DadosPagamento } from "../../../types/cobranca";

import type {
  Receita,
  RecebimentoReceita,
  EstornoReceita
} from "../../../types/receita";

import { formatarMoeda } from "../../../types/licenca";

import Confirmacao from "../../../components/confirmacao/Confirmacao";
import { useConfirmacao } from "../../../components/confirmacao/useConfirmacao";

import "./Receitas.css";

interface Props {
  receita: Receita;
  modo: "receber" | "historico";
  aoFechar: () => void;
  aoAtualizar: () => void;
}

function converterValor(texto: string) {
  const normalizado = texto.trim().replace(",", ".");

  return /^\d+(\.\d{1,2})?$/.test(normalizado)
    ? Math.round(Number(normalizado) * 100)
    : NaN;
}

export default function MovimentacoesReceita({
  receita,
  modo,
  aoFechar,
  aoAtualizar
}: Props) {
  const {
    confirmacao,
    solicitarConfirmacao,
    finalizar
  } = useConfirmacao();

  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const [valor, setValor] = useState(
    (receita.saldoCentavos / 100).toFixed(2)
  );

  const [data, setData] = useState(dataAtualBrasil);
  const [forma, setForma] =
    useState<DadosPagamento["formaPagamento"]>("pix");

  const [referencia, setReferencia] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const [pagamentos, setPagamentos] =
    useState<RecebimentoReceita[]>([]);

  const [estornos, setEstornos] =
    useState<EstornoReceita[]>([]);

  const [cursorPagamentos, setCursorPagamentos] =
    useState<QueryDocumentSnapshot<DocumentData>>();

  const [cursorEstornos, setCursorEstornos] =
    useState<QueryDocumentSnapshot<DocumentData>>();

  const [maisPagamentos, setMaisPagamentos] = useState(false);
  const [maisEstornos, setMaisEstornos] = useState(false);

  const [pagamentosConsultados, setPagamentosConsultados] =
    useState(false);

  const [estornosConsultados, setEstornosConsultados] =
    useState(false);

  const [selecionado, setSelecionado] =
    useState<RecebimentoReceita>();

  const [disponivel, setDisponivel] = useState(0);
  const [valorEstorno, setValorEstorno] = useState("");
  const [justificativa, setJustificativa] = useState("");

  function mensagemErro(error: unknown) {
    setErro(error instanceof Error
      ? error.message
      : "Não foi possível concluir a operação.");
  }

  async function receber(evento: FormEvent) {
    evento.preventDefault();

    if (ocupado) return;

    const centavos = converterValor(valor);

    if (
      !Number.isSafeInteger(centavos) ||
      centavos <= 0 ||
      centavos > receita.saldoCentavos
    ) {
      setErro("Informe um valor dentro do saldo disponível.");
      return;
    }

    if (!(await solicitarConfirmacao({
      titulo: "Confirmar recebimento",
      descricao: "Deseja registrar este recebimento? O saldo pendente será atualizado automaticamente.",
      valor: formatarMoeda(centavos),
      rotuloValor: "Valor do recebimento",
      textoConfirmar: "Confirmar recebimento",
      tipo: "sucesso"
    }))) return;

    setOcupado(true);
    setErro("");

    try {
      await registrarRecebimentoReceita(receita.id, {
        valorCentavos: centavos,
        dataPagamento: data,
        formaPagamento: forma,
        referencia,
        observacoes
      });

      aoAtualizar();
    } catch (error) {
      mensagemErro(error);
    } finally {
      setOcupado(false);
    }
  }

  async function carregarPagamentos(mais = false) {
    setOcupado(true);
    setErro("");

    try {
      const resultado = await listarRecebimentosReceita(
        receita.id,
        mais ? cursorPagamentos : undefined
      );

      setPagamentos(anterior => Array.from(new Map(
        (mais
          ? [...anterior, ...resultado.registros]
          : resultado.registros
        ).map(item => [item.id, item])
      ).values()));

      setCursorPagamentos(resultado.cursor);
      setMaisPagamentos(resultado.possuiMais);
      setPagamentosConsultados(true);
    } catch (error) {
      mensagemErro(error);
    } finally {
      setOcupado(false);
    }
  }

  async function carregarEstornos(mais = false) {
    setOcupado(true);
    setErro("");

    try {
      const resultado = await listarEstornosReceita(
        receita.id,
        mais ? cursorEstornos : undefined
      );

      setEstornos(anterior => Array.from(new Map(
        (mais
          ? [...anterior, ...resultado.registros]
          : resultado.registros
        ).map(item => [item.id, item])
      ).values()));

      setCursorEstornos(resultado.cursor);
      setMaisEstornos(resultado.possuiMais);
      setEstornosConsultados(true);
    } catch (error) {
      mensagemErro(error);
    } finally {
      setOcupado(false);
    }
  }

  async function abrirEstorno(item: RecebimentoReceita) {
    setOcupado(true);
    setErro("");
    setSelecionado(undefined);

    try {
      const total = await consultarControleEstornoReceita(
        receita.id, item.id
      );

      if (
        !Number.isSafeInteger(total) ||
        total < 0 ||
        total > item.valorCentavos
      ) {
        throw new Error("Controle de estornos inconsistente.");
      }

      const restante = item.valorCentavos - total;

      setDisponivel(restante);
      setValorEstorno((restante / 100).toFixed(2));
      setJustificativa("");
      setSelecionado(item);
    } catch (error) {
      mensagemErro(error);
    } finally {
      setOcupado(false);
    }
  }

  async function estornar(evento: FormEvent) {
    evento.preventDefault();

    if (!selecionado || ocupado) return;

    const centavos = converterValor(valorEstorno);

    if (
      !Number.isSafeInteger(centavos) ||
      centavos <= 0 ||
      centavos > disponivel ||
      centavos > receita.valorPagoCentavos ||
      !justificativa.trim()
    ) {
      setErro("Informe valor e justificativa válidos.");
      return;
    }

    if (!(await solicitarConfirmacao({
      titulo: "Confirmar estorno",
      descricao: "O valor estornado retornará ao saldo pendente. O recebimento original será preservado. Esta operação não realiza devolução bancária.",
      valor: formatarMoeda(centavos),
      rotuloValor: "Valor do estorno",
      textoConfirmar: "Confirmar estorno",
      tipo: "perigo"
    }))) return;

    setOcupado(true);
    setErro("");

    try {
      await registrarEstornoReceita(
        receita.id,
        selecionado.id,
        {
          valorCentavos: centavos,
          justificativa
        }
      );

      aoAtualizar();
    } catch (error) {
      mensagemErro(error);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="receita-overlay">
      {confirmacao && (
        <Confirmacao
          {...confirmacao}
          aoConfirmar={() => finalizar(true)}
          aoCancelar={() => finalizar(false)}
        />
      )}
      <section
        className="receita-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="movimentacao-receita-titulo"
      >
        <header className="receita-modal-topo">
          <div>
            <small>LC SOLUTIONS</small>
            <h2 id="movimentacao-receita-titulo">
              {modo === "receber"
                ? "Registrar recebimento"
                : "Histórico financeiro"}
            </h2>
            <p>{receita.descricao} — {receita.nomeCliente}</p>
          </div>

          <button disabled={ocupado} onClick={aoFechar}>
            Fechar
          </button>
        </header>

        <div className="receita-modal-conteudo">
          <div className="receita-resumo-movimentacoes">
            <div>
              <small>Valor líquido</small>
              <strong>
                {formatarMoeda(receita.valorLiquidoCentavos)}
              </strong>
            </div>

            <div>
              <small>Recebido líquido</small>
              <strong>
                {formatarMoeda(receita.valorPagoCentavos)}
              </strong>
            </div>

            <div>
              <small>Saldo pendente</small>
              <strong>
                {formatarMoeda(receita.saldoCentavos)}
              </strong>
            </div>
          </div>

          {modo === "receber" && (
            <form onSubmit={receber}>
              <fieldset disabled={ocupado}>
                <legend>Dados do recebimento</legend>

                <div className="receita-grid">
                  <label>
                    Valor recebido (R$)
                    <input required inputMode="decimal"
                      value={valor}
                      onChange={e => setValor(e.target.value)}
                    />
                  </label>

                  <label>
                    Data do recebimento
                    <input required type="date"
                      max={dataAtualBrasil()}
                      value={data}
                      onChange={e => setData(e.target.value)}
                    />
                  </label>

                  <label>
                    Forma de pagamento
                    <select value={forma}
                      onChange={e => setForma(
                        e.target.value as DadosPagamento["formaPagamento"]
                      )}>
                      {Object.entries(formasPagamento).map(
                        ([id, nome]) => (
                          <option key={id} value={id}>
                            {nome}
                          </option>
                        )
                      )}
                    </select>
                  </label>

                  <label>
                    Referência
                    <input maxLength={200}
                      value={referencia}
                      onChange={e => setReferencia(e.target.value)}
                    />
                  </label>

                  <label className="receita-largura-total">
                    Observações
                    <textarea rows={3} maxLength={2000}
                      value={observacoes}
                      onChange={e => setObservacoes(e.target.value)}
                    />
                  </label>
                </div>

                <div className="receita-acoes receita-espacamento">
                  <button type="button"
                    onClick={() => setValor(
                      (receita.saldoCentavos / 100).toFixed(2)
                    )}>
                    Receber saldo integral
                  </button>

                  <button type="submit"
                    className="receita-primario">
                    Confirmar recebimento
                  </button>
                </div>
              </fieldset>
            </form>
          )}

          {modo === "historico" && (
            <>
              <div className="receita-painel-topo">
                <h3>Recebimentos registrados</h3>

                <button disabled={ocupado}
                  onClick={() => void carregarPagamentos()}>
                  Consultar recebimentos
                </button>
              </div>

              {pagamentosConsultados && !pagamentos.length && (
                <p>Nenhum recebimento registrado.</p>
              )}

              {pagamentos.map(item => (
                <article className="receita-movimento"
                  key={item.id}>
                  <strong className="receita-positivo">
                    {formatarMoeda(item.valorCentavos)}
                  </strong>

                  <p>
                    {item.dataPagamento.split("-").reverse().join("/")}
                    {" — "}
                    {formasPagamento[item.formaPagamento]}
                  </p>

                  {item.referencia && (
                    <p>Referência: {item.referencia}</p>
                  )}

                  {item.observacoes && <p>{item.observacoes}</p>}

                  <small>Registro: {item.id}</small>
                  <small>Responsável: {item.criadoPor}</small>

                  {!receita.cancelada && (
                    <div className="receita-acoes">
                      <button disabled={ocupado}
                        onClick={() => void abrirEstorno(item)}>
                        Consultar / Estornar
                      </button>
                    </div>
                  )}

                  {selecionado?.id === item.id && (
                    <form className="receita-form-estorno"
                      onSubmit={estornar}>
                      <p>
                        Disponível para estorno:{" "}
                        <strong>{formatarMoeda(disponivel)}</strong>
                      </p>

                      {disponivel > 0 ? (
                        <fieldset disabled={ocupado}>
                          <label>
                            Valor do estorno (R$)
                            <input required inputMode="decimal"
                              value={valorEstorno}
                              onChange={e => setValorEstorno(
                                e.target.value
                              )}
                            />
                          </label>

                          <label>
                            Justificativa
                            <textarea required rows={3}
                              maxLength={2000}
                              value={justificativa}
                              onChange={e => setJustificativa(
                                e.target.value
                              )}
                            />
                          </label>

                          <p className="receita-nota">
                            O estorno altera o controle financeiro.
                            Não realiza devolução bancária.
                          </p>

                          <div className="receita-acoes receita-espacamento">
                            <button type="submit"
                              className="receita-perigo">
                              Confirmar estorno
                            </button>
                          </div>
                        </fieldset>
                      ) : (
                        <p>Recebimento integralmente estornado.</p>
                      )}

                      <button type="button"
                        disabled={ocupado}
                        onClick={() => setSelecionado(undefined)}>
                        Fechar detalhes
                      </button>
                    </form>
                  )}
                </article>
              ))}

              {maisPagamentos && (
                <button disabled={ocupado}
                  onClick={() => void carregarPagamentos(true)}>
                  Carregar mais recebimentos
                </button>
              )}

              <div className="receita-painel-topo">
                <h3>Estornos registrados</h3>

                <button disabled={ocupado}
                  onClick={() => void carregarEstornos()}>
                  Consultar estornos
                </button>
              </div>

              {estornosConsultados && !estornos.length && (
                <p>Nenhum estorno registrado.</p>
              )}

              {estornos.map(item => (
                <article className="receita-movimento"
                  key={item.id}>
                  <strong className="receita-negativo">
                    - {formatarMoeda(item.valorCentavos)}
                  </strong>

                  <p>{item.justificativa}</p>
                  <small>Estorno: {item.id}</small>
                  <small>Recebimento: {item.pagamentoId}</small>
                  <small>Responsável: {item.criadoPor}</small>
                </article>
              ))}

              {maisEstornos && (
                <button disabled={ocupado}
                  onClick={() => void carregarEstornos(true)}>
                  Carregar mais estornos
                </button>
              )}
            </>
          )}
        </div>

        {erro && (
          <p className="receita-erro" role="alert">{erro}</p>
        )}

        <footer className="receita-modal-rodape">
          {ocupado && <span>Processando...</span>}
          <button disabled={ocupado} onClick={aoFechar}>
            Fechar
          </button>
        </footer>
      </section>
    </div>
  );
}
