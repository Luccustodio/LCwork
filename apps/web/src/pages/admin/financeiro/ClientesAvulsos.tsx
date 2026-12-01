import { useState } from "react";
import type { FormEvent } from "react";
import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import {
  listarClientesAvulsos,
  salvarClienteAvulso
} from "../../../services/clientesAvulsos";

import {
  novoClienteAvulso
} from "../../../types/clienteAvulso";

import type {
  ClienteAvulso,
  DadosClienteAvulso
} from "../../../types/clienteAvulso";

import "./Receitas.css";

export default function ClientesAvulsos() {
  const [clientes, setClientes] = useState<ClienteAvulso[]>([]);
  const [cursor, setCursor] = useState<
    QueryDocumentSnapshot<DocumentData>
  >();

  const [possuiMais, setPossuiMais] = useState(false);
  const [consultado, setConsultado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);
  const [selecionado, setSelecionado] = useState<ClienteAvulso>();
  const [dados, setDados] = useState(novoClienteAvulso);

  function alterar<K extends keyof DadosClienteAvulso>(
    campo: K,
    valor: DadosClienteAvulso[K]
  ) {
    setDados(anterior => ({
      ...anterior,
      [campo]: valor
    }));
  }

  async function carregar(mais = false) {
    setOcupado(true);
    setErro("");

    try {
      const resultado = await listarClientesAvulsos(
        mais ? cursor : undefined
      );

      setClientes(anterior => {
        const registros = mais
          ? [...anterior, ...resultado.clientes]
          : resultado.clientes;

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
        : "Falha ao consultar clientes.");
    } finally {
      setOcupado(false);
    }
  }

  function abrir(cliente?: ClienteAvulso) {
    setSelecionado(cliente);
    setDados(cliente ?? novoClienteAvulso());
    setErro("");
    setAberto(true);
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault();

    if (ocupado) return;

    setOcupado(true);
    setErro("");

    try {
      await salvarClienteAvulso(dados, selecionado?.id);
      setAberto(false);
      await carregar();
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Falha ao salvar cliente.");
    } finally {
      setOcupado(false);
    }
  }

  const filtrados = clientes.filter(item =>
    [item.nome, item.documento, item.email, item.telefone]
      .join(" ")
      .toLowerCase()
      .includes(busca.toLowerCase().trim())
  );

  return (
    <section className="fg-painel">
      <div className="receita-painel-topo">
        <div>
          <h2>Clientes avulsos</h2>
          <p>Clientes independentes das empresas licenciadas.</p>
        </div>

        <div className="receita-acoes">
          <button disabled={ocupado}
            onClick={() => void carregar()}>
            Consultar
          </button>

          <button className="receita-primario"
            disabled={ocupado}
            onClick={() => abrir()}>
            + Novo cliente
          </button>
        </div>
      </div>

      <div className="receita-filtros">
        <input
          aria-label="Pesquisar clientes"
          placeholder="Nome, documento ou contato"
          value={busca}
          onChange={e => setBusca(e.target.value)}
        />
      </div>

      {erro && !aberto && (
        <p className="receita-erro" role="alert">{erro}</p>
      )}

      {!consultado && <p>Consulte para carregar os clientes.</p>}
      {ocupado && !aberto && <p>Carregando...</p>}

      {consultado && (
        <div className="receita-tabela-wrap">
          <table className="fg-tabela">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Documento</th>
                <th>Contato</th>
                <th>Situação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map(item => (
                <tr key={item.id}>
                  <td>{item.nome}</td>
                  <td>{item.documento || "-"}</td>
                  <td>{item.email || item.telefone || "-"}</td>
                  <td>{item.ativo ? "Ativo" : "Inativo"}</td>
                  <td className="receita-acoes">
                    <button disabled={ocupado}
                      onClick={() => abrir(item)}>
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!filtrados.length && <p>Nenhum cliente encontrado.</p>}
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

      {aberto && (
        <div className="receita-overlay">
          <form className="receita-modal"
            onSubmit={salvar}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cliente-avulso-titulo">

            <header className="receita-modal-topo">
              <h2 id="cliente-avulso-titulo">
                {selecionado ? "Editar cliente" : "Novo cliente"}
              </h2>
            </header>

            <div className="receita-modal-conteudo">
              <fieldset disabled={ocupado}>
                <legend>Dados cadastrais</legend>

                <div className="receita-grid">
                  <label className="receita-largura-total">
                    Nome ou razão social
                    <input required maxLength={200}
                      value={dados.nome}
                      onChange={e => alterar("nome", e.target.value)}
                    />
                  </label>

                  <label>
                    Tipo de pessoa
                    <select value={dados.tipoPessoa}
                      onChange={e => alterar(
                        "tipoPessoa",
                        e.target.value as DadosClienteAvulso["tipoPessoa"]
                      )}>
                      <option value="fisica">Pessoa física</option>
                      <option value="juridica">Pessoa jurídica</option>
                    </select>
                  </label>

                  {([
                    ["documento", "CPF ou CNPJ", 30],
                    ["responsavel", "Responsável", 200],
                    ["telefone", "Telefone", 30],
                    ["email", "E-mail", 200]
                  ] as const).map(([campo, titulo, maximo]) => (
                    <label key={campo}>
                      {titulo}
                      <input maxLength={maximo}
                        type={campo === "email" ? "email" : "text"}
                        value={dados[campo]}
                        onChange={e => alterar(campo, e.target.value)}
                      />
                    </label>
                  ))}

                  <label>
                    Situação
                    <select
                      value={dados.ativo ? "ativo" : "inativo"}
                      onChange={e => alterar(
                        "ativo", e.target.value === "ativo"
                      )}>
                      <option value="ativo">Ativo</option>
                      <option value="inativo">Inativo</option>
                    </select>
                  </label>

                  <label className="receita-largura-total">
                    Observações
                    <textarea rows={4} maxLength={5000}
                      value={dados.observacoes}
                      onChange={e => alterar(
                        "observacoes", e.target.value
                      )}
                    />
                  </label>
                </div>
              </fieldset>
            </div>

            {erro && (
              <p className="receita-erro" role="alert">{erro}</p>
            )}

            <footer className="receita-modal-rodape">
              <button type="button" disabled={ocupado}
                onClick={() => setAberto(false)}>
                Cancelar
              </button>

              <button type="submit" disabled={ocupado}
                className="receita-primario">
                {ocupado ? "Salvando..." : "Salvar cliente"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </section>
  );
}
