import ComposicaoFinanceiraFormulario from "./ComposicaoFinanceiraFormulario";

import {
  composicaoLegada,
  calcularComposicao
} from "../../../types/composicaoFinanceira";

import type {
  ComposicaoFinanceira
} from "../../../types/composicaoFinanceira";

import { dataAtualBrasil } from "../../../types/cobranca";

import { useState } from "react";
import type { FormEvent } from "react";
import { X, Save, FileText, Wallet, Users } from "lucide-react";

import type { Empresa } from "../../../types/empresa";

import {
  novaLicenca,
  tiposLicenca,
  situacoesFinanceiras
} from "../../../types/licenca";

import type {
  DadosLicenca,
  Licenca,
  TipoLicenca,
  SituacaoFinanceira
} from "../../../types/licenca";

import { salvarLicenca } from "../../../services/licencas";

interface Props {
  empresa: Empresa;
  licenca: Licenca | null;
  fechar: () => void;
  aoSalvar: () => void;
}

type Aba = "contrato" | "financeiro" | "limites";

export default function LicencaFormulario({
  empresa,
  licenca,
  fechar,
  aoSalvar
}: Props) {
  const [dados, setDados] = useState<DadosLicenca>(() =>
    licenca ? {
      empresaCodigo: licenca.empresaCodigo,
      tipo: licenca.tipo,
      inicioVigencia: licenca.inicioVigencia,
      fimVigencia: licenca.fimVigencia,
      renovacaoAutomatica: licenca.renovacaoAutomatica,
      composicaoFinanceira:
        licenca.composicaoFinanceira ??
        composicaoLegada(
          licenca.financeiro.mensalidadeCentavos,
          licenca.financeiro.descontoCentavos
        ),
      financeiro: { ...licenca.financeiro },
      limites: { ...licenca.limites },
      observacoes: licenca.observacoes
    } : novaLicenca(empresa.codigo)
  );

  const [aba, setAba] = useState<Aba>("contrato");
  const [justificativa, setJustificativa] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const abas = [
    { id: "contrato" as const, nome: "Contrato", icone: FileText },
    { id: "financeiro" as const, nome: "Financeiro", icone: Wallet },
    { id: "limites" as const, nome: "Limites", icone: Users }
  ];

  function atualizar<K extends keyof DadosLicenca>(
    campo: K,
    valor: DadosLicenca[K]
  ) {
    setDados(anterior => ({
      ...anterior,
      [campo]: valor
    }));
  }

  function financeiro<K extends keyof DadosLicenca["financeiro"]>(
    campo: K,
    valor: DadosLicenca["financeiro"][K]
  ) {
    setDados(anterior => ({
      ...anterior,
      financeiro: {
        ...anterior.financeiro,
        [campo]: valor
      }
    }));
  }

  const composicao = dados.composicaoFinanceira ??
    composicaoLegada(
      dados.financeiro.mensalidadeCentavos,
      dados.financeiro.descontoCentavos
    );

  function atualizarComposicao(valor: ComposicaoFinanceira) {
    const resumo = calcularComposicao(
      valor,
      dataAtualBrasil()
    );

    setDados(anterior => ({
      ...anterior,
      composicaoFinanceira: valor,
      financeiro: {
        ...anterior.financeiro,
        mensalidadeCentavos: resumo.valorCobradoCentavos,
        descontoCentavos: resumo.descontoCentavos
      }
    }));
  }

  function limite(
    campo: "funcionarios" | "unidades",
    valor: number | null
  ) {
    setDados(anterior => ({
      ...anterior,
      limites: {
        ...anterior.limites,
        [campo]: valor
      }
    }));
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setErro("");
    setSalvando(true);

    try {
      await salvarLicenca({ ...dados, composicaoFinanceira: composicao }, justificativa.trim() || "Alteração cadastral da licença");
      aoSalvar();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a licença."
      );
    } finally {
      setSalvando(false);
    }
  }



  return (
    <div className="empresa-form-overlay">
      <form
        className="empresa-form-modal"
        onSubmit={salvar}
      >
        <header className="empresa-form-header">
          <div>
            <small>{empresa.nomeFantasia}</small>
            <h2>
              {licenca ? "Editar licença" : "Nova licença"}
            </h2>
          </div>

          <button
            type="button"
            className="empresa-secondary-button"
            disabled={salvando}
            onClick={fechar}
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </header>

        <div className="empresa-form-tabs">
          {abas.map(item => (
            <button
              key={item.id}
              type="button"
              className={aba === item.id ? "active" : ""}
              onClick={() => setAba(item.id)}
            >
              <item.icone size={17} />
              {item.nome}
            </button>
          ))}
        </div>

        <div className="empresa-form-body">

          {aba === "contrato" && (
            <div className="empresa-form-grid">

              <label className="empresa-full">
                Empresa
                <input
                  value={`${empresa.nomeFantasia} - ${empresa.codigo}`}
                  disabled
                />
              </label>

              <label>
                Tipo de licença
                <select
                  value={dados.tipo}
                  onChange={e => atualizar(
                    "tipo",
                    e.target.value as TipoLicenca
                  )}
                >
                  {Object.entries(tiposLicenca).map(
                    ([id, nome]) => (
                      <option key={id} value={id}>
                        {nome}
                      </option>
                    )
                  )}
                </select>
              </label>

              <label>
                Renovação contratual
                <select
                  value={dados.renovacaoAutomatica ? "auto" : "manual"}
                  onChange={e => atualizar(
                    "renovacaoAutomatica",
                    e.target.value === "auto"
                  )}
                >
                  <option value="manual">Manual</option>
                  <option value="auto">Automática (prevista)</option>
                </select>
              </label>

              <label>
                Início da vigência *
                <input
                  type="date"
                  value={dados.inicioVigencia}
                  onChange={e => atualizar(
                    "inicioVigencia",
                    e.target.value
                  )}
                />
              </label>

              <label>
                Fim da vigência
                <input
                  type="date"
                  min={dados.inicioVigencia}
                  value={dados.fimVigencia}
                  onChange={e => atualizar(
                    "fimVigencia",
                    e.target.value
                  )}
                />
                <small>Em branco para prazo indeterminado.</small>
              </label>

              <label className="empresa-full">
                Observações contratuais
                <textarea
                  rows={4}
                  maxLength={5000}
                  value={dados.observacoes}
                  onChange={e => atualizar(
                    "observacoes",
                    e.target.value
                  )}
                />
              </label>

            </div>
          )}

          {aba === "financeiro" && (
            <div className="empresa-form-grid">

              <ComposicaoFinanceiraFormulario
                composicao={composicao}
                aoAlterar={atualizarComposicao}
                desabilitado={salvando}
              />

              <label>
                Implantação (R$)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={dados.financeiro.implantacaoCentavos / 100}
                  onChange={e => financeiro(
                    "implantacaoCentavos",
                    Math.round(Number(e.target.value) * 100)
                  )}
                />
              </label>

              

              <label>
                Dia do vencimento
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={dados.financeiro.diaVencimento}
                  onChange={e => financeiro(
                    "diaVencimento",
                    Number(e.target.value)
                  )}
                />
              </label>

              <label className="empresa-full">
                Situação financeira
                <select
                  value={dados.financeiro.situacao}
                  onChange={e => financeiro(
                    "situacao",
                    e.target.value as SituacaoFinanceira
                  )}
                >
                  {Object.entries(situacoesFinanceiras).map(
                    ([id, nome]) => (
                      <option key={id} value={id}>
                        {nome}
                      </option>
                    )
                  )}
                </select>
              </label>

              

              <div className="empresa-info empresa-full">
                A situação financeira não suspende
                automaticamente o acesso da empresa.
              </div>

            </div>
          )}

          {aba === "limites" && (
            <div className="empresa-form-grid">

              <label>
                Limite de funcionários
                <select
                  value={dados.limites.funcionarios === null
                    ? "ilimitado" : "limitado"}
                  onChange={e => limite(
                    "funcionarios",
                    e.target.value === "ilimitado" ? null : 10
                  )}
                >
                  <option value="ilimitado">Ilimitado</option>
                  <option value="limitado">Personalizado</option>
                </select>
              </label>

              {dados.limites.funcionarios !== null && (
                <label>
                  Quantidade máxima
                  <input
                    type="number"
                    min="1"
                    value={dados.limites.funcionarios}
                    onChange={e => limite(
                      "funcionarios",
                      Number(e.target.value)
                    )}
                  />
                </label>
              )}

              <label>
                Limite de unidades
                <select
                  value={dados.limites.unidades === null
                    ? "ilimitado" : "limitado"}
                  onChange={e => limite(
                    "unidades",
                    e.target.value === "ilimitado" ? null : 1
                  )}
                >
                  <option value="ilimitado">Ilimitado</option>
                  <option value="limitado">Personalizado</option>
                </select>
              </label>

              {dados.limites.unidades !== null && (
                <label>
                  Quantidade máxima
                  <input
                    type="number"
                    min="1"
                    value={dados.limites.unidades}
                    onChange={e => limite(
                      "unidades",
                      Number(e.target.value)
                    )}
                  />
                </label>
              )}

              <div className="empresa-info empresa-full">
                Os limites fazem parte das condições contratuais.
                Sua aplicação operacional será integrada posteriormente.
              </div>

            </div>
          )}

          <div className="empresa-form-grid licenca-justificativa">
            <label className="empresa-full">
              Justificativa (opcional)
              <textarea
                rows={3}
                maxLength={2000}
                value={justificativa}
                onChange={e => setJustificativa(e.target.value)}
                placeholder="Informe detalhes adicionais, se necessário."
              />
              <small>
                Esta informação será registrada no histórico.
              </small>
            </label>
          </div>

          {erro && (
            <div className="empresa-erro">{erro}</div>
          )}

        </div>

        <footer className="empresa-form-footer">
          <button
            type="button"
            className="empresa-secondary-button"
            onClick={fechar}
            disabled={salvando}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="admin-primary-button"
            disabled={salvando}
          >
            <Save size={17} />
            {salvando ? "Salvando..." : licenca ? "Salvar alterações" : "Salvar licença"}
          </button>
        </footer>
      </form>
    </div>
  );
}
