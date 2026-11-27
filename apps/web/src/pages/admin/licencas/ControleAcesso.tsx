import { useState } from "react";
import type { FormEvent } from "react";

import {
  ShieldCheck,
  ShieldAlert,
  History,
  X
} from "lucide-react";

import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import type {
  Empresa,
  StatusEmpresa
} from "../../../types/empresa";

import { statusEmpresa } from "../../../types/empresa";

import type { Licenca } from "../../../types/licenca";
import { situacoesFinanceiras } from "../../../types/licenca";

import type {
  AcaoAcesso,
  HistoricoAcesso
} from "../../../types/acesso";

import {
  acoesPermitidas,
  nomesAcaoAcesso,
  destinoAcaoAcesso
} from "../../../types/acesso";

import {
  alterarAcesso,
  listarHistoricoAcesso
} from "../../../services/acesso";

import "./ControleAcesso.css";

interface Props {
  empresa: Empresa;
  licenca: Licenca;
  aoAlterar: (status: StatusEmpresa) => void;
}

export default function ControleAcesso({
  empresa,
  licenca,
  aoAlterar
}: Props) {
  const [acao, setAcao] = useState<AcaoAcesso | null>(null);
  const [justificativa, setJustificativa] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [historico, setHistorico] = useState<HistoricoAcesso[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [possuiMais, setPossuiMais] = useState(false);

  const [cursor, setCursor] = useState<
    QueryDocumentSnapshot<DocumentData> | undefined
  >();

  const autorizado =
    empresa.status === "ativa" ||
    empresa.status === "demonstracao";

  function abrirAcao(novaAcao: AcaoAcesso) {
    setAcao(novaAcao);
    setJustificativa("");
    setErro("");
    setMensagem("");
  }

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (!acao || salvando) return;

    if (!justificativa.trim()) {
      setErro("Informe a justificativa da alteração.");
      return;
    }

    setSalvando(true);
    setErro("");

    try {
      const novoStatus = await alterarAcesso(
        empresa.codigo,
        empresa.status,
        acao,
        justificativa
      );

      aoAlterar(novoStatus);
      setAcao(null);
      setMensagem("Status de acesso atualizado com sucesso.");
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Não foi possível alterar o acesso.");
    } finally {
      setSalvando(false);
    }
  }

  async function carregarHistorico(mais = false) {
    if (carregando || (mais && !cursor)) return;

    setHistoricoAberto(true);
    setCarregando(true);
    setErro("");

    if (!mais) {
      setHistorico([]);
      setCursor(undefined);
      setPossuiMais(false);
    }

    try {
      const resultado = await listarHistoricoAcesso(
        empresa.codigo,
        mais ? cursor : undefined
      );

      setHistorico(anterior => mais
        ? [
            ...anterior,
            ...resultado.historico.filter(
              item => !anterior.some(h => h.id === item.id)
            )
          ]
        : resultado.historico
      );

      setCursor(resultado.cursor);
      setPossuiMais(resultado.possuiMais);
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Não foi possível consultar o histórico.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <section className="licenca-painel acesso-painel">
      <div className="licenca-cabecalho">
        <div>
          <h2>Controle de acesso</h2>
          <small>Gerenciamento exclusivo da LC Solutions</small>
        </div>

        <span className={`empresa-status status-${empresa.status}`}>
          {statusEmpresa[empresa.status]}
        </span>
      </div>

      {mensagem && (
        <div className="empresa-sucesso">{mensagem}</div>
      )}

      {erro && !acao && !historicoAberto && (
        <div className="empresa-erro">{erro}</div>
      )}

      <div className="acesso-resumo">
        <div>
          <small>Situação financeira</small>
          <strong>
            {situacoesFinanceiras[licenca.financeiro.situacao]}
          </strong>
        </div>

        <div>
          <small>Bloqueio automático</small>
          <strong>Desabilitado</strong>
        </div>
      </div>

      <div className={`acesso-situacao ${autorizado ? "liberado" : "restrito"}`}>
        {autorizado
          ? <ShieldCheck size={32} />
          : <ShieldAlert size={32} />
        }

        <div>
          <strong>
            {autorizado
              ? "Acesso autorizado no cadastro central"
              : "Acesso não liberado no cadastro central"}
          </strong>

          <p>
            {autorizado
              ? "Empresa habilitada para os módulos autorizados."
              : "Os dados e registros da empresa permanecem preservados."}
          </p>
        </div>
      </div>

      <div className="empresa-info">
        Nenhum atraso financeiro provoca suspensão automática.
        O bloqueio efetivo dos ambientes dos clientes será
        integrado posteriormente.
      </div>

      <div className="acesso-acoes">
        <button
          type="button"
          className="empresa-secondary-button"
          disabled={salvando || carregando}
          onClick={() => void carregarHistorico()}
        >
          <History size={17} />
          Histórico de acesso
        </button>

        {acoesPermitidas[empresa.status].map(item => (
          <button
            type="button"
            key={item}
            disabled={salvando || carregando}
            className={
              item === "suspensao" || item === "desativacao"
                ? "acesso-perigo"
                : "admin-primary-button"
            }
            onClick={() => abrirAcao(item)}
          >
            {nomesAcaoAcesso[item]}
          </button>
        ))}
      </div>

      {acao && (
        <div className="empresa-form-overlay">
          <section
            className="empresa-form-modal"
            role="dialog"
            aria-modal="true"
            aria-label={nomesAcaoAcesso[acao]}
          >
            <header className="empresa-form-header">
              <h2>{nomesAcaoAcesso[acao]}</h2>

              <button
                type="button"
                aria-label="Fechar"
                disabled={salvando}
                onClick={() => setAcao(null)}
              >
                <X size={22} />
              </button>
            </header>

            <form onSubmit={confirmar}>
              <div className="empresa-form-body">
                <p>Empresa: <strong>{empresa.nomeFantasia}</strong></p>

                <div className="acesso-transicao">
                  <span className={`empresa-status status-${empresa.status}`}>
                    {statusEmpresa[empresa.status]}
                  </span>

                  <span>→</span>

                  <span className={`empresa-status status-${destinoAcaoAcesso[acao]}`}>
                    {statusEmpresa[destinoAcaoAcesso[acao]]}
                  </span>
                </div>

                <div className="empresa-form-grid">
                  <label className="empresa-full">
                    Justificativa obrigatória
                    <textarea
                      required
                      maxLength={2000}
                      rows={4}
                      disabled={salvando}
                      value={justificativa}
                      onChange={e => setJustificativa(e.target.value)}
                      placeholder="Informe o motivo desta alteração..."
                    />
                  </label>
                </div>

                <div className="empresa-info">
                  Esta operação será registrada no histórico.
                  Nenhum dado da empresa será excluído.
                </div>

                {erro && (
                  <div className="empresa-erro">{erro}</div>
                )}
              </div>

              <footer className="empresa-form-footer">
                <button
                  type="button"
                  className="empresa-secondary-button"
                  disabled={salvando}
                  onClick={() => setAcao(null)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={salvando || !justificativa.trim()}
                  className={
                    acao === "suspensao" || acao === "desativacao"
                      ? "acesso-perigo"
                      : "admin-primary-button"
                  }
                >
                  {salvando ? "Salvando..." : "Confirmar alteração"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {historicoAberto && (
        <div className="empresa-form-overlay">
          <section
            className="empresa-form-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Histórico de acesso"
          >
            <header className="empresa-form-header">
              <div>
                <h2>Histórico de acesso</h2>
                <small>{empresa.nomeFantasia}</small>
              </div>

              <button
                type="button"
                aria-label="Fechar"
                disabled={carregando}
                onClick={() => setHistoricoAberto(false)}
              >
                <X size={22} />
              </button>
            </header>

            <div className="empresa-form-body acesso-historico">
              {erro && (
                <div className="empresa-erro">{erro}</div>
              )}

              {carregando && <p>Consultando histórico...</p>}

              {!carregando && !erro && historico.length === 0 && (
                <p>Nenhuma alteração de acesso registrada.</p>
              )}

              {historico.map(item => (
                <article className="acesso-registro" key={item.id}>
                  <strong>{nomesAcaoAcesso[item.acao]}</strong>

                  <small>
                    {item.realizadoEm.toDate().toLocaleString("pt-BR", {
                      timeZone: "America/Sao_Paulo"
                    })}
                  </small>

                  <div className="acesso-transicao">
                    <span className={`empresa-status status-${item.statusAnterior}`}>
                      {statusEmpresa[item.statusAnterior]}
                    </span>

                    <span>→</span>

                    <span className={`empresa-status status-${item.statusNovo}`}>
                      {statusEmpresa[item.statusNovo]}
                    </span>
                  </div>

                  <p>{item.justificativa}</p>
                  <small>Responsável: {item.realizadoPor}</small>
                </article>
              ))}

              {possuiMais && (
                <button
                  type="button"
                  className="empresa-secondary-button"
                  disabled={carregando}
                  onClick={() => void carregarHistorico(true)}
                >
                  Carregar mais registros
                </button>
              )}
            </div>

            <footer className="empresa-form-footer">
              <button
                type="button"
                className="empresa-secondary-button"
                disabled={carregando}
                onClick={() => setHistoricoAberto(false)}
              >
                Fechar
              </button>
            </footer>
          </section>
        </div>
      )}
    </section>
  );
}
