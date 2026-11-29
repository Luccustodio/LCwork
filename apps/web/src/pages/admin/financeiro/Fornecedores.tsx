import { useEffect, useState } from "react";

import {
  Building2,
  Plus,
  Pencil,
  RefreshCw,
  Search,
  ChevronDown
} from "lucide-react";

import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import {
  categoriasFornecedor
} from "../../../types/fornecedor";

import type {
  Fornecedor
} from "../../../types/fornecedor";

import {
  listarFornecedores
} from "../../../services/fornecedores";

import FornecedorFormulario from "./FornecedorFormulario";

import "./Fornecedores.css";

export default function Fornecedores() {
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);

  const [cursor, setCursor] = useState<
    QueryDocumentSnapshot<DocumentData> | undefined
  >();

  const [possuiMais, setPossuiMais] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("todas");
  const [status, setStatus] = useState("todos");

  const [formularioAberto, setFormularioAberto] = useState(false);
  const [selecionado, setSelecionado] = useState<Fornecedor>();

  useEffect(() => {
    let cancelado = false;

    listarFornecedores()
      .then(resultado => {
        if (cancelado) return;

        setFornecedores(resultado.fornecedores);
        setCursor(resultado.cursor);
        setPossuiMais(resultado.possuiMais);
      })
      .catch(error => {
        if (cancelado) return;

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os fornecedores."
        );
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });

    return () => {
      cancelado = true;
    };
  }, []);

  async function carregar(mais = false) {
    if (carregando) return;
    if (mais && (!possuiMais || !cursor)) return;

    setCarregando(true);
    setErro("");

    try {
      const resultado = await listarFornecedores(
        mais ? cursor : undefined
      );

      setFornecedores(anteriores => {
        if (!mais) return resultado.fornecedores;

        const registros = new Map(
          anteriores.map(item => [item.id, item])
        );

        resultado.fornecedores.forEach(item => {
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
          : "Não foi possível carregar os fornecedores."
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

  const filtrados = fornecedores.filter(item => {
    const correspondeBusca =
      !termo ||
      [
        item.nome,
        item.razaoSocial,
        item.documento,
        item.responsavel,
        item.email
      ].some(valor => normalizar(valor).includes(termo));

    const correspondeCategoria =
      categoria === "todas" ||
      item.categoria === categoria;

    const correspondeStatus =
      status === "todos" ||
      (status === "ativos" && item.ativo) ||
      (status === "inativos" && !item.ativo);

    return correspondeBusca
      && correspondeCategoria
      && correspondeStatus;
  });

  const ativos = fornecedores.filter(item => item.ativo).length;
  const inativos = fornecedores.length - ativos;

  function novo() {
    setSelecionado(undefined);
    setMensagem("");
    setFormularioAberto(true);
  }

  function editar(fornecedor: Fornecedor) {
    setSelecionado(fornecedor);
    setMensagem("");
    setFormularioAberto(true);
  }

  function cadastroSalvo() {
    setMensagem(
      selecionado
        ? "Fornecedor atualizado com sucesso."
        : "Fornecedor cadastrado com sucesso."
    );

    setFormularioAberto(false);
    setSelecionado(undefined);

    void carregar();
  }

  return (
    <div className="fornecedores-page">

      <section className="fg-painel fornecedor-cabecalho">
        <div>
          <h2>Fornecedores</h2>
          <p>
            Gerencie os parceiros e prestadores de serviços
            da LC Solutions.
          </p>
        </div>

        <div className="fornecedor-acoes">
          <button
            type="button"
            className="fornecedor-secundario"
            onClick={() => void carregar()}
            disabled={carregando}
          >
            <RefreshCw size={16} />
            Atualizar
          </button>

          <button
            type="button"
            className="fornecedor-primario"
            onClick={novo}
            disabled={carregando}
          >
            <Plus size={18} />
            Novo fornecedor
          </button>
        </div>
      </section>

      <div className="fornecedor-indicadores">
        <article className="fg-indicador">
          <div className="fg-icone">
            <Building2 size={22} />
          </div>
          <small>Fornecedores carregados</small>
          <strong>{fornecedores.length}</strong>
        </article>

        <article className="fg-indicador">
          <div className="fg-icone positivo">
            <Building2 size={22} />
          </div>
          <small>Ativos carregados</small>
          <strong>{ativos}</strong>
        </article>

        <article className="fg-indicador">
          <div className="fg-icone">
            <Building2 size={22} />
          </div>
          <small>Inativos carregados</small>
          <strong>{inativos}</strong>
        </article>
      </div>

      {mensagem && (
        <div className="fornecedor-sucesso" role="status">
          {mensagem}
        </div>
      )}

      {erro && (
        <div className="fornecedor-erro fornecedor-erro-lista" role="alert">
          {erro}
        </div>
      )}

      <section className="fg-painel">

        <div className="fornecedor-filtros">
          <div className="fornecedor-busca">
            <Search size={18} />

            <input
              aria-label="Pesquisar fornecedores"
              placeholder="Pesquisar nome, documento ou contato..."
              value={busca}
              onChange={e => setBusca(e.target.value)}
            />
          </div>

          <select
            aria-label="Filtrar categoria"
            value={categoria}
            onChange={e => setCategoria(e.target.value)}
          >
            <option value="todas">
              Todas as categorias
            </option>

            {Object.entries(categoriasFornecedor).map(
              ([id, titulo]) => (
                <option key={id} value={id}>
                  {titulo}
                </option>
              )
            )}
          </select>

          <select
            aria-label="Filtrar status"
            value={status}
            onChange={e => setStatus(e.target.value)}
          >
            <option value="todos">Todos os status</option>
            <option value="ativos">Ativos</option>
            <option value="inativos">Inativos</option>
          </select>
        </div>

        {carregando && fornecedores.length === 0 ? (
          <div className="fg-vazio">
            <RefreshCw size={30} />
            <p>Carregando fornecedores...</p>
          </div>
        ) : erro && fornecedores.length === 0 ? (
          <div className="fg-vazio">
            <p>Não foi possível consultar os fornecedores.</p>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="fg-vazio">
            <Building2 size={36} />

            <h3>Nenhum fornecedor encontrado</h3>

            <p>
              {fornecedores.length === 0 && !possuiMais
                ? "Cadastre seu primeiro fornecedor."
                : "Altere os filtros ou carregue mais registros."}
            </p>
          </div>
        ) : (
          <div className="fornecedor-tabela-wrapper">
            <table className="fornecedor-tabela">
              <thead>
                <tr>
                  <th>Fornecedor</th>
                  <th>Categoria</th>
                  <th>Documento</th>
                  <th>Contato</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {filtrados.map(item => (
                  <tr key={item.id}>
                    <td>
                      <div className="fornecedor-identidade">
                        <div className="fornecedor-avatar">
                          <Building2 size={20} />
                        </div>

                        <div>
                          <strong>{item.nome}</strong>

                          {item.razaoSocial && (
                            <small>{item.razaoSocial}</small>
                          )}
                        </div>
                      </div>
                    </td>

                    <td>
                      {categoriasFornecedor[item.categoria]}
                    </td>

                    <td>{item.documento || "—"}</td>

                    <td>
                      <div className="fornecedor-contato">
                        <span>
                          {item.responsavel || item.email || "—"}
                        </span>

                        {item.telefone && (
                          <small>{item.telefone}</small>
                        )}
                      </div>
                    </td>

                    <td>
                      <span className={
                        `fornecedor-status ${item.ativo ? "ativo" : "inativo"}`
                      }>
                        {item.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="fornecedor-secundario"
                        onClick={() => editar(item)}
                        disabled={carregando}
                        aria-label={`Editar ${item.nome}`}
                      >
                        <Pencil size={15} />
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="fornecedor-paginacao">
          <small>
            Exibindo {filtrados.length} de {fornecedores.length}
            {" "}registros carregados.
            {possuiMais && " Existem possíveis registros adicionais."}
          </small>

          {possuiMais && (
            <button
              type="button"
              className="fornecedor-secundario"
              onClick={() => void carregar(true)}
              disabled={carregando}
            >
              <ChevronDown size={17} />
              {carregando ? "Carregando..." : "Carregar mais"}
            </button>
          )}
        </div>
      </section>

      {formularioAberto && (
        <FornecedorFormulario
          fornecedor={selecionado}
          aoFechar={() => setFormularioAberto(false)}
          aoSalvar={cadastroSalvo}
        />
      )}
    </div>
  );
}
