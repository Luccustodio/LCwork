import FiltroPeriodo from "../../../components/financeiro/FiltroPeriodo";

import {
  periodoFinanceiroInicial,
  validarIntervaloFinanceiro
} from "../../../utils/periodoFinanceiro";

import type {
  PeriodoFinanceiro
} from "../../../utils/periodoFinanceiro";

import { useState } from "react";
import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import {
  collection,
  getDocsFromServer,
  query,
  limit
} from "firebase/firestore";

import { centralDb } from "../../../config/firebase";

import {
  listarReceitas,
  cancelarReceita
} from "../../../services/receitas";

import {
  obterStatusReceita,
  statusReceita,
  categoriasReceita
} from "../../../types/receita";

import type { Receita } from "../../../types/receita";

import { formatarMoeda } from "../../../types/licenca";
import ReceitaFormulario from "./ReceitaFormulario";
import MovimentacoesReceita from "./MovimentacoesReceita";

import "./Receitas.css";

interface Opcao {
  id: string;
  nome: string;
}

interface Props {
  modo?: "receitas" | "receber" | "descontos";
  aoAtualizar?: () => void;
}

export default function ReceitasIndependentes({
  modo = "receitas",
  aoAtualizar
}: Props) {
  const [receitas, setReceitas] = useState<Receita[]>([]);
  const [cursor, setCursor] = useState<
    QueryDocumentSnapshot<DocumentData>
  >();

  const [possuiMais, setPossuiMais] = useState(false);
  const [consultado, setConsultado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState("todas");

  const [empresas, setEmpresas] = useState<Opcao[]>([]);
  const [clientes, setClientes] = useState<Opcao[]>([]);

  const [formulario, setFormulario] = useState(false);
  const [selecionada, setSelecionada] = useState<Receita>();

  const [cancelamento, setCancelamento] = useState<Receita>();
  const [justificativa, setJustificativa] = useState("");

  const [movimentacao, setMovimentacao] = useState<{
    receita: Receita;
    modo: "receber" | "historico";
  }>();

  const [periodo, setPeriodo] = useState(
    periodoFinanceiroInicial
  );

  function alterarPeriodo(valor: PeriodoFinanceiro) {
    setPeriodo(valor);
    setReceitas([]);
    setCursor(undefined);
    setPossuiMais(false);
    setErro("");
    setConsultado(false);
  }

  async function carregar(mais = false) {
    if (!validarIntervaloFinanceiro(periodo)) return;
    setOcupado(true);
    setErro("");

    try {
      const resultado = await listarReceitas(
        mais ? cursor : undefined,
        periodo
      );

      setReceitas(anterior => {
        const registros = mais
          ? [...anterior, ...resultado.receitas]
          : resultado.receitas;

        return Array.from(
          new Map(registros.map(item => [item.id, item])).values()
        );
      });

      setCursor(resultado.cursor);
      setPossuiMais(resultado.possuiMais);
      setConsultado(true);
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Falha ao consultar receitas.");
    } finally {
      setOcupado(false);
    }
  }

  async function abrir(receita?: Receita) {
    setOcupado(true);
    setErro("");

    try {
      const [resultadoEmpresas, resultadoClientes] =
        await Promise.all([
          getDocsFromServer(query(
            collection(centralDb, "empresas"), limit(101)
          )),
          getDocsFromServer(query(
            collection(centralDb, "clientesAvulsos"), limit(101)
          ))
        ]);

      if (
        resultadoEmpresas.size > 100 ||
        resultadoClientes.size > 100
      ) {
        throw new Error(
          "Limite de cadastros do seletor excedido."
        );
      }

      setEmpresas(resultadoEmpresas.docs.map(item => ({
        id: item.id,
        nome: String(item.data().nomeFantasia || item.id)
      })).sort((a, b) => a.nome.localeCompare(b.nome)));

      setClientes(resultadoClientes.docs
        .filter(item =>
          item.data().ativo ||
          item.id === receita?.clienteAvulsoId
        )
        .map(item => ({
          id: item.id,
          nome: String(item.data().nome || item.id)
        }))
        .sort((a, b) => a.nome.localeCompare(b.nome)));

      setSelecionada(receita);
      setFormulario(true);
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Falha ao carregar cadastros.");
    } finally {
      setOcupado(false);
    }
  }

  async function cancelar() {
    if (!cancelamento || ocupado) return;

    setOcupado(true);
    setErro("");

    try {
      await cancelarReceita(
        cancelamento.id, justificativa
      );

      setCancelamento(undefined);
      setJustificativa("");
      aoAtualizar?.();
      await carregar();
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Falha ao cancelar receita.");
    } finally {
      setOcupado(false);
    }
  }

  const filtradas = receitas.filter(item => {
    if (
      modo === "receber" &&
      (item.cancelada || item.saldoCentavos <= 0)
    ) return false;

    if (
      modo === "descontos" &&
      (item.cancelada || item.descontoCentavos <= 0)
    ) return false;

    if (
      situacao !== "todas" &&
      obterStatusReceita(item) !== situacao
    ) return false;

    return [
      item.descricao,
      item.nomeCliente,
      item.empresaCodigo ?? "",
      categoriasReceita[item.categoria]
    ].join(" ").toLowerCase().includes(
      busca.toLowerCase().trim()
    );
  });

  const totais = filtradas
    .filter(item => !item.cancelada)
    .reduce((total, item) => ({
      bruto: total.bruto + item.valorOriginalCentavos,
      descontos: total.descontos + item.descontoCentavos,
      recebido: total.recebido + item.valorPagoCentavos,
      saldo: total.saldo + item.saldoCentavos
    }), {
      bruto: 0,
      descontos: 0,
      recebido: 0,
      saldo: 0
    });

  return (
    <section className="fg-painel">
      <FiltroPeriodo
        periodo={periodo}
        aoAlterar={alterarPeriodo}
        aoConsultar={() => void carregar()}
        ocupado={ocupado}
      />

      <div className="receita-painel-topo">
        <div>
          <h2>{
            modo === "receber" ? "Contas a receber independentes" :
            modo === "descontos" ? "Descontos de receitas" :
            "Receitas independentes"
          }</h2>
          <p>Receitas da LC Solutions fora das cobranças de licenças.</p>
        </div>

        <div className="receita-acoes">
          <button disabled={ocupado}
            onClick={() => void carregar()}>
            Consultar
          </button>

          <button className="receita-primario"
            disabled={ocupado}
            onClick={() => void abrir()}>
            + Nova receita
          </button>
        </div>
      </div>

      {consultado && (
        <>
          <div className="receita-indicadores">
            {([
              ["Valor bruto", totais.bruto],
              ["Descontos", totais.descontos],
              ["Recebido líquido", totais.recebido],
              ["Saldo pendente", totais.saldo]
            ] as const).map(([titulo, valor]) => (
              <div key={titulo}>
                <small>{titulo}</small>
                <strong>{formatarMoeda(valor)}</strong>
              </div>
            ))}
          </div>

          <p className="receita-nota">
            Indicadores dos registros carregados e filtrados.
          </p>
        </>
      )}

      <div className="receita-filtros">
        <input
          aria-label="Pesquisar receitas"
          placeholder="Pesquisar descrição ou cliente"
          value={busca}
          onChange={e => setBusca(e.target.value)}
        />

        <select aria-label="Situação"
          value={situacao}
          onChange={e => setSituacao(e.target.value)}>
          <option value="todas">Todas as situações</option>

          {Object.entries(statusReceita)
            .filter(([id]) => modo !== "receber" ||
              ["pendente", "parcial", "atrasada"].includes(id))
            .map(([id, nome]) => (
              <option key={id} value={id}>{nome}</option>
            ))}
        </select>
      </div>

      {erro && !cancelamento && (
        <p className="receita-erro" role="alert">{erro}</p>
      )}

      {ocupado && !cancelamento && <p>Carregando...</p>}
      {!consultado && <p>Consulte para carregar as receitas.</p>}

      {consultado && (
        <div className="receita-tabela-wrap">
          <table className="fg-tabela">
            <thead>
              <tr>
                <th>Descrição</th>
                <th>Cliente</th>
                <th>Vencimento</th>
                <th>Valor líquido</th>
                <th>Recebido</th>
                <th>Saldo pendente</th>
                <th>Situação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtradas.map(item => (
                <tr key={item.id}>
                  <td>{item.descricao}</td>
                  <td>{item.nomeCliente}</td>
                  <td>{item.vencimento.split("-").reverse().join("/")}</td>
                  <td>{formatarMoeda(item.valorLiquidoCentavos)}</td>
                  <td>{formatarMoeda(item.valorPagoCentavos)}</td>
                  <td>{formatarMoeda(item.saldoCentavos)}</td>
                  <td>{statusReceita[obterStatusReceita(item)]}</td>

                  <td className="receita-acoes">
                    {!item.cancelada && item.saldoCentavos > 0 && (
                      <button
                        className="receita-primario"
                        disabled={ocupado}
                        onClick={() => setMovimentacao({
                          receita: item,
                          modo: "receber"
                        })}
                      >
                        Receber
                      </button>
                    )}

                    {(item.valorPagoCentavos > 0 ||
                      item.ultimaMovimentacaoId) && (
                      <button
                        disabled={ocupado}
                        onClick={() => setMovimentacao({
                          receita: item,
                          modo: "historico"
                        })}
                      >
                        Histórico
                      </button>
                    )}
                    {!item.cancelada &&
                      !item.ultimaMovimentacaoId &&
                      item.valorPagoCentavos === 0 && (
                        <button disabled={ocupado}
                          onClick={() => void abrir(item)}>
                          Editar
                        </button>
                      )}

                    {!item.cancelada &&
                      item.valorPagoCentavos === 0 && (
                        <button disabled={ocupado}
                          onClick={() => {
                            setErro("");
                            setJustificativa("");
                            setCancelamento(item);
                          }}>
                          Cancelar
                        </button>
                      )}

                    {item.cancelada && (
                      <span title={item.motivoCancelamento}>
                        Cancelada
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!filtradas.length && <p>Nenhuma receita encontrada.</p>}
        </div>
      )}

      {possuiMais && (
        <div className="receita-acoes">
          <button disabled={ocupado}
            onClick={() => void carregar(true)}>
            Carregar mais
          </button>
        </div>
      )}

      {formulario && (
        <ReceitaFormulario
          receita={selecionada}
          empresas={empresas}
          clientes={clientes}
          aoFechar={() => setFormulario(false)}
          aoSalvar={() => {
            setFormulario(false);
            aoAtualizar?.();
            void carregar();
          }}
        />
      )}

      {movimentacao && (
        <MovimentacoesReceita
          receita={movimentacao.receita}
          modo={movimentacao.modo}
          aoFechar={() => setMovimentacao(undefined)}
          aoAtualizar={() => {
            setMovimentacao(undefined);
            aoAtualizar?.();
            void carregar();
          }}
        />
      )}

      {cancelamento && (
        <div className="receita-overlay">
          <form className="receita-modal receita-modal-menor"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancelar-receita-titulo"
            onSubmit={e => {
              e.preventDefault();
              void cancelar();
            }}>

            <header className="receita-modal-topo">
              <h2 id="cancelar-receita-titulo">
                Cancelar receita
              </h2>
            </header>

            <div className="receita-modal-conteudo">
              <strong>{cancelamento.descricao}</strong>
              <p>O registro será preservado no histórico.</p>

              <label>
                Justificativa obrigatória
                <textarea required rows={5}
                  maxLength={2000}
                  disabled={ocupado}
                  value={justificativa}
                  onChange={e => setJustificativa(e.target.value)}
                />
              </label>
            </div>

            {erro && (
              <p className="receita-erro" role="alert">{erro}</p>
            )}

            <footer className="receita-modal-rodape">
              <button type="button" disabled={ocupado}
                onClick={() => setCancelamento(undefined)}>
                Voltar
              </button>

              <button type="submit"
                className="receita-perigo"
                disabled={ocupado || !justificativa.trim()}>
                Confirmar cancelamento
              </button>
            </footer>
          </form>
        </div>
      )}
    </section>
  );
}
