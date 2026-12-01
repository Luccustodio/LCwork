import FiltroPeriodo from "../../../components/financeiro/FiltroPeriodo";

import {
  periodoFinanceiroInicial,
  validarIntervaloFinanceiro
} from "../../../utils/periodoFinanceiro";

import type {
  PeriodoFinanceiro
} from "../../../utils/periodoFinanceiro";

import { calcularMensalidade } from "../../../services/calculoMensalidade";
import HistoricoFinanceiro from "./HistoricoFinanceiro";
import { useState } from "react";
import type { FormEvent } from "react";
import { Plus, RefreshCw, Wallet, X, Trash2 } from "lucide-react";

import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import type { Licenca } from "../../../types/licenca";
import { formatarMoeda } from "../../../types/licenca";

import {
  dataAtualBrasil,
  calcularVencimento,
  obterStatusCobranca,
  statusCobranca,
  tiposCobranca,
  formasPagamento
} from "../../../types/cobranca";

import type {
  Cobranca,
  DadosCobranca,
  DadosPagamento,
  TipoCobranca,
  FormaPagamento
} from "../../../types/cobranca";

import {
  listarCobrancas,
  criarCobranca,
  registrarPagamento,
  excluirCobranca
} from "../../../services/cobrancas";

import "./Financeiro.css";

type Modal = "cobranca" | "pagamento" | "historico" | "cancelamento";

function mensagemErro(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Não foi possível concluir a operação.";
}

function dataFormatada(data: string) {
  return data.split("-").reverse().join("/");
}

function aplicarMensalidade(
  dados: DadosCobranca,
  licenca: Licenca
): DadosCobranca {
  if (dados.tipo !== "mensalidade") return dados;

  const resumo = calcularMensalidade(
    licenca,
    dados.vencimento
  );

  return {
    ...dados,
    valorOriginalCentavos: resumo.valorOriginalCentavos,
    descontoCentavos: resumo.descontoCentavos
  };
}

function dadosIniciais(licenca: Licenca): DadosCobranca {
  const competencia = dataAtualBrasil().slice(0, 7);

  return aplicarMensalidade({
    empresaCodigo: licenca.empresaCodigo,
    tipo: "mensalidade",
    competencia,
    descricao: "Mensalidade " + competencia,
    vencimento: calcularVencimento(
      competencia,
      licenca.financeiro.diaVencimento
    ),
    valorOriginalCentavos: 0,
    descontoCentavos: 0,
    observacoes: ""
  }, licenca);
}

export default function Financeiro({ licenca }: { licenca: Licenca }) {
  const empresaCodigo = licenca.empresaCodigo;

  const [cobrancas, setCobrancas] = useState<Cobranca[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [erroModal, setErroModal] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [filtro, setFiltro] = useState("todos");

  const [cursor, setCursor] = useState<
    QueryDocumentSnapshot<DocumentData> | undefined
  >();

  const [possuiMais, setPossuiMais] = useState(false);

  const [modal, setModal] = useState<Modal | null>(null);
  const [selecionada, setSelecionada] = useState<Cobranca | null>(null);
  const [dados, setDados] = useState(() => dadosIniciais(licenca));
  const [motivo, setMotivo] = useState("");

  const [pagamento, setPagamento] = useState<DadosPagamento>({
    valorCentavos: 0,
    dataPagamento: dataAtualBrasil(),
    formaPagamento: "pix",
    referencia: "",
    observacoes: ""
  });

  const [carregandoHistorico, setCarregandoHistorico] = useState(false);


  const [periodo, setPeriodo] = useState(
    periodoFinanceiroInicial
  );

  function alterarPeriodo(valor: PeriodoFinanceiro) {
    setPeriodo(valor);
    setCobrancas([]);
    setCursor(undefined);
    setPossuiMais(false);
    setErro("");

  }

  async function carregar(mais = false) {
    if (!validarIntervaloFinanceiro(periodo)) return;
    if (mais && !cursor) return;

    setCarregando(true);
    setErro("");

    try {
      const resultado = await listarCobrancas(
        empresaCodigo,
        mais ? cursor : undefined,
        periodo
      );

      setCobrancas(anterior => mais
        ? [
            ...anterior,
            ...resultado.cobrancas.filter(
              item => !anterior.some(c => c.id === item.id)
            )
          ]
        : resultado.cobrancas
      );

      setCursor(resultado.cursor);
      setPossuiMais(resultado.possuiMais);
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setCarregando(false);
    }
  }

  function abrirCobranca() {
    setDados(dadosIniciais(licenca));
    setErroModal("");
    setModal("cobranca");
  }

  function abrirPagamento(cobranca: Cobranca) {
    setSelecionada(cobranca);
    setPagamento({
      valorCentavos: cobranca.saldoCentavos,
      dataPagamento: dataAtualBrasil(),
      formaPagamento: "pix",
      referencia: "",
      observacoes: ""
    });
    setErroModal("");
    setModal("pagamento");
  }

  function abrirCancelamento(cobranca: Cobranca) {
    setSelecionada(cobranca);
    setMotivo("");
    setErroModal("");
    setModal("cancelamento");
  }

  function abrirHistorico(cobranca: Cobranca) {
    setSelecionada(cobranca);
    setErroModal("");
    setModal("historico");
  }

  async function atualizarHistorico() {
    if (!selecionada) return;

    const resultado = await listarCobrancas(empresaCodigo);

    setCobrancas(resultado.cobrancas);
    setCursor(resultado.cursor);
    setPossuiMais(resultado.possuiMais);

    const atualizada = resultado.cobrancas.find(
      item => item.id === selecionada.id
    );

    if (atualizada) {
      setSelecionada(atualizada);
    } else {
      setModal(null);
    }
  }
  function alterarTipo(tipo: TipoCobranca) {
    setDados(anterior => aplicarMensalidade({
      ...anterior,
      tipo,
      descricao: tipo === "mensalidade"
        ? "Mensalidade " + anterior.competencia
        : tiposCobranca[tipo],
      valorOriginalCentavos: tipo === "implantacao"
        ? licenca.financeiro.implantacaoCentavos
        : 0,
      descontoCentavos: 0
    }, licenca));
  }

  function alterarCompetencia(competencia: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(competencia)) {
      return;
    }

    setDados(anterior => aplicarMensalidade({
      ...anterior,
      competencia,
      descricao: anterior.tipo === "mensalidade"
        ? "Mensalidade " + competencia
        : anterior.descricao,
      vencimento: calcularVencimento(
        competencia,
        licenca.financeiro.diaVencimento
      )
    }, licenca));
  }

  function alterarVencimento(vencimento: string) {
    setDados(anterior => aplicarMensalidade({
      ...anterior,
      vencimento
    }, licenca));
  }

  const resumoMensalidade = dados.tipo === "mensalidade"
    ? calcularMensalidade(licenca, dados.vencimento)
    : null;

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando) return;

    setSalvando(true);
    setErroModal("");
    setMensagem("");

    try {
      if (modal === "cobranca") {
        await criarCobranca(dados);
        setMensagem("Cobrança criada com sucesso.");
      } else if (modal === "pagamento" && selecionada) {
        await registrarPagamento(
          empresaCodigo,
          selecionada.id,
          pagamento
        );
        setMensagem("Pagamento registrado com sucesso.");
      } else if (modal === "cancelamento" && selecionada) {
        await excluirCobranca(
          empresaCodigo,
          selecionada.id,
          motivo,
          selecionada.valorPagoCentavos
        );
        setMensagem("Cobrança excluída com sucesso.");
      } else {
        throw new Error("Operação inválida.");
      }

      setModal(null);
      await carregar();
    } catch (error) {
      setErroModal(mensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  const validas = cobrancas.filter(c => !c.cancelada);

  const total = validas.reduce(
    (soma, c) => soma + c.valorLiquidoCentavos, 0
  );

  const recebido = validas.reduce(
    (soma, c) => soma + c.valorPagoCentavos, 0
  );

  const saldo = validas.reduce(
    (soma, c) => soma + c.saldoCentavos, 0
  );

  const atraso = validas
    .filter(c => obterStatusCobranca(c) === "atrasada")
    .reduce((soma, c) => soma + c.saldoCentavos, 0);

  const filtradas = cobrancas.filter(c =>
    (filtro === "todos" && !c.cancelada) || obterStatusCobranca(c) === filtro
  );

  const indicadores = [
    ["Total lançado", total],
    ["Total recebido", recebido],
    ["A receber", saldo],
    ["Em atraso", atraso]
  ] as const;

  return (
    <section className="licenca-painel financeiro-painel">
      <FiltroPeriodo
        periodo={periodo}
        aoAlterar={alterarPeriodo}
        aoConsultar={() => void carregar()}
        ocupado={carregando}
      />


      <div className="licenca-cabecalho">
        <div>
          <h2>Controle financeiro</h2>
          <small>Cobranças e recebimentos da empresa</small>
        </div>
      </div>

      {erro && <div className="empresa-erro">{erro}</div>}
      {mensagem && <div className="empresa-sucesso">{mensagem}</div>}

      <div className="licenca-indicadores">
        {indicadores.map(([titulo, valor]) => (
          <div className="licenca-indicador" key={titulo}>
            <Wallet size={20} />
            <small>{titulo}</small>
            <strong>{formatarMoeda(valor)}</strong>
          </div>
        ))}
      </div>

      <small className="financeiro-aviso">
        Indicadores referentes às cobranças carregadas.
        Cancelamentos não compõem os totais.
      </small>

      <div className="financeiro-barra">
        <select
          value={filtro}
          onChange={e => setFiltro(e.target.value)}
        >
          <option value="todos">Todas as situações</option>
          {Object.entries(statusCobranca).map(([id, nome]) => (
            <option key={id} value={id}>{nome}</option>
          ))}
        </select>

        <div className="licenca-acoes">
          <button
            className="empresa-secondary-button"
            disabled={carregando || salvando}
            onClick={() => void carregar()}
          >
            <RefreshCw size={16} /> Atualizar
          </button>

          <button
            className="admin-primary-button"
            disabled={carregando || salvando}
            onClick={abrirCobranca}
          >
            <Plus size={16} /> Nova cobrança
          </button>
        </div>
      </div>

      {carregando && <p>Consultando cobranças...</p>}

      {!carregando && !erro && filtradas.length === 0 && (
        <div className="licenca-vazio">
          <Wallet size={32} />
          <h3>Nenhuma cobrança encontrada</h3>
          <p>Crie uma cobrança para iniciar o controle financeiro.</p>
        </div>
      )}

      {filtradas.length > 0 && (
        <div className="empresa-table-wrapper">
          <table className="empresa-table">
            <thead>
              <tr>
                <th>Descrição</th>
                <th>Vencimento</th>
                <th>Valor líquido</th>
                <th>Recebido</th>
                <th>Saldo pendente</th>
                <th>Situação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtradas.map(cobranca => {
                const status = obterStatusCobranca(cobranca);

                return (
                  <tr key={cobranca.id}>
                    <td>
                      <strong>{cobranca.descricao}</strong>
                      <small className="financeiro-tipo">
                        {tiposCobranca[cobranca.tipo]}
                      </small>
                    </td>
                    <td>{dataFormatada(cobranca.vencimento)}</td>
                    <td>{formatarMoeda(cobranca.valorLiquidoCentavos)}</td>
                    <td>{formatarMoeda(cobranca.valorPagoCentavos)}</td>
                    <td>{formatarMoeda(cobranca.cancelada ? 0 : cobranca.saldoCentavos)}</td>
                    <td>
                      <span className={`financeiro-status financeiro-${status}`}>
                        {statusCobranca[status]}
                      </span>
                    </td>
                    <td>
                      <div className="financeiro-acoes">
                        {!cobranca.cancelada && cobranca.saldoCentavos > 0 && (
                          <button
                            disabled={carregando || salvando}
                            onClick={() => abrirPagamento(cobranca)}
                          >
                            Receber
                          </button>
                        )}

                        <button
                          disabled={carregando || salvando}
                          onClick={() => void abrirHistorico(cobranca)}
                        >
                          Histórico
                        </button>

                        {!cobranca.cancelada && (
                          <button
                            className="financeiro-perigo"
                            disabled={carregando || salvando}
                            onClick={() => abrirCancelamento(cobranca)}
                          >
                            <Trash2 size={15} /> Excluir
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {possuiMais && (
        <button
          className="empresa-secondary-button"
          disabled={carregando}
          onClick={() => void carregar(true)}
        >
          Carregar mais cobranças
        </button>
      )}

      {modal && (
        <div className="empresa-form-overlay">
          <div
            className="empresa-form-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Controle financeiro"
          >
            <div className="empresa-form-header">
              <h2>
                {modal === "cobranca" && "Nova cobrança"}
                {modal === "pagamento" && "Registrar pagamento"}
                {modal === "historico" && "Histórico financeiro"}
                {modal === "cancelamento" && "Excluir cobrança"}
              </h2>
              <button
                type="button"
                aria-label="Fechar"
                disabled={salvando || carregandoHistorico}
                onClick={() => setModal(null)}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={salvar}>
              <div className="empresa-form-body">
                {erroModal && (
                  <div className="empresa-erro">{erroModal}</div>
                )}

                {modal === "cobranca" && (
                  <fieldset disabled={salvando} className="financeiro-fieldset">
                    <div className="empresa-form-grid">
                      <label>
                        Tipo
                        <select
                          value={dados.tipo}
                          onChange={e => alterarTipo(e.target.value as TipoCobranca)}
                        >
                          {Object.entries(tiposCobranca).map(([id, nome]) => (
                            <option key={id} value={id}>{nome}</option>
                          ))}
                        </select>
                      </label>

                      <label>
                        Competência
                        <input
                          type="month"
                          required
                          value={dados.competencia}
                          onChange={e => alterarCompetencia(e.target.value)}
                        />
                      </label>

                      <label className="empresa-full">
                        Descrição
                        <input
                          required
                          maxLength={300}
                          value={dados.descricao}
                          onChange={e => setDados({ ...dados, descricao: e.target.value })}
                        />
                      </label>

                      <label>
                        Vencimento
                        <input
                          type="date"
                          required
                          value={dados.vencimento}
                          onChange={e => alterarVencimento(e.target.value)}
                        />
                      </label>

                      <label>
                        Valor original (R$)
                        <input
                          type="number"
                          min="0"
                          max="999999999.99"
                          step="0.01"
                          required
                          readOnly={dados.tipo === "mensalidade"}
                          value={dados.valorOriginalCentavos / 100}
                          onChange={e => setDados({
                            ...dados,
                            valorOriginalCentavos: Math.round(Number(e.target.value) * 100)
                          })}
                        />
                      </label>

                      <label>
                        Desconto (R$)
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          max={dados.valorOriginalCentavos / 100}
                          readOnly={dados.tipo === "mensalidade"}
                          value={dados.descontoCentavos / 100}
                          onChange={e => setDados({
                            ...dados,
                            descontoCentavos: Math.round(Number(e.target.value) * 100)
                          })}
                        />
                      </label>

                      <label>
                        Valor líquido
                        <input
                          disabled
                          value={formatarMoeda(
                            dados.valorOriginalCentavos - dados.descontoCentavos
                          )}
                        />
                      </label>

                      <label className="empresa-full">
                        Observações
                        <textarea
                          maxLength={5000}
                          value={dados.observacoes}
                          onChange={e => setDados({ ...dados, observacoes: e.target.value })}
                        />
                      </label>
                    </div>
                  </fieldset>
                )}

                {modal === "cobranca" && resumoMensalidade && (
                  <div className="financeiro-composicao">
                    <strong>Composição da mensalidade</strong>

                    <small>
                      Descontos calculados conforme o vencimento:
                      {" "}{dataFormatada(dados.vencimento)}
                    </small>

                    <div className="financeiro-composicao-linha">
                      <span>Valor contratual</span>
                      <strong>
                        {formatarMoeda(resumoMensalidade.valorOriginalCentavos)}
                      </strong>
                    </div>

                    {resumoMensalidade.descontosAplicados.length === 0 && (
                      <small>Nenhum desconto vigente nesta data.</small>
                    )}

                    {resumoMensalidade.descontosAplicados.map(item => (
                      <div
                        className="financeiro-composicao-linha financeiro-desconto"
                        key={item.id}
                      >
                        <span>{item.descricao}</span>
                        <strong>
                          - {formatarMoeda(item.valorCalculadoCentavos)}
                        </strong>
                      </div>
                    ))}

                    <div className="financeiro-composicao-linha financeiro-composicao-total">
                      <span>Total da mensalidade</span>
                      <strong>
                        {formatarMoeda(resumoMensalidade.valorLiquidoCentavos)}
                      </strong>
                    </div>

                    {!resumoMensalidade.valido && (
                      <div className="empresa-erro">
                        Os descontos vigentes superam o valor contratual.
                      </div>
                    )}
                  </div>
                )}

                {modal === "pagamento" && selecionada && (
                  <fieldset disabled={salvando} className="financeiro-fieldset">
                    <div className="empresa-info">
                      Saldo atual: {formatarMoeda(selecionada.saldoCentavos)}
                    </div>

                    <div className="empresa-form-grid">
                      <label>
                        Valor recebido (R$)
                        <input
                          type="number"
                          required
                          min="0.01"
                          step="0.01"
                          max={selecionada.saldoCentavos / 100}
                          value={pagamento.valorCentavos / 100}
                          onChange={e => setPagamento({
                            ...pagamento,
                            valorCentavos: Math.round(Number(e.target.value) * 100)
                          })}
                        />
                      </label>

                      <label>
                        Data do pagamento
                        <input
                          type="date"
                          required
                          max={dataAtualBrasil()}
                          value={pagamento.dataPagamento}
                          onChange={e => setPagamento({
                            ...pagamento,
                            dataPagamento: e.target.value
                          })}
                        />
                      </label>

                      <label>
                        Forma de pagamento
                        <select
                          value={pagamento.formaPagamento}
                          onChange={e => setPagamento({
                            ...pagamento,
                            formaPagamento: e.target.value as FormaPagamento
                          })}
                        >
                          {Object.entries(formasPagamento).map(([id, nome]) => (
                            <option key={id} value={id}>{nome}</option>
                          ))}
                        </select>
                      </label>

                      <label>
                        Referência ou comprovante
                        <input
                          maxLength={300}
                          value={pagamento.referencia}
                          onChange={e => setPagamento({
                            ...pagamento,
                            referencia: e.target.value
                          })}
                        />
                      </label>

                      <label className="empresa-full">
                        Observações
                        <textarea
                          maxLength={5000}
                          value={pagamento.observacoes}
                          onChange={e => setPagamento({
                            ...pagamento,
                            observacoes: e.target.value
                          })}
                        />
                      </label>
                    </div>

                    <div className="empresa-info">
                      Saldo após pagamento: {formatarMoeda(
                        selecionada.saldoCentavos - pagamento.valorCentavos
                      )}
                    </div>
                  </fieldset>
                )}

                {modal === "historico" && selecionada && (
                  <HistoricoFinanceiro
                    key={selecionada.id}
                    cobranca={selecionada}
                    aoAtualizar={atualizarHistorico}
                    aoOcupar={setCarregandoHistorico}
                  />
                )}

                {modal === "cancelamento" && selecionada && (
                  <fieldset disabled={salvando} className="financeiro-fieldset">
                    {selecionada.valorPagoCentavos > 0 && (
                      <div className="empresa-info" style={{
                        border: "1px solid #dc2626",
                        marginBottom: 12
                      }}>
                        <strong>Atencao aos recebimentos</strong>
                        <p>
                          Valor registrado: {formatarMoeda(
                            selecionada.valorPagoCentavos
                          )}.
                        </p>
                        <p>
                          A exclusao estornara os recebimentos no sistema.
                          Nenhum dinheiro sera devolvido automaticamente.
                        </p>
                      </div>
                    )}

                    <div className="empresa-info">
                      Você está excluindo: {selecionada.descricao}.
                      O registro permanecerá no histórico.
                    </div>
                    <div className="empresa-form-grid">
                      <label className="empresa-full">
                        Justificativa obrigatória
                        <textarea
                          required
                          maxLength={2000}
                          value={motivo}
                          onChange={e => setMotivo(e.target.value)}
                        />
                      </label>
                    </div>
                  </fieldset>
                )}
              </div>

              <div className="empresa-form-footer">
                <button
                  type="button"
                  className="empresa-secondary-button"
                  disabled={salvando || carregandoHistorico}
                  onClick={() => setModal(null)}
                >
                  Fechar
                </button>

                {modal !== "historico" && (
                  <button
                    type="submit"
                    className="admin-primary-button"
                    disabled={salvando}
                  >
                    {salvando
                      ? "Salvando..."
                      : modal === "cancelamento"
                        ? "Confirmar exclusão"
                        : "Salvar"}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}


