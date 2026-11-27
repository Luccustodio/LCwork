import ControleAcesso from "./ControleAcesso";
import Financeiro from "./Financeiro";
import { useEffect, useState } from "react";
import {
  KeyRound,
  Wallet,
  Users,
  Building2,
  Pencil,
  Plus,
  RefreshCw
} from "lucide-react";

import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import type { Empresa, StatusEmpresa } from "../../../types/empresa";
import type { Licenca } from "../../../types/licenca";

import { statusEmpresa } from "../../../types/empresa";

import {
  tiposLicenca,
  situacoesFinanceiras,
  formatarMoeda
} from "../../../types/licenca";

import { listarEmpresas } from "../../../services/empresas";
import { consultarLicenca } from "../../../services/licencas";

import LicencaFormulario from "./LicencaFormulario";

import "../empresas/Empresas.css";
import "./Licencas.css";

function formatarData(data: string) {
  if (!data) return "Indeterminado";
  return data.split("-").reverse().join("/");
}

function DetalhesLicenca({
  empresa,
  aoAlterarStatus
}: {
  empresa: Empresa;
  aoAlterarStatus: (status: StatusEmpresa) => void;
}) {
  const [licenca, setLicenca] = useState<Licenca | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [formulario, setFormulario] = useState(false);

  useEffect(() => {
    let cancelado = false;

    async function carregarInicial() {
      try {
        const resultado = await consultarLicenca(empresa.codigo);

        if (!cancelado) {
          setLicenca(resultado);
        }
      } catch (error) {
        if (!cancelado) {
          setErro(error instanceof Error
            ? error.message
            : "Erro ao consultar licença.");
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }

    void carregarInicial();

    return () => {
      cancelado = true;
    };
  }, [empresa.codigo]);

  async function carregar() {
    setCarregando(true);
    setErro("");

    try {
      setLicenca(await consultarLicenca(empresa.codigo));
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Erro ao consultar licença.");
    } finally {
      setCarregando(false);
    }
  }

  async function cadastroSalvo() {
    setFormulario(false);
    setMensagem("Licença salva com sucesso.");
    await carregar();
  }

  const mensalidade = licenca
    ? licenca.financeiro.mensalidadeCentavos -
      licenca.financeiro.descontoCentavos
    : 0;

  return (
    <div className="licencas-conteudo">

      {mensagem && (
        <div className="empresa-sucesso">{mensagem}</div>
      )}

      {erro && (
        <div className="empresa-erro">{erro}</div>
      )}

      <section className="licenca-painel">
        <div className="licenca-cabecalho">
          <div>
            <h2>{empresa.nomeFantasia}</h2>
            <small>{empresa.codigo}</small>
          </div>

          <span className={`empresa-status status-${empresa.status}`}>
            {statusEmpresa[empresa.status]}
          </span>
        </div>

        <div className="licenca-acoes">
          <button
            className="empresa-secondary-button"
            disabled={carregando}
            onClick={() => void carregar()}
          >
            <RefreshCw size={16} />
            Atualizar
          </button>

          <button
            className="admin-primary-button"
            disabled={carregando || !!erro}
            onClick={() => setFormulario(true)}
          >
            {licenca ? <Pencil size={16} /> : <Plus size={16} />}
            {licenca ? "Editar licença" : "Nova licença"}
          </button>
        </div>
      </section>

      {carregando ? (
        <div className="licenca-painel licenca-vazio">
          Consultando licença...
        </div>
      ) : erro ? (
        <div className="licenca-painel licenca-vazio">
          Não foi possível consultar os dados.
        </div>
      ) : !licenca ? (
        <div className="licenca-painel licenca-vazio">
          <KeyRound size={36} />
          <h3>Nenhuma licença cadastrada</h3>
          <p>Cadastre as condições contratuais desta empresa.</p>
          <button
            className="admin-primary-button"
            onClick={() => setFormulario(true)}
          >
            <Plus size={17} />
            Cadastrar licença
          </button>
        </div>
      ) : (
        <>
          <div className="licenca-indicadores">

            <div className="licenca-indicador">
              <Wallet size={22} />
              <small>Mensalidade líquida</small>
              <strong>{formatarMoeda(mensalidade)}</strong>
            </div>

            <div className="licenca-indicador">
              <KeyRound size={22} />
              <small>Tipo de licença</small>
              <strong>{tiposLicenca[licenca.tipo]}</strong>
            </div>

            <div className="licenca-indicador">
              <Users size={22} />
              <small>Limite de funcionários</small>
              <strong>
                {licenca.limites.funcionarios ?? "Ilimitado"}
              </strong>
            </div>

            <div className="licenca-indicador">
              <Building2 size={22} />
              <small>Limite de unidades</small>
              <strong>
                {licenca.limites.unidades ?? "Ilimitado"}
              </strong>
            </div>

          </div>

          <div className="licenca-detalhes">

            <section className="licenca-painel">
              <h3>Informações contratuais</h3>

              <dl>
                <dt>Início da vigência</dt>
                <dd>{formatarData(licenca.inicioVigencia)}</dd>

                <dt>Fim da vigência</dt>
                <dd>{formatarData(licenca.fimVigencia)}</dd>

                <dt>Renovação</dt>
                <dd>
                  {licenca.renovacaoAutomatica
                    ? "Automática (prevista)"
                    : "Manual"}
                </dd>

                <dt>Observações</dt>
                <dd>{licenca.observacoes || "Nenhuma"}</dd>
              </dl>
            </section>

            <section className="licenca-painel">
              <h3>Informações financeiras</h3>

              <dl>
                <dt>Situação financeira</dt>
                <dd>
                  {situacoesFinanceiras[licenca.financeiro.situacao]}
                </dd>

                <dt>Mensalidade bruta</dt>
                <dd>
                  {formatarMoeda(licenca.financeiro.mensalidadeCentavos)}
                </dd>

                <dt>Desconto mensal</dt>
                <dd>
                  {formatarMoeda(licenca.financeiro.descontoCentavos)}
                </dd>

                <dt>Implantação</dt>
                <dd>
                  {formatarMoeda(licenca.financeiro.implantacaoCentavos)}
                </dd>

                <dt>Vencimento mensal</dt>
                <dd>Dia {licenca.financeiro.diaVencimento}</dd>

                <dt>Receita anual estimada</dt>
                <dd>{formatarMoeda(mensalidade * 12)}</dd>
              </dl>
            </section>

          </div>

          <Financeiro key={empresa.codigo} licenca={licenca} />

          <ControleAcesso
            empresa={empresa}
            licenca={licenca}
            aoAlterar={aoAlterarStatus}
          />
        </>
      )}

      {formulario && (
        <LicencaFormulario
          empresa={empresa}
          licenca={licenca}
          fechar={() => setFormulario(false)}
          aoSalvar={() => void cadastroSalvo()}
        />
      )}

    </div>
  );
}

export default function Licencas() {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [selecionada, setSelecionada] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [possuiMais, setPossuiMais] = useState(false);

  const [cursor, setCursor] = useState<
    QueryDocumentSnapshot<DocumentData> | undefined
  >();

  useEffect(() => {
    let cancelado = false;

    async function iniciar() {
      try {
        const resultado = await listarEmpresas();

        if (!cancelado) {
          setEmpresas(resultado.empresas);
          setSelecionada(resultado.empresas[0]?.codigo ?? "");
          setCursor(resultado.cursor);
          setPossuiMais(resultado.possuiMais);
        }
      } catch (error) {
        if (!cancelado) {
          setErro(error instanceof Error
            ? error.message
            : "Erro ao carregar empresas.");
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }

    void iniciar();

    return () => {
      cancelado = true;
    };
  }, []);

  async function carregarMais() {
    if (!cursor) return;

    setCarregando(true);
    setErro("");

    try {
      const resultado = await listarEmpresas(cursor);

      setEmpresas(anterior => [
        ...anterior,
        ...resultado.empresas.filter(
          item => !anterior.some(
            existente => existente.codigo === item.codigo
          )
        )
      ]);

      setCursor(resultado.cursor);
      setPossuiMais(resultado.possuiMais);
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Erro ao carregar empresas.");
    } finally {
      setCarregando(false);
    }
  }

  const empresa = empresas.find(
    item => item.codigo === selecionada
  );

  return (
    <div className="licencas-page">

      <div className="licencas-titulo">
        <h1>Licenças</h1>
        <p>Gestão de contratos e condições comerciais.</p>
      </div>

      {erro && (
        <div className="empresa-erro">{erro}</div>
      )}

      <section className="licenca-painel">
        <div className="empresa-form-grid">
          <label className="empresa-full">
            Selecione a empresa
            <select
              value={selecionada}
              disabled={carregando}
              onChange={e => setSelecionada(e.target.value)}
            >
              <option value="">Selecione...</option>

              {empresas.map(item => (
                <option key={item.codigo} value={item.codigo}>
                  {item.nomeFantasia} - {item.codigo}
                </option>
              ))}
            </select>
          </label>
        </div>

        {possuiMais && (
          <button
            className="empresa-secondary-button"
            disabled={carregando}
            onClick={() => void carregarMais()}
          >
            Carregar mais empresas
          </button>
        )}

        {carregando && <p>Carregando empresas...</p>}
      </section>

      {empresa && (
        <DetalhesLicenca
          key={empresa.codigo}
          empresa={empresa}
          aoAlterarStatus={status => {
            setEmpresas(anterior => anterior.map(item =>
              item.codigo === empresa.codigo
                ? { ...item, status }
                : item
            ));
          }}
        />
      )}

    </div>
  );
}
