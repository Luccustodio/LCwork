import { useState } from "react";

import Despesas from "./Despesas";
import Fornecedores from "./Fornecedores";
import ClientesAvulsos from "./ClientesAvulsos";
import ReceitasIndependentes from "./ReceitasIndependentes";

import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Percent,
  Clock,
  CalendarDays,
  Building2,
  ChartNoAxesCombined,
  LayoutDashboard,
  RefreshCw
} from "lucide-react";

import {
  consultarFinanceiroGeral,
  calcularIndicadoresFinanceiros
} from "../../../services/financeiroGeral";

import type {
  DadosFinanceiroGeral
} from "../../../services/financeiroGeral";

import {
  dataAtualBrasil,
  dataValida,
  obterStatusCobranca,
  statusCobranca
} from "../../../types/cobranca";

import {
  obterStatusDespesa,
  statusDespesa
} from "../../../types/despesa";

import { formatarMoeda } from "../../../types/licenca";

import "./FinanceiroGeral.css";

const abas = [
  { id: "visaoGeral", titulo: "Visão geral", icone: LayoutDashboard },
  { id: "receitas", titulo: "Receitas", icone: ArrowDownLeft },
  { id: "despesas", titulo: "Despesas", icone: ArrowUpRight },
  { id: "receber", titulo: "Contas a receber", icone: Clock },
  { id: "pagar", titulo: "Contas a pagar", icone: CalendarDays },
  { id: "descontos", titulo: "Descontos", icone: Percent },
  { id: "fornecedores", titulo: "Fornecedores", icone: Building2 },
  { id: "clientes", titulo: "Clientes avulsos", icone: Building2 },
  { id: "balancos", titulo: "Balanços e relatórios", icone: ChartNoAxesCombined }
] as const;

type Aba = typeof abas[number]["id"];
type Periodo = "diario" | "semanal" | "mensal" | "anual" | "personalizado";

function intervalo(periodo: Periodo) {
  const hoje = dataAtualBrasil();
  const data = new Date(hoje + "T00:00:00Z");
  const ano = data.getUTCFullYear();
  const mes = data.getUTCMonth();

  const iso = (valor: Date) =>
    valor.toISOString().slice(0, 10);

  if (periodo === "diario") {
    return { inicio: hoje, fim: hoje };
  }

  if (periodo === "semanal") {
    const segunda = new Date(data);
    segunda.setUTCDate(
      segunda.getUTCDate() - (segunda.getUTCDay() + 6) % 7
    );

    const domingo = new Date(segunda);
    domingo.setUTCDate(domingo.getUTCDate() + 6);

    return { inicio: iso(segunda), fim: iso(domingo) };
  }

  if (periodo === "anual") {
    return { inicio: ano + "-01-01", fim: ano + "-12-31" };
  }

  return {
    inicio: iso(new Date(Date.UTC(ano, mes, 1))),
    fim: iso(new Date(Date.UTC(ano, mes + 1, 0)))
  };
}

function dataFormatada(data: string) {
  return data.split("-").reverse().join("/");
}

interface LinhaFinanceira {
  id: string;
  descricao: string;
  empresa: string;
  vencimento: string;
  valor: number;
  desconto: number;
  pago: number;
  saldo: number;
  situacao: string;
  responsavel: string;
}

export default function FinanceiroGeral() {
  const [aba, setAba] = useState<Aba>("visaoGeral");
  const [periodo, setPeriodo] = useState<Periodo>("mensal");

  const [inicio, setInicio] = useState(
    () => intervalo("mensal").inicio
  );

  const [fim, setFim] = useState(
    () => intervalo("mensal").fim
  );

  const [dados, setDados] = useState<DadosFinanceiroGeral | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [empresa, setEmpresa] = useState("todas");
  const [situacao, setSituacao] = useState("todas");
  const [responsavel, setResponsavel] = useState("todos");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);

  function mudarPeriodo(valor: Periodo) {
    setPeriodo(valor);
    setDados(null);
    setErro("");
    setPagina(1);

    if (valor !== "personalizado") {
      const datas = intervalo(valor);
      setInicio(datas.inicio);
      setFim(datas.fim);
    }
  }

  async function consultar() {
    if (carregando) return;

    if (!dataValida(inicio) || !dataValida(fim) || inicio > fim) {
      setErro("Informe um período válido.");
      return;
    }

    setCarregando(true);
    setErro("");
    setDados(null);
    setPagina(1);

    try {
      const resultado = await consultarFinanceiroGeral(inicio, fim);
      setDados(resultado);
      setEmpresa("todas");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível consultar o financeiro."
      );
    } finally {
      setCarregando(false);
    }
  }

  const cobrancas = (dados?.cobrancas ?? []).filter(
    item => empresa === "todas" || item.empresaCodigo === empresa
  );

  const despesas = (dados?.despesas ?? []).filter(
    item => empresa === "todas" ||
      (empresa === "operacional" && item.empresaCodigo === null) ||
      item.empresaCodigo === empresa
  );

  const receitasIndependentes = (dados?.receitas ?? []).filter(
    item => empresa === "todas" ||
      (empresa === "operacional" && item.empresaCodigo === null) ||
      item.empresaCodigo === empresa
  );

  const indicadores = calcularIndicadoresFinanceiros(
    [...cobrancas, ...receitasIndependentes],
    despesas
  );

  const cards = [
    { titulo: "Faturamento bruto", valor: indicadores.faturamento },
    { titulo: "Descontos concedidos", valor: indicadores.descontos },
    { titulo: "Faturamento líquido", valor: indicadores.faturamentoLiquido },
    { titulo: "Recebimentos líquidos", valor: indicadores.recebido },
    { titulo: "Custos diretos pagos", valor: indicadores.custosDiretos },
    { titulo: "Despesas operacionais pagas", valor: indicadores.operacionais },
    { titulo: "Resultado líquido dos títulos", valor: indicadores.resultado },
    { titulo: "Contas a receber", valor: indicadores.receber },
    { titulo: "Contas a pagar - LC", valor: indicadores.pagar },
    { titulo: "Contas a pagar - clientes", valor: indicadores.pagarCliente },
    { titulo: "Pagamentos diretos dos clientes", valor: indicadores.pagoCliente }
  ];

  const linhasReceitas: LinhaFinanceira[] = cobrancas
    .filter(item => !item.cancelada)
    .map(item => ({
      id: item.empresaCodigo + "/" + item.id,
      descricao: item.descricao,
      empresa: item.empresaCodigo,
      vencimento: item.vencimento,
      valor: item.valorOriginalCentavos,
      desconto: item.descontoCentavos,
      pago: item.valorPagoCentavos,
      saldo: item.saldoCentavos,
      situacao: statusCobranca[obterStatusCobranca(item)],
      responsavel: "Cliente"
    }));

  const linhasDespesas: LinhaFinanceira[] = despesas
    .filter(item => !item.cancelada)
    .map(item => ({
      id: item.id,
      descricao: item.descricao,
      empresa: item.empresaCodigo ?? "Operacional",
      vencimento: item.vencimento,
      valor: item.valorCentavos,
      desconto: 0,
      pago: item.valorPagoCentavos,
      saldo: item.saldoCentavos,
      situacao: statusDespesa[obterStatusDespesa(item, dataAtualBrasil())],
      responsavel: item.responsavelPagamento === "lc"
        ? "LC Solutions"
        : "Cliente"
    }));

  let linhas = aba === "pagar"
    ? linhasDespesas.filter(item => item.saldo > 0)
    : aba === "receber"
      ? linhasReceitas.filter(item => item.saldo > 0)
      : aba === "descontos"
        ? linhasReceitas.filter(item => item.desconto > 0)
        : linhasReceitas;

  const hoje = dataAtualBrasil();

  linhas = linhas.filter(item => {
    if (situacao === "vencidas" &&
        !(item.saldo > 0 && item.vencimento < hoje)) return false;

    if (situacao === "pendentes" && item.saldo <= 0) return false;
    if (situacao === "quitadas" && item.saldo !== 0) return false;

    if (situacao === "parciais" &&
        !(item.pago > 0 && item.saldo > 0)) return false;

    if (aba === "pagar" &&
        responsavel !== "todos" &&
        item.responsavel !== responsavel) return false;

    const termo = busca.trim().toLowerCase();

    return (
      item.descricao + " " + item.empresa
    ).toLowerCase().includes(termo);
  }).sort((a, b) => a.vencimento.localeCompare(b.vencimento));

  const totalPaginas = Math.max(1, Math.ceil(linhas.length / 25));
  const paginaAtual = Math.min(pagina, totalPaginas);

  const visiveis = linhas.slice(
    (paginaAtual - 1) * 25,
    paginaAtual * 25
  );

  const abaConsulta = !["despesas", "fornecedores", "clientes"].includes(aba);

  return (
    <div className="fg-page">
      <div className="fg-cabecalho">
        <div>
          <span className="admin-eyebrow">LC SOLUTIONS</span>
          <h1>Financeiro</h1>
          <p>Gestão de receitas, despesas e resultados.</p>
        </div>
      </div>

      <nav className="fg-abas" aria-label="Menu financeiro">
        {abas.map(({ id, titulo, icone: Icone }) => (
          <button
            type="button"
            key={id}
            disabled={carregando}
            className={aba === id ? "active" : ""}
            aria-current={aba === id ? "page" : undefined}
            onClick={() => {
              setAba(id);
              setSituacao("todas");
              setResponsavel("todos");
              setBusca("");
              setPagina(1);

              if (id === "despesas" || id === "fornecedores" || id === "clientes") {
                setDados(null);
              }
            }}
          >
            <Icone size={17} />
            {titulo}
          </button>
        ))}
      </nav>

      {aba === "despesas" && <Despesas />}
      {aba === "fornecedores" && <Fornecedores />}
      {aba === "clientes" && <ClientesAvulsos />}

      {(aba === "receitas" ||
        aba === "receber" ||
        aba === "descontos") && (
        <ReceitasIndependentes
          key={aba}
          modo={aba}
          aoAtualizar={() => setDados(null)}
        />
      )}

      {aba === "pagar" && (
        <section className="fg-painel">
          <div className="receita-painel-topo">
            <div>
              <h3>Gerenciamento de contas a pagar</h3>
              <p>Cadastre despesas, registre pagamentos e consulte estornos.</p>
            </div>
            <div className="receita-acoes">
              <button
                className="receita-primario"
                onClick={() => {
                  setDados(null);
                  setAba("despesas");
                }}
              >
                Gerenciar despesas e pagamentos
              </button>
            </div>
          </div>
        </section>
      )}

      {aba === "balancos" && (
        <section className="fg-painel">
          <h2>Balanço financeiro gerencial</h2>
          <p>
            Consulte o resultado dos títulos com vencimento no período.
            Este demonstrativo não substitui o balanço contábil.
          </p>

          {dados && (
            <div className="receita-indicadores">
              <div>
                <small>Faturamento bruto</small>
                <strong>{formatarMoeda(indicadores.faturamento)}</strong>
              </div>
              <div>
                <small>Descontos concedidos</small>
                <strong>{formatarMoeda(indicadores.descontos)}</strong>
              </div>
              <div>
                <small>Recebimentos líquidos</small>
                <strong>{formatarMoeda(indicadores.recebido)}</strong>
              </div>
              <div>
                <small>Resultado dos títulos</small>
                <strong>{formatarMoeda(
                  indicadores.resultado
                )}</strong>
              </div>
            </div>
          )}
        </section>
      )}

      {abaConsulta && (
        <>
          <section className="fg-painel">
            <h3>Período de análise</h3>
            <p>Consulta por vencimento dos títulos.</p>

            <div className="fg-periodos">
              {([
                ["diario", "Diário"],
                ["semanal", "Semanal"],
                ["mensal", "Mensal"],
                ["anual", "Anual"],
                ["personalizado", "Personalizado"]
              ] as const).map(([id, titulo]) => (
                <button
                  type="button"
                  key={id}
                  disabled={carregando}
                  className={periodo === id ? "active" : ""}
                  onClick={() => mudarPeriodo(id)}
                >
                  {titulo}
                </button>
              ))}
            </div>

            <div className="fg-consulta-filtros">
              <label>
                Data inicial
                <input
                  type="date"
                  value={inicio}
                  disabled={carregando || periodo !== "personalizado"}
                  onChange={event => {
                    setInicio(event.target.value);
                    setDados(null);
                  }}
                />
              </label>

              <label>
                Data final
                <input
                  type="date"
                  value={fim}
                  disabled={carregando || periodo !== "personalizado"}
                  onChange={event => {
                    setFim(event.target.value);
                    setDados(null);
                  }}
                />
              </label>

              <button
                type="button"
                className="fg-consultar"
                disabled={carregando}
                onClick={() => void consultar()}
              >
                <RefreshCw size={17} />
                {carregando ? "Consultando..." : "Consultar / Atualizar"}
              </button>
            </div>

            {erro && <p role="alert" className="fg-erro">{erro}</p>}

            {dados && (
              <small>
                Consultado em {dados.consultadoEm.toLocaleString("pt-BR")}.
                Atualize após novas movimentações.
              </small>
            )}
          </section>

          {!dados && !carregando && !erro && (
            <section className="fg-painel fg-vazio">
              <Wallet size={32} />
              <h3>Consultar financeiro</h3>
              <p>Selecione o período e clique em Consultar.</p>
            </section>
          )}

          {carregando && (
            <section className="fg-painel fg-vazio">
              Consultando registros financeiros...
            </section>
          )}

          {dados && (
            <>
              <section className="fg-painel fg-consulta-filtros">
                <label>
                  Empresa
                  <select
                    value={empresa}
                    onChange={event => {
                      setEmpresa(event.target.value);
                      setPagina(1);
                    }}
                  >
                    <option value="todas">Todas</option>
                    <option value="operacional">Operacional</option>
                    {dados.empresas.map(item => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </label>

                {aba !== "visaoGeral" && (
                  <>
                    <label>
                      Situação
                      <select
                        value={situacao}
                        onChange={event => {
                          setSituacao(event.target.value);
                          setPagina(1);
                        }}
                      >
                        <option value="todas">Todas</option>
                        <option value="pendentes">Pendentes</option>
                        <option value="parciais">Parciais</option>
                        <option value="vencidas">Vencidas</option>
                        <option value="quitadas">Quitadas</option>
                      </select>
                    </label>

                    {aba === "pagar" && (
                      <label>
                        Responsável
                        <select
                          value={responsavel}
                          onChange={event => {
                            setResponsavel(event.target.value);
                            setPagina(1);
                          }}
                        >
                          <option value="todos">Todos</option>
                          <option value="LC Solutions">LC Solutions</option>
                          <option value="Cliente">Cliente</option>
                        </select>
                      </label>
                    )}

                    <label>
                      Pesquisar
                      <input
                        value={busca}
                        placeholder="Descrição ou empresa"
                        onChange={event => {
                          setBusca(event.target.value);
                          setPagina(1);
                        }}
                      />
                    </label>
                  </>
                )}
              </section>

              {aba === "visaoGeral" ? (
                <>
                  <section className="fg-painel">
                    <small>
                      Os valores representam a situação atual dos títulos
                      com vencimento no período selecionado. Recebimentos
                      e pagamentos já consideram estornos.
                      Não representa fluxo de caixa por data de movimentação.
                    </small>
                  </section>

                  <div className="fg-indicadores">
                    {cards.map(item => (
                      <div className="fg-indicador" key={item.titulo}>
                        <small>{item.titulo}</small>
                        <strong>{formatarMoeda(item.valor)}</strong>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <section className="fg-painel">
                  <h3>{abas.find(item => item.id === aba)?.titulo}</h3>

                  <div className="fg-totais-listagem">
                    <span>{linhas.length} registros</span>
                    <span>
                      Valor bruto: {formatarMoeda(
                        linhas.reduce((t, i) => t + i.valor, 0)
                      )}
                    </span>
                    <span>
                      Descontos: {formatarMoeda(
                        linhas.reduce((t, i) => t + i.desconto, 0)
                      )}
                    </span>
                    <span>
                      Total pago líquido: {formatarMoeda(
                        linhas.reduce((t, i) => t + i.pago, 0)
                      )}
                    </span>
                    <span>
                      Saldo: {formatarMoeda(
                        linhas.reduce((t, i) => t + i.saldo, 0)
                      )}
                    </span>
                  </div>

                  {linhas.length === 0 ? (
                    <div className="fg-vazio">
                      Nenhum registro encontrado.
                    </div>
                  ) : (
                    <div className="fg-tabela-scroll">
                      <table className="fg-tabela">
                        <thead>
                          <tr>
                            <th>Descrição</th>
                            <th>Empresa</th>
                            <th>Vencimento</th>
                            <th>Valor bruto</th>
                            {aba !== "pagar" && <th>Desconto</th>}
                            <th>Pago líquido</th>
                            <th>Saldo pendente</th>
                            {aba === "pagar" && <th>Responsável</th>}
                            <th>Situação</th>
                          </tr>
                        </thead>

                        <tbody>
                          {visiveis.map(item => (
                            <tr key={item.id}>
                              <td>{item.descricao}</td>
                              <td>{item.empresa}</td>
                              <td>{dataFormatada(item.vencimento)}</td>
                              <td>{formatarMoeda(item.valor)}</td>
                              {aba !== "pagar" && (
                                <td>{formatarMoeda(item.desconto)}</td>
                              )}
                              <td>{formatarMoeda(item.pago)}</td>
                              <td>{formatarMoeda(item.saldo)}</td>
                              {aba === "pagar" && (
                                <td>{item.responsavel}</td>
                              )}
                              <td className={
                                item.saldo > 0 && item.vencimento < hoje
                                  ? "fg-erro"
                                  : ""
                              }>
                                {item.situacao}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {totalPaginas > 1 && (
                    <div className="fg-paginacao">
                      <button
                        type="button"
                        disabled={paginaAtual === 1}
                        onClick={() => setPagina(paginaAtual - 1)}
                      >
                        Anterior
                      </button>

                      <span>{paginaAtual} de {totalPaginas}</span>

                      <button
                        type="button"
                        disabled={paginaAtual === totalPaginas}
                        onClick={() => setPagina(paginaAtual + 1)}
                      >
                        Próxima
                      </button>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
