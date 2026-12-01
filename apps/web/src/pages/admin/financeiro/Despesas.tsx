import FiltroPeriodo from "../../../components/financeiro/FiltroPeriodo";

import {
  periodoFinanceiroInicial,
  validarIntervaloFinanceiro
} from "../../../utils/periodoFinanceiro";

import type {
  PeriodoFinanceiro
} from "../../../utils/periodoFinanceiro";

import HistoricoDespesa from "./HistoricoDespesa";
import { History } from "lucide-react";
import PagamentoDespesaModal from "./PagamentoDespesaModal";
import ExcluirDespesa from "./ExcluirDespesa";
import { useState } from "react";

import {
  Receipt,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Search,
  ChevronDown,
  Wallet,
  Clock,
  ArrowUpRight
} from "lucide-react";

import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import {
  categoriasDespesa,
  tiposDespesa,
  frequenciasDespesa,
  destinacoesDespesa,
  responsaveisDespesa,
  statusDespesa,
  obterStatusDespesa
} from "../../../types/despesa";

import type { Despesa } from "../../../types/despesa";

import { dataAtualBrasil } from "../../../types/cobranca";
import { formatarMoeda } from "../../../types/licenca";
import { listarDespesas } from "../../../services/despesas";

import DespesaFormulario from "./DespesaFormulario";

import "./Fornecedores.css";
import "./Despesas.css";

export default function Despesas() {
  const [despesas, setDespesas] = useState<Despesa[]>([]);

  const [cursor, setCursor] = useState<
    QueryDocumentSnapshot<DocumentData> | undefined
  >();

  const [possuiMais, setPossuiMais] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("todas");
  const [status, setStatus] = useState("todos");
  const [destinacao, setDestinacao] = useState("todas");
  const [responsavel, setResponsavel] = useState("todos");
  const [competencia, setCompetencia] = useState("");

  const [formularioAberto, setFormularioAberto] = useState(false);
  const [selecionada, setSelecionada] = useState<Despesa>();

  const [despesaExcluir, setDespesaExcluir] = useState<Despesa>();

  const [despesaPagamento, setDespesaPagamento] = useState<Despesa>();

  const [despesaHistorico, setDespesaHistorico] = useState<Despesa>();

  const hoje = dataAtualBrasil();


  const [periodo, setPeriodo] = useState(
    periodoFinanceiroInicial
  );

  function alterarPeriodo(valor: PeriodoFinanceiro) {
    setPeriodo(valor);
    setDespesas([]);
    setCursor(undefined);
    setPossuiMais(false);
    setErro("");

  }

  async function carregar(mais = false) {
    if (!validarIntervaloFinanceiro(periodo)) return;
    if (carregando) return;
    if (mais && (!possuiMais || !cursor)) return;

    setCarregando(true);
    setErro("");

    try {
      const resultado = await listarDespesas(
        mais ? cursor : undefined,
        periodo
      );

      setDespesas(anteriores => {
        if (!mais) return resultado.despesas;

        const registros = new Map(
          anteriores.map(item => [item.id, item])
        );

        resultado.despesas.forEach(item => {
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
          : "Não foi possível consultar as despesas."
      );
    } finally {
      setCarregando(false);
    }
  }

  function normalizar(valor: string) {
    return valor
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  const termo = normalizar(busca);

  const filtradas = despesas.filter(item => {
    const correspondeBusca =
      !termo ||
      [
        item.descricao,
        item.empresaCodigo ?? "",
        item.notaFiscal,
        item.observacoes
      ].some(valor => normalizar(valor).includes(termo));

    const correspondeStatus =
      status === "todos"
        ? !item.cancelada
        : obterStatusDespesa(item, hoje) === status;

    return correspondeBusca
      && correspondeStatus
      && (categoria === "todas" || item.categoria === categoria)
      && (destinacao === "todas" || item.destinacao === destinacao)
      && (
        responsavel === "todos" ||
        item.responsavelPagamento === responsavel
      )
      && (!competencia || item.competencia === competencia);
  });

  const validas = filtradas.filter(item => !item.cancelada);

  const despesasLC = validas.filter(
    item => item.responsavelPagamento === "lc"
  );

  const total = despesasLC.reduce(
    (soma, item) => soma + item.valorCentavos,
    0
  );

  const pago = despesasLC.reduce(
    (soma, item) => soma + item.valorPagoCentavos,
    0
  );

  const pendente = despesasLC.reduce(
    (soma, item) => soma + item.saldoCentavos,
    0
  );

  const diretoCliente = validas
    .filter(item => item.responsavelPagamento === "cliente")
    .reduce((soma, item) => soma + item.valorCentavos, 0);

  const indicadores = [
    {
      titulo: "Despesas da LC",
      valor: total,
      icone: Receipt,
      classe: ""
    },
    {
      titulo: "Total pago pela LC",
      valor: pago,
      icone: ArrowUpRight,
      classe: "negativo"
    },
    {
      titulo: "Saldo a pagar pela LC",
      valor: pendente,
      icone: Clock,
      classe: ""
    },
    {
      titulo: "Responsabilidade dos clientes",
      valor: diretoCliente,
      icone: Wallet,
      classe: ""
    }
  ];

  function nova() {
    setSelecionada(undefined);
    setMensagem("");
    setFormularioAberto(true);
  }

  function editar(despesa: Despesa) {
    setSelecionada(despesa);
    setMensagem("");
    setFormularioAberto(true);
  }

  function cadastroSalvo() {
    setMensagem(
      selecionada
        ? "Despesa atualizada com sucesso."
        : "Despesa cadastrada com sucesso."
    );

    setFormularioAberto(false);
    setSelecionada(undefined);

    void carregar();
  }

  function limparFiltros() {
    setBusca("");
    setCategoria("todas");
    setStatus("todos");
    setDestinacao("todas");
    setResponsavel("todos");
    setCompetencia("");
  }

  function formatarData(data: string) {
    return data.split("-").reverse().join("/");
  }

  return (
    <div className="fornecedores-page">
      <FiltroPeriodo
        periodo={periodo}
        aoAlterar={alterarPeriodo}
        aoConsultar={() => void carregar()}
        ocupado={carregando}
      />


      <section className="fg-painel fornecedor-cabecalho">
        <div>
          <h2>Despesas</h2>
          <p>
            Controle os custos e despesas da LC Solutions.
          </p>
        </div>

        <div className="fornecedor-acoes">
          <button
            type="button"
            className="fornecedor-secundario"
            disabled={carregando}
            onClick={() => void carregar()}
          >
            <RefreshCw size={16} />
            Atualizar
          </button>

          <button
            type="button"
            className="fornecedor-primario"
            disabled={carregando}
            onClick={nova}
          >
            <Plus size={18} />
            Nova despesa
          </button>
        </div>
      </section>

      <div className="fg-indicadores">
        {indicadores.map(({ titulo, valor, icone: Icone, classe }) => (
          <article className="fg-indicador" key={titulo}>
            <div className={`fg-icone ${classe}`}>
              <Icone size={22} />
            </div>
            <small>{titulo}</small>
            <strong>{formatarMoeda(valor)}</strong>
          </article>
        ))}
      </div>

      <div className="fg-aviso">
        Os indicadores consideram somente os registros carregados
        e os filtros selecionados. Valores de responsabilidade
        dos clientes não compõem o caixa da LC Solutions.
      </div>

      {mensagem && (
        <div className="fornecedor-sucesso" role="status">
          {mensagem}
        </div>
      )}

      {erro && (
        <div
          className="fornecedor-erro fornecedor-erro-lista"
          role="alert"
        >
          {erro}
        </div>
      )}

      <section className="fg-painel">

        <div className="despesas-filtros">

          <div className="fornecedor-busca despesa-busca">
            <Search size={18} />
            <input
              aria-label="Pesquisar despesas"
              placeholder="Pesquisar descrição, empresa ou nota fiscal..."
              value={busca}
              onChange={e => setBusca(e.target.value)}
            />
          </div>

          <label>
            Categoria
            <select
              value={categoria}
              onChange={e => setCategoria(e.target.value)}
            >
              <option value="todas">Todas as categorias</option>

              {Object.entries(categoriasDespesa).map(
                ([id, titulo]) => (
                  <option key={id} value={id}>{titulo}</option>
                )
              )}
            </select>
          </label>

          <label>
            Situação
            <select
              value={status}
              onChange={e => setStatus(e.target.value)}
            >
              <option value="todos">Todas não canceladas</option>

              {Object.entries(statusDespesa).map(
                ([id, titulo]) => (
                  <option key={id} value={id}>{titulo}</option>
                )
              )}
            </select>
          </label>

          <label>
            Destinação
            <select
              value={destinacao}
              onChange={e => setDestinacao(e.target.value)}
            >
              <option value="todas">Todas</option>

              {Object.entries(destinacoesDespesa).map(
                ([id, titulo]) => (
                  <option key={id} value={id}>{titulo}</option>
                )
              )}
            </select>
          </label>

          <label>
            Responsável pelo pagamento
            <select
              value={responsavel}
              onChange={e => setResponsavel(e.target.value)}
            >
              <option value="todos">Todos</option>

              {Object.entries(responsaveisDespesa).map(
                ([id, titulo]) => (
                  <option key={id} value={id}>{titulo}</option>
                )
              )}
            </select>
          </label>

          <label>
            Competência
            <input
              type="month"
              value={competencia}
              onChange={e => setCompetencia(e.target.value)}
            />
          </label>

          <button
            type="button"
            className="fornecedor-secundario"
            onClick={limparFiltros}
          >
            Limpar filtros
          </button>
        </div>

        {carregando && despesas.length === 0 ? (
          <div className="fg-vazio">
            <RefreshCw size={30} />
            <p>Carregando despesas...</p>
          </div>
        ) : erro && despesas.length === 0 ? (
          <div className="fg-vazio">
            <p>Não foi possível consultar as despesas.</p>
          </div>
        ) : filtradas.length === 0 ? (
          <div className="fg-vazio">
            <Receipt size={36} />
            <h3>Nenhuma despesa encontrada</h3>
            <p>
              {despesas.length === 0 && !possuiMais
                ? "Cadastre sua primeira despesa."
                : "Altere os filtros ou carregue mais registros."}
            </p>
          </div>
        ) : (
          <div className="fornecedor-tabela-wrapper">
            <table className="fornecedor-tabela despesas-tabela">
              <thead>
                <tr>
                  <th>Despesa</th>
                  <th>Classificação</th>
                  <th>Responsável</th>
                  <th>Vencimento</th>
                  <th>Valor</th>
                  <th>Pago</th>
                  <th>Saldo pendente</th>
                  <th>Situação</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {filtradas.map(item => {
                  const situacao = obterStatusDespesa(item, hoje);

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="fornecedor-identidade">
                          <div className="fornecedor-avatar">
                            <Receipt size={20} />
                          </div>

                          <div>
                            <strong>{item.descricao}</strong>
                            <small>
                              {categoriasDespesa[item.categoria]}
                            </small>
                            {item.empresaCodigo && (
                              <small>{item.empresaCodigo}</small>
                            )}
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="fornecedor-contato">
                          <span>{tiposDespesa[item.tipo]}</span>
                          <small>
                            {frequenciasDespesa[item.frequencia]}
                          </small>
                          <small>
                            {destinacoesDespesa[item.destinacao]}
                          </small>
                        </div>
                      </td>

                      <td>
                        {responsaveisDespesa[item.responsavelPagamento]}
                      </td>

                      <td>{formatarData(item.vencimento)}</td>

                      <td className="despesa-valor">
                        {formatarMoeda(item.valorCentavos)}
                      </td>

                      <td className="despesa-valor">
                        {formatarMoeda(item.valorPagoCentavos)}
                      </td>

                      <td className="despesa-valor">
                        {item.cancelada
                          ? "—"
                          : formatarMoeda(item.saldoCentavos)}
                      </td>

                      <td>
                        <span className={`despesa-status ${situacao}`}>
                          {statusDespesa[situacao]}
                        </span>
                      </td>

                      <td>
                        {!item.cancelada &&
                          item.valorPagoCentavos === 0 && !item.ultimaMovimentacaoId && (
                          <button
                            type="button"
                            className="fornecedor-secundario"
                            disabled={carregando}
                            onClick={() => editar(item)}
                          >
                            <Pencil size={15} />
                            Editar
                          </button>
                        )}

                        {!item.cancelada &&
                          item.valorPagoCentavos === 0 && (
                          <button
                            type="button"
                            className="despesa-excluir"
                            disabled={carregando}
                            onClick={() => setDespesaExcluir(item)}
                          >
                            <Trash2 size={15} />
                            Excluir
                          </button>
                        )}

                        {!item.cancelada &&
                          item.saldoCentavos > 0 && (
                          <button
                            type="button"
                            className="despesa-pagar"
                            disabled={carregando}
                            onClick={() => {
                              setMensagem("");
                              setDespesaPagamento(item);
                            }}
                          >
                            <Wallet size={15} />
                            Pagar
                          </button>
                        )}

                        {(item.valorPagoCentavos > 0 ||
                          item.ultimaMovimentacaoId) && (
                          <button
                            type="button"
                            className="fornecedor-secundario despesa-historico-botao"
                            disabled={carregando}
                            onClick={() => setDespesaHistorico(item)}
                          >
                            <History size={15} />
                            Histórico
                          </button>
                        )}

                        {item.cancelada && (
                          <small className="despesa-motivo">
                            Motivo: {item.motivoCancelamento}
                          </small>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="fornecedor-paginacao">
          <small>
            Exibindo {filtradas.length} de {despesas.length}
            {" "}registros carregados.
            {possuiMais && " Existem possíveis registros adicionais."}
          </small>

          {possuiMais && (
            <button
              type="button"
              className="fornecedor-secundario"
              disabled={carregando}
              onClick={() => void carregar(true)}
            >
              <ChevronDown size={17} />
              {carregando ? "Carregando..." : "Carregar mais"}
            </button>
          )}
        </div>
      </section>

      {despesaHistorico && (
        <HistoricoDespesa
          despesa={despesaHistorico}
          aoFechar={() => setDespesaHistorico(undefined)}
          aoAtualizar={() => {
            setDespesaHistorico(undefined);
            setMensagem("Estorno registrado com sucesso.");
            void carregar();
          }}
        />
      )}

      {despesaPagamento && (
        <PagamentoDespesaModal
          despesa={despesaPagamento}
          aoFechar={() => setDespesaPagamento(undefined)}
          aoSalvar={() => {
            setDespesaPagamento(undefined);
            setMensagem("Pagamento registrado com sucesso.");
            void carregar();
          }}
        />
      )}

      {despesaExcluir && (
        <ExcluirDespesa
          despesa={despesaExcluir}
          aoFechar={() => setDespesaExcluir(undefined)}
          aoExcluir={() => {
            setDespesaExcluir(undefined);
            setMensagem("Despesa excluída com sucesso.");
            void carregar();
          }}
        />
      )}

      {formularioAberto && (
        <DespesaFormulario
          despesa={selecionada}
          aoFechar={() => setFormularioAberto(false)}
          aoSalvar={cadastroSalvo}
        />
      )}
    </div>
  );
}
