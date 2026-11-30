import Despesas from "./Despesas";
import Fornecedores from "./Fornecedores";
import { useState } from "react";

import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Percent,
  Clock,
  CalendarDays,
  Building2,
  ChartNoAxesCombined,
  LayoutDashboard,
  Receipt,
  RefreshCw
} from "lucide-react";

import "./FinanceiroGeral.css";

const abas = [
  { id: "visaoGeral", titulo: "Visão geral", icone: LayoutDashboard },
  { id: "receitas", titulo: "Receitas", icone: ArrowDownLeft },
  { id: "despesas", titulo: "Despesas", icone: ArrowUpRight },
  { id: "receber", titulo: "Contas a receber", icone: Clock },
  { id: "pagar", titulo: "Contas a pagar", icone: CalendarDays },
  { id: "descontos", titulo: "Descontos", icone: Percent },
  { id: "fornecedores", titulo: "Fornecedores", icone: Building2 },
  { id: "balancos", titulo: "Balanços e relatórios", icone: ChartNoAxesCombined }
] as const;

const indicadores = [
  { titulo: "Faturamento bruto", icone: Receipt, classe: "" },
  { titulo: "Descontos concedidos", icone: Percent, classe: "" },
  { titulo: "Receitas recebidas", icone: ArrowDownLeft, classe: "positivo" },
  { titulo: "Estornos registrados", icone: RefreshCw, classe: "negativo" },
  { titulo: "Custos diretos pagos", icone: ArrowUpRight, classe: "negativo" },
  { titulo: "Despesas operacionais", icone: Wallet, classe: "negativo" },
  { titulo: "Resultado operacional", icone: TrendingUp, classe: "" },
  { titulo: "Retiradas e dividendos", icone: ArrowUpRight, classe: "" },
  { titulo: "Movimentação líquida de caixa", icone: Wallet, classe: "" },
  { titulo: "Contas a receber", icone: Clock, classe: "" },
  { titulo: "Contas a pagar", icone: CalendarDays, classe: "" },
  { titulo: "Margem operacional", icone: ChartNoAxesCombined, classe: "" }
];

type Aba = typeof abas[number]["id"];

type Periodo =
  | "diario"
  | "semanal"
  | "mensal"
  | "anual"
  | "personalizado";

export default function FinanceiroGeral() {
  const [aba, setAba] = useState<Aba>("visaoGeral");
  const [periodo, setPeriodo] = useState<Periodo>("mensal");
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");

  const abaAtual = abas.find(item => item.id === aba);

  return (
    <div className="fg-page">
      <div className="fg-cabecalho">
        <div>
          <span className="admin-eyebrow">LC SOLUTIONS</span>
          <h1>Financeiro</h1>
          <p>
            Gestão de receitas, despesas, contratos e resultados.
          </p>
        </div>
      </div>

      <nav className="fg-abas" aria-label="Menu financeiro">
        {abas.map(({ id, titulo, icone: Icone }) => (
          <button
            type="button"
            key={id}
            className={aba === id ? "active" : ""}
            aria-current={aba === id ? "page" : undefined}
            onClick={() => setAba(id)}
          >
            <Icone size={17} />
            {titulo}
          </button>
        ))}
      </nav>

      {aba === "visaoGeral" ? (
        <>
          <section className="fg-painel fg-filtros">
            <div>
              <h3>Período de análise</h3>
              <small>Selecione o intervalo das movimentações.</small>
            </div>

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
                  className={periodo === id ? "active" : ""}
                  onClick={() => setPeriodo(id)}
                >
                  {titulo}
                </button>
              ))}
            </div>

            {periodo === "personalizado" && (
              <div className="fg-datas">
                <label>
                  Data inicial
                  <input
                    type="date"
                    value={inicio}
                    max={fim || undefined}
                    onChange={e => setInicio(e.target.value)}
                  />
                </label>

                <label>
                  Data final
                  <input
                    type="date"
                    value={fim}
                    min={inicio || undefined}
                    onChange={e => setFim(e.target.value)}
                  />
                </label>
              </div>
            )}
          </section>

          <div className="fg-aviso">
            A integração financeira está em desenvolvimento.
            Os indicadores ainda não representam valores apurados.
          </div>

          <div className="fg-indicadores">
            {indicadores.map(({ titulo, icone: Icone, classe }) => (
              <article className="fg-indicador" key={titulo}>
                <div className={`fg-icone ${classe}`}>
                  <Icone size={22} />
                </div>
                <small>{titulo}</small>
                <strong>—</strong>
              </article>
            ))}
          </div>

          <div className="fg-grid-duplo">
            <section className="fg-painel">
              <h3>Composição das receitas</h3>
              <small>Origem dos recebimentos no período.</small>

              <dl className="fg-lista">
                <dt>Mensalidades</dt>
                <dd>—</dd>
                <dt>Implantações</dt>
                <dd>—</dd>
                <dt>Serviços avulsos</dt>
                <dd>—</dd>
                <dt>Outras receitas</dt>
                <dd>—</dd>
              </dl>
            </section>

            <section className="fg-painel">
              <h3>Composição das despesas</h3>
              <small>Custos e despesas da operação.</small>

              <dl className="fg-lista">
                <dt>Banco de dados</dt>
                <dd>—</dd>
                <dt>Domínios e hospedagem</dt>
                <dd>—</dd>
                <dt>Ferramentas e assinaturas</dt>
                <dd>—</dd>
                <dt>Impostos e demais despesas</dt>
                <dd>—</dd>
              </dl>
            </section>

            <section className="fg-painel">
              <h3>Descontos e fornecedores</h3>

              <dl className="fg-lista">
                <dt>Descontos comerciais</dt>
                <dd>—</dd>
                <dt>Pagamentos diretos pelos clientes</dt>
                <dd>—</dd>
                <dt>Custos estimados assumidos pela LC</dt>
                <dd>—</dd>
              </dl>

              <small>
                Pagamentos diretos dos clientes não movimentam
                o caixa da LC Solutions.
              </small>
            </section>

            <section className="fg-painel">
              <h3>Rentabilidade por empresa</h3>
              <div className="fg-vazio">
                <Building2 size={30} />
                <p>Aguardando integração dos contratos e despesas.</p>
              </div>
            </section>
          </div>

          <section className="fg-painel">
            <h3>Movimentações recentes</h3>
            <div className="fg-vazio">
              <Receipt size={32} />
              <p>Aguardando integração dos registros financeiros.</p>
            </div>
          </section>
        </>
      ) : aba === "despesas" ? (
        <Despesas />
      ) : aba === "fornecedores" ? (
        <Fornecedores />
      ) : (
        <section className="fg-painel">
          <h2>{abaAtual?.titulo}</h2>
          <div className="fg-vazio">
            <Wallet size={36} />
            <h3>Em desenvolvimento</h3>
            <p>Esta seção será integrada nas próximas etapas.</p>
          </div>
        </section>
      )}
    </div>
  );
}
