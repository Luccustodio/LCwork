import { useEffect, useState } from "react";

import {
  MapPin,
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
import type { Unidade } from "../../../types/unidade";

import { listarEmpresas } from "../../../services/empresas";
import { listarUnidades } from "../../../services/unidades";

import UnidadeFormulario from "./UnidadeFormulario";

import "../empresas/Empresas.css";
import "./Unidades.css";

function ListaUnidades({ empresa }: { empresa: Empresa }) {
  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("todos");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [formularioAberto, setFormularioAberto] = useState(false);
  const [selecionada, setSelecionada] = useState<Unidade>();

  const [cursor, setCursor] =
    useState<QueryDocumentSnapshot<DocumentData>>();

  const [possuiMais, setPossuiMais] = useState(false);

  useEffect(() => {
    let cancelado = false;

    async function iniciar() {
      try {
        const resultado = await listarUnidades(empresa.codigo);

        if (cancelado) return;

        setUnidades(resultado.unidades);
        setCursor(resultado.cursor);
        setPossuiMais(resultado.possuiMais);
      } catch {
        if (!cancelado) {
          setErro("Não foi possível consultar as unidades.");
        }
      } finally {
        if (!cancelado) {
          setCarregando(false);
        }
      }
    }

    void iniciar();

    return () => {
      cancelado = true;
    };
  }, [empresa.codigo]);

  async function carregar(mais = false) {
    setCarregando(true);
    setErro("");

    try {
      const resultado = await listarUnidades(
        empresa.codigo,
        mais ? cursor : undefined
      );

      setUnidades((anteriores) =>
        mais
          ? [
              ...anteriores,
              ...resultado.unidades.filter(
                (item) =>
                  !anteriores.some(
                    (anterior) => anterior.codigo === item.codigo
                  )
              )
            ]
          : resultado.unidades
      );

      setCursor(resultado.cursor);
      setPossuiMais(resultado.possuiMais);
    } catch {
      setErro("Não foi possível consultar as unidades.");
    } finally {
      setCarregando(false);
    }
  }

  function abrirFormulario(unidade?: Unidade) {
    setSelecionada(unidade);
    setMensagem("");
    setFormularioAberto(true);
  }

  const termo = busca.trim().toLowerCase();

  const filtradas = unidades.filter((unidade) => {
    const correspondeBusca = [
      unidade.nome,
      unidade.codigo,
      unidade.shopping,
      unidade.numeroLoja,
      unidade.endereco.cidade
    ].some((valor) =>
      valor.toLowerCase().includes(termo)
    );

    const correspondeStatus =
      status === "todos" ||
      (status === "ativas" && unidade.ativo) ||
      (status === "inativas" && !unidade.ativo);

    return correspondeBusca && correspondeStatus;
  });

  return (
    <>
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
          <span>Unidades carregadas</span>
          <strong>{carregando ? "—" : unidades.length}</strong>
          <small>Registros consultados</small>
        </article>

        <article className="admin-indicator">
          <span>Unidades ativas</span>
          <strong>
            {carregando ? "—" : unidades.filter(
              (item) => item.ativo
            ).length}
          </strong>
          <small>Entre os registros carregados</small>
        </article>

        <article className="admin-indicator">
          <span>Unidades inativas</span>
          <strong>
            {carregando ? "—" : unidades.filter(
              (item) => !item.ativo
            ).length}
          </strong>
          <small>Entre os registros carregados</small>
        </article>

      </div>

      <section className="admin-card">

        <div className="admin-card-heading">
          <h2>Unidades de {empresa.nomeFantasia}</h2>

          <div className="unidade-acoes">
            <button
              className="admin-text-button"
              disabled={carregando}
              onClick={() => void carregar()}
            >
              <RefreshCw size={16} />
              Atualizar
            </button>

            <button
              className="admin-primary-button"
              onClick={() => abrirFormulario()}
            >
              <Plus size={18} />
              Nova unidade
            </button>
          </div>
        </div>

        <div className="admin-filters">

          <div className="admin-search">
            <Search size={18} />
            <input
              aria-label="Buscar unidades"
              placeholder="Buscar unidade, código ou shopping..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <select
            aria-label="Filtrar unidades"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="todos">Todos os status</option>
            <option value="ativas">Ativas</option>
            <option value="inativas">Inativas</option>
          </select>

        </div>

        {carregando && unidades.length === 0 ? (
          <div className="admin-empty">
            <p>Consultando unidades...</p>
          </div>
        ) : erro && unidades.length === 0 ? (
          <div className="admin-empty">
            <p>Consulta indisponível.</p>
          </div>
        ) : filtradas.length === 0 ? (
          <div className="admin-empty">
            <MapPin size={46} />
            <h3>Nenhuma unidade encontrada</h3>
            <p>
              {unidades.length === 0
                ? "Cadastre a primeira unidade desta empresa."
                : "Verifique os filtros selecionados."}
            </p>
          </div>
        ) : (
          <div className="empresa-table-wrapper">
            <table className="empresa-table">
              <thead>
                <tr>
                  <th>Unidade</th>
                  <th>Código</th>
                  <th>Localização</th>
                  <th>Raio GPS</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {filtradas.map((unidade) => (
                  <tr key={unidade.codigo}>
                    <td>
                      <div className="empresa-table-name">
                        <div
                          className="empresa-avatar"
                          style={{ background: "#285778" }}
                        >
                          <MapPin size={20} />
                        </div>

                        <div>
                          <strong>{unidade.nome}</strong>
                          <small>
                            {unidade.shopping || "Unidade independente"}
                            {unidade.numeroLoja
                              ? " · Loja " + unidade.numeroLoja
                              : ""}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>{unidade.codigo}</td>

                    <td>
                      {[
                        unidade.endereco.cidade,
                        unidade.endereco.estado
                      ].filter(Boolean).join(" - ") || "Não informada"}
                    </td>

                    <td>{unidade.ponto.raioMetros} m</td>

                    <td>
                      <span className={
                        "empresa-status " +
                        (unidade.ativo
                          ? "status-ativa"
                          : "status-inativa")
                      }>
                        {unidade.ativo ? "Ativa" : "Inativa"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="admin-icon-button"
                        aria-label={"Editar " + unidade.nome}
                        title="Editar unidade"
                        onClick={() => abrirFormulario(unidade)}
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
              onClick={() => void carregar(true)}
            >
              Carregar mais
            </button>
          </div>
        )}

      </section>

      {formularioAberto && (
        <UnidadeFormulario
          empresaCodigo={empresa.codigo}
          empresaNome={empresa.nomeFantasia}
          unidade={selecionada}
          fechar={() => setFormularioAberto(false)}
          aoSalvar={() => {
            setFormularioAberto(false);
            setMensagem("Unidade salva com sucesso.");
            void carregar();
          }}
        />
      )}
    </>
  );
}

export default function Unidades() {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [empresaCodigo, setEmpresaCodigo] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [cursor, setCursor] =
    useState<QueryDocumentSnapshot<DocumentData>>();

  const [possuiMais, setPossuiMais] = useState(false);

  useEffect(() => {
    let cancelado = false;

    async function iniciar() {
      try {
        const resultado = await listarEmpresas();

        if (cancelado) return;

        setEmpresas(resultado.empresas);
        setCursor(resultado.cursor);
        setPossuiMais(resultado.possuiMais);
        setEmpresaCodigo(resultado.empresas[0]?.codigo || "");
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

    void iniciar();

    return () => {
      cancelado = true;
    };
  }, []);

  async function carregarMaisEmpresas() {
    if (!cursor || carregando) return;

    setCarregando(true);
    setErro("");

    try {
      const resultado = await listarEmpresas(cursor);

      setEmpresas((anteriores) => [
        ...anteriores,
        ...resultado.empresas.filter(
          (item) =>
            !anteriores.some(
              (anterior) => anterior.codigo === item.codigo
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

  const empresa = empresas.find(
    (item) => item.codigo === empresaCodigo
  );

  return (
    <div className="admin-page">

      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">
            GERENCIAMENTO DE FILIAIS
          </span>
          <h1>Unidades</h1>
          <p>
            Gerencie as unidades das empresas contratantes.
          </p>
        </div>
      </div>

      {erro && (
        <div className="empresa-erro" role="alert">
          {erro}
        </div>
      )}

      <section className="admin-card">
        <div className="unidade-seletor">

          <label>
            Empresa contratante

            <select
              value={empresaCodigo}
              disabled={carregando}
              onChange={(e) => setEmpresaCodigo(e.target.value)}
            >
              <option value="">
                {carregando
                  ? "Carregando empresas..."
                  : "Selecione uma empresa"}
              </option>

              {empresas.map((item) => (
                <option key={item.codigo} value={item.codigo}>
                  {item.nomeFantasia} ({item.codigo})
                </option>
              ))}
            </select>
          </label>

          {possuiMais && (
            <button
              className="empresa-secondary-button"
              disabled={carregando}
              onClick={() => void carregarMaisEmpresas()}
            >
              Carregar mais empresas
            </button>
          )}

        </div>
      </section>

      {empresa ? (
        <ListaUnidades
          key={empresa.codigo}
          empresa={empresa}
        />
      ) : (
        <section className="admin-card admin-empty">
          <MapPin size={42} />
          <h3>Selecione uma empresa</h3>
          <p>
            Escolha uma empresa para gerenciar suas unidades.
          </p>
        </section>
      )}

    </div>
  );
}
