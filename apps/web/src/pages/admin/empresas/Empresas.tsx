import { useCallback, useEffect, useState } from "react";

import {
  Building2,
  Plus,
  Search,
  Pencil,
  RefreshCw
} from "lucide-react";

import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import type { Empresa } from "../../../types/empresa";
import { statusEmpresa } from "../../../types/empresa";
import { listarEmpresas } from "../../../services/empresas";

import EmpresaFormulario from "./EmpresaFormulario";
import "./Empresas.css";

export default function Empresas() {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("todos");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [formularioAberto, setFormularioAberto] = useState(false);
  const [empresaSelecionada, setEmpresaSelecionada] =
    useState<Empresa>();

  const [cursor, setCursor] =
    useState<QueryDocumentSnapshot<DocumentData>>();

  const [possuiMais, setPossuiMais] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");

    try {
      const resultado = await listarEmpresas();

      setEmpresas(resultado.empresas);
      setCursor(resultado.cursor);
      setPossuiMais(resultado.possuiMais);
    } catch {
      setErro("Não foi possível consultar as empresas.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    let cancelado = false;

    async function carregarInicial() {
      try {
        const resultado = await listarEmpresas();

        if (cancelado) return;

        setEmpresas(resultado.empresas);
        setCursor(resultado.cursor);
        setPossuiMais(resultado.possuiMais);
      } catch {
        if (!cancelado) {
          setErro("Não foi possível consultar as empresas.");
        }
      } finally {
        if (!cancelado) {
          setCarregando(false);
        }
      }
    }

    void carregarInicial();

    return () => {
      cancelado = true;
    };
  }, []);

  async function carregarMais() {
    if (!cursor || carregando) return;

    setCarregando(true);
    setErro("");

    try {
      const resultado = await listarEmpresas(cursor);

      setEmpresas((anteriores) => [
        ...anteriores,
        ...resultado.empresas.filter(
          (empresa) =>
            !anteriores.some(
              (anterior) => anterior.codigo === empresa.codigo
            )
        )
      ]);

      setCursor(resultado.cursor);
      setPossuiMais(resultado.possuiMais);
    } catch {
      setErro("Não foi possível carregar mais empresas.");
    } finally {
      setCarregando(false);
    }
  }

  function abrirCadastro() {
    setMensagem("");
    setEmpresaSelecionada(undefined);
    setFormularioAberto(true);
  }

  function editar(empresa: Empresa) {
    setMensagem("");
    setEmpresaSelecionada(empresa);
    setFormularioAberto(true);
  }

  function cadastroSalvo() {
    setFormularioAberto(false);
    setMensagem("Empresa salva com sucesso.");
    void carregar();
  }

  const termo = busca.trim().toLowerCase();

  const filtradas = empresas.filter((empresa) => {
    const correspondeBusca = [
      empresa.nomeFantasia,
      empresa.razaoSocial,
      empresa.cnpj,
      empresa.codigo
    ].some((valor) =>
      valor.toLowerCase().includes(termo)
    );

    const correspondeStatus =
      status === "todos" || empresa.status === status;

    return correspondeBusca && correspondeStatus;
  });

  return (
    <div className="admin-page">

      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">
            GERENCIAMENTO DE CLIENTES
          </span>
          <h1>Empresas</h1>
          <p>Gerencie as empresas contratantes da LCwork.</p>
        </div>

        <button
          className="admin-primary-button"
          onClick={abrirCadastro}
        >
          <Plus size={18} />
          Nova empresa
        </button>
      </div>

      {mensagem && (
        <div className="empresa-sucesso" role="status">
          {mensagem}
        </div>
      )}

      {erro && (
        <div className="empresa-erro" role="alert">
          {erro}
        </div>
      )}

      <div className="admin-indicators">

        <article className="admin-indicator">
          <span>Empresas carregadas</span>
          <strong>{carregando ? "—" : empresas.length}</strong>
          <small>Registros consultados</small>
        </article>

        <article className="admin-indicator">
          <span>Em demonstração</span>
          <strong>
            {carregando ? "—" : empresas.filter(
              (empresa) => empresa.status === "demonstracao"
            ).length}
          </strong>
          <small>Entre os registros carregados</small>
        </article>

        <article className="admin-indicator">
          <span>Em configuração</span>
          <strong>
            {carregando ? "—" : empresas.filter(
              (empresa) => empresa.status === "configuracao"
            ).length}
          </strong>
          <small>Entre os registros carregados</small>
        </article>

      </div>

      <section className="admin-card">

        <div className="admin-card-heading">
          <h2>Empresas cadastradas</h2>

          <button
            className="admin-text-button"
            disabled={carregando}
            onClick={() => void carregar()}
          >
            <RefreshCw size={16} />
            Atualizar
          </button>
        </div>

        <div className="admin-filters">

          <div className="admin-search">
            <Search size={18} />
            <input
              aria-label="Buscar empresas"
              placeholder="Buscar nome, CNPJ ou código..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <select
            aria-label="Filtrar status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="todos">Todos os status</option>
            {Object.entries(statusEmpresa).map(([id, nome]) => (
              <option key={id} value={id}>
                {nome}
              </option>
            ))}
          </select>

        </div>

        {carregando && empresas.length === 0 ? (
          <div className="admin-empty">
            <p>Consultando empresas...</p>
          </div>
        ) : erro && empresas.length === 0 ? (
          <div className="admin-empty">
            <p>Consulta indisponível.</p>
          </div>
        ) : filtradas.length === 0 ? (
          <div className="admin-empty">
            <Building2 size={46} />
            <h3>Nenhuma empresa encontrada</h3>
            <p>
              {empresas.length === 0
                ? "Cadastre sua primeira empresa."
                : "Verifique os filtros selecionados."}
            </p>
          </div>
        ) : (
          <div className="empresa-table-wrapper">
            <table className="empresa-table">
              <thead>
                <tr>
                  <th>Empresa</th>
                  <th>Código</th>
                  <th>Status</th>
                  <th>Módulos</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {filtradas.map((empresa) => (
                  <tr key={empresa.codigo}>
                    <td>
                      <div className="empresa-table-name">
                        <div
                          className="empresa-avatar"
                          style={{
                            background:
                              empresa.identidade.corPrincipal
                          }}
                        >
                          <Building2 size={20} />
                        </div>
                        <div>
                          <strong>{empresa.nomeFantasia}</strong>
                          <small>{empresa.cnpj || "Sem CNPJ"}</small>
                        </div>
                      </div>
                    </td>

                    <td>{empresa.codigo}</td>

                    <td>
                      <span className={
                        "empresa-status status-" + empresa.status
                      }>
                        {statusEmpresa[empresa.status]}
                      </span>
                    </td>

                    <td>{empresa.modulos.length}</td>

                    <td>
                      <button
                        className="admin-icon-button"
                        title="Editar empresa"
                        aria-label={
                          "Editar " + empresa.nomeFantasia
                        }
                        onClick={() => editar(empresa)}
                      >
                        <Pencil size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {possuiMais && (
          <div className="empresa-pagination">
            <small>
              A busca considera os registros carregados.
            </small>

            <button
              className="empresa-secondary-button"
              disabled={carregando}
              onClick={() => void carregarMais()}
            >
              {carregando ? "Carregando..." : "Carregar mais"}
            </button>
          </div>
        )}

      </section>

      {formularioAberto && (
        <EmpresaFormulario
          empresa={empresaSelecionada}
          fechar={() => setFormularioAberto(false)}
          aoSalvar={cadastroSalvo}
        />
      )}

    </div>
  );
}
