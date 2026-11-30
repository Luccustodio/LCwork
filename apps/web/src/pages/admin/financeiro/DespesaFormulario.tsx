import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { X, Save } from "lucide-react";

import {
  categoriasDespesa,
  tiposDespesa,
  frequenciasDespesa,
  destinacoesDespesa,
  responsaveisDespesa,
  novaDespesa
} from "../../../types/despesa";

import type {
  DadosDespesa,
  Despesa,
  CategoriaDespesa,
  TipoDespesa,
  FrequenciaDespesa,
  DestinacaoDespesa,
  ResponsavelDespesa
} from "../../../types/despesa";

import type { Fornecedor } from "../../../types/fornecedor";
import type { Empresa } from "../../../types/empresa";

import { dataAtualBrasil } from "../../../types/cobranca";
import { formatarMoeda } from "../../../types/licenca";

import { salvarDespesa } from "../../../services/despesas";
import { listarFornecedores } from "../../../services/fornecedores";
import { listarEmpresas } from "../../../services/empresas";

import "./Fornecedores.css";
import "./Despesas.css";

interface Props {
  despesa?: Despesa;
  aoFechar: () => void;
  aoSalvar: () => void;
}

export default function DespesaFormulario({
  despesa,
  aoFechar,
  aoSalvar
}: Props) {
  const [dados, setDados] = useState<DadosDespesa>(
    despesa ?? novaDespesa(dataAtualBrasil())
  );

  const [valor, setValor] = useState(
    despesa
      ? (despesa.valorCentavos / 100).toFixed(2)
      : ""
  );

  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [empresas, setEmpresas] = useState<Empresa[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [erroConsulta, setErroConsulta] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let cancelado = false;

    async function carregarFornecedores() {
      const registros: Fornecedor[] = [];

      let pagina = await listarFornecedores();

      registros.push(...pagina.fornecedores);

      while (pagina.possuiMais && pagina.cursor && !cancelado) {
        pagina = await listarFornecedores(pagina.cursor);
        registros.push(...pagina.fornecedores);
      }

      return registros;
    }

    async function carregarEmpresas() {
      const registros: Empresa[] = [];

      let pagina = await listarEmpresas();

      registros.push(...pagina.empresas);

      while (pagina.possuiMais && pagina.cursor && !cancelado) {
        pagina = await listarEmpresas(pagina.cursor);
        registros.push(...pagina.empresas);
      }

      return registros;
    }

    Promise.all([
      carregarFornecedores(),
      carregarEmpresas()
    ])
      .then(([listaFornecedores, listaEmpresas]) => {
        if (cancelado) return;

        setFornecedores(
          listaFornecedores.filter(item =>
            item.ativo || item.id === despesa?.fornecedorId
          )
        );

        setEmpresas(listaEmpresas);
      })
      .catch(error => {
        if (cancelado) return;

        setErroConsulta(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os cadastros."
        );
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [despesa?.fornecedorId]);

  function alterar<K extends keyof DadosDespesa>(
    campo: K,
    valorCampo: DadosDespesa[K]
  ) {
    setDados(anterior => ({
      ...anterior,
      [campo]: valorCampo
    }));
  }

  function alterarDestinacao(destinacao: DestinacaoDespesa) {
    setDados(anterior => ({
      ...anterior,
      destinacao,
      empresaCodigo: destinacao === "operacional"
        ? null
        : anterior.empresaCodigo,
      responsavelPagamento: destinacao === "operacional"
        ? "lc"
        : anterior.responsavelPagamento
    }));
  }

  const valorCentavos = Math.round(Number(valor) * 100);

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando || carregando || erroConsulta) return;

    setErro("");

    if (!/^\d+(\.\d{1,2})?$/.test(valor)) {
      setErro("Informe um valor válido com até duas casas decimais.");
      return;
    }

    if (
      !Number.isSafeInteger(valorCentavos) ||
      valorCentavos <= 0
    ) {
      setErro("Informe um valor maior que zero.");
      return;
    }

    setSalvando(true);

    try {
      await salvarDespesa(
        {
          ...dados,
          valorCentavos
        },
        despesa?.id
      );

      aoSalvar();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a despesa."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="fornecedor-overlay">
      <form
        className="fornecedor-modal despesa-modal"
        onSubmit={salvar}
        role="dialog"
        aria-modal="true"
        aria-labelledby="despesa-titulo"
      >
        <header className="fornecedor-modal-header">
          <div>
            <span className="admin-eyebrow">
              LC SOLUTIONS
            </span>

            <h2 id="despesa-titulo">
              {despesa ? "Editar despesa" : "Nova despesa"}
            </h2>

            <p>
              Cadastro de custos e despesas da operação.
            </p>
          </div>

          <button
            type="button"
            className="fornecedor-fechar"
            onClick={aoFechar}
            disabled={salvando}
            aria-label="Fechar"
          >
            <X size={22} />
          </button>
        </header>

        <div className="fornecedor-scroll">
          <fieldset
            className="fornecedor-form-body"
            disabled={salvando || carregando || !!erroConsulta}
          >
            <h3>Identificação da despesa</h3>

            <label>
              Descrição *
              <input
                required
                maxLength={200}
                placeholder="Ex.: Consumo mensal do Firebase"
                value={dados.descricao}
                onChange={e => alterar("descricao", e.target.value)}
              />
            </label>

            <div className="fornecedor-form-grid">
              <label>
                Categoria *
                <select
                  value={dados.categoria}
                  onChange={e => alterar(
                    "categoria",
                    e.target.value as CategoriaDespesa
                  )}
                >
                  {Object.entries(categoriasDespesa).map(
                    ([id, titulo]) => (
                      <option key={id} value={id}>
                        {titulo}
                      </option>
                    )
                  )}
                </select>
              </label>

              <label>
                Fornecedor
                <select
                  value={dados.fornecedorId ?? ""}
                  onChange={e => alterar(
                    "fornecedorId",
                    e.target.value || null
                  )}
                >
                  <option value="">
                    Nenhum fornecedor vinculado
                  </option>

                  {fornecedores.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.nome}
                      {!item.ativo ? " (Inativo)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <h3>Classificação</h3>

            <div className="fornecedor-form-grid">
              <label>
                Comportamento do valor *
                <select
                  value={dados.tipo}
                  onChange={e => alterar(
                    "tipo",
                    e.target.value as TipoDespesa
                  )}
                >
                  {Object.entries(tiposDespesa).map(
                    ([id, titulo]) => (
                      <option key={id} value={id}>
                        {titulo}
                      </option>
                    )
                  )}
                </select>
              </label>

              <label>
                Frequência *
                <select
                  value={dados.frequencia}
                  onChange={e => alterar(
                    "frequencia",
                    e.target.value as FrequenciaDespesa
                  )}
                >
                  {Object.entries(frequenciasDespesa).map(
                    ([id, titulo]) => (
                      <option key={id} value={id}>
                        {titulo}
                      </option>
                    )
                  )}
                </select>
              </label>

              <label>
                Destinação *
                <select
                  value={dados.destinacao}
                  onChange={e => alterarDestinacao(
                    e.target.value as DestinacaoDespesa
                  )}
                >
                  {Object.entries(destinacoesDespesa).map(
                    ([id, titulo]) => (
                      <option key={id} value={id}>
                        {titulo}
                      </option>
                    )
                  )}
                </select>
              </label>

              <label>
                Empresa cliente
                <select
                  required={dados.destinacao === "direta"}
                  disabled={dados.destinacao !== "direta"}
                  value={dados.empresaCodigo ?? ""}
                  onChange={e => alterar(
                    "empresaCodigo",
                    e.target.value || null
                  )}
                >
                  <option value="">
                    {dados.destinacao === "direta"
                      ? "Selecione uma empresa"
                      : "Não se aplica"}
                  </option>

                  {empresas.map(item => (
                    <option key={item.codigo} value={item.codigo}>
                      {item.nomeFantasia} ({item.codigo})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {dados.frequencia !== "avulsa" && (
              <div className="despesa-aviso">
                A frequência será registrada, mas a geração
                automática de novas despesas ainda não está habilitada.
              </div>
            )}

            <h3>Informações financeiras</h3>

            <div className="fornecedor-form-grid">
              <label>
                Valor da despesa (R$) *
                <input
                  required
                  type="number"
                  min="0.01"
                  max="999999999.99"
                  step="0.01"
                  value={valor}
                  onChange={e => setValor(e.target.value)}
                  placeholder="0,00"
                />
              </label>

              <label>
                Responsável pelo pagamento *
                <select
                  value={dados.responsavelPagamento}
                  disabled={dados.destinacao === "operacional"}
                  onChange={e => alterar(
                    "responsavelPagamento",
                    e.target.value as ResponsavelDespesa
                  )}
                >
                  {Object.entries(responsaveisDespesa).map(
                    ([id, titulo]) => (
                      <option key={id} value={id}>
                        {titulo}
                      </option>
                    )
                  )}
                </select>
              </label>

              <label>
                Competência *
                <input
                  required
                  type="month"
                  value={dados.competencia}
                  onChange={e => alterar(
                    "competencia",
                    e.target.value
                  )}
                />
              </label>

              <label>
                Vencimento *
                <input
                  required
                  type="date"
                  value={dados.vencimento}
                  onChange={e => alterar(
                    "vencimento",
                    e.target.value
                  )}
                />
              </label>
            </div>

            {dados.responsavelPagamento === "cliente" && (
              <div className="despesa-aviso">
                Esta despesa será identificada como pagamento
                direto pelo cliente, sem saída do caixa da LC Solutions.
              </div>
            )}

            <div className="despesa-resumo">
              <div>
                <small>Valor total da despesa</small>
                <strong>
                  {formatarMoeda(
                    Number.isSafeInteger(valorCentavos)
                      && valorCentavos > 0
                      ? valorCentavos
                      : 0
                  )}
                </strong>
              </div>

              <div>
                <small>Responsável pelo pagamento</small>
                <strong>
                  {responsaveisDespesa[dados.responsavelPagamento]}
                </strong>
              </div>
            </div>

            <h3>Informações adicionais</h3>

            <label>
              Número da nota fiscal
              <input
                maxLength={100}
                value={dados.notaFiscal}
                onChange={e => alterar(
                  "notaFiscal",
                  e.target.value
                )}
              />
            </label>

            <label>
              Observações
              <textarea
                rows={4}
                maxLength={5000}
                value={dados.observacoes}
                onChange={e => alterar(
                  "observacoes",
                  e.target.value
                )}
              />
            </label>
          </fieldset>
        </div>

        {(erro || erroConsulta) && (
          <div className="fornecedor-erro" role="alert">
            {erro || erroConsulta}
          </div>
        )}

        <footer className="fornecedor-modal-footer">
          <button
            type="button"
            className="fornecedor-secundario"
            onClick={aoFechar}
            disabled={salvando}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="fornecedor-primario"
            disabled={salvando || carregando || !!erroConsulta}
          >
            <Save size={17} />

            {carregando
              ? "Carregando cadastros..."
              : salvando
                ? "Salvando..."
                : despesa
                  ? "Salvar alterações"
                  : "Cadastrar despesa"}
          </button>
        </footer>
      </form>
    </div>
  );
}
