import { useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";

import {
  novaReceita,
  categoriasReceita,
  vinculosReceita
} from "../../../types/receita";

import type {
  Receita,
  DadosReceita,
  VinculoReceita,
  CategoriaReceita
} from "../../../types/receita";

import { salvarReceita } from "../../../services/receitas";
import { formatarMoeda } from "../../../types/licenca";

import "./Receitas.css";

interface Opcao {
  id: string;
  nome: string;
}

interface Props {
  receita?: Receita;
  empresas: Opcao[];
  clientes: Opcao[];
  aoFechar: () => void;
  aoSalvar: () => void;
}

function converterValor(valor: string) {
  const texto = valor.trim().replace(",", ".");

  if (!/^\d+(\.\d{1,2})?$/.test(texto)) {
    return NaN;
  }

  return Math.round(Number(texto) * 100);
}

export default function ReceitaFormulario({
  receita,
  empresas,
  clientes,
  aoFechar,
  aoSalvar
}: Props) {
  const [dados, setDados] = useState<DadosReceita>(
    () => receita ?? novaReceita()
  );

  const [valor, setValor] = useState(
    () => receita
      ? (receita.valorOriginalCentavos / 100).toFixed(2)
      : ""
  );

  const [desconto, setDesconto] = useState(
    () => receita
      ? (receita.descontoCentavos / 100).toFixed(2)
      : "0"
  );

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  function alterar<K extends keyof DadosReceita>(
    campo: K,
    valor: DadosReceita[K]
  ) {
    setDados(anterior => ({
      ...anterior,
      [campo]: valor
    }));
  }

  function alterarVinculo(vinculo: VinculoReceita) {
    setDados(anterior => ({
      ...anterior,
      vinculo,
      empresaCodigo: null,
      clienteAvulsoId: null
    }));
  }

  const bruto = converterValor(valor);
  const descontoCentavos = converterValor(desconto);
  const liquido = bruto - descontoCentavos;

  async function salvar(evento: FormEvent) {
    evento.preventDefault();

    if (salvando) return;

    setErro("");

    if (
      !Number.isSafeInteger(bruto) ||
      bruto <= 0 ||
      !Number.isSafeInteger(descontoCentavos) ||
      descontoCentavos < 0 ||
      liquido < 0
    ) {
      setErro("Informe valores financeiros válidos.");
      return;
    }

    setSalvando(true);

    try {
      await salvarReceita({
        ...dados,
        valorOriginalCentavos: bruto,
        descontoCentavos
      }, receita?.id);

      aoSalvar();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a receita."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="receita-overlay">
      <form
        className="receita-modal"
        onSubmit={salvar}
        role="dialog"
        aria-modal="true"
        aria-labelledby="receita-titulo"
      >
        <header className="receita-modal-topo">
          <div>
            <small>LC SOLUTIONS</small>
            <h2 id="receita-titulo">
              {receita ? "Editar receita" : "Nova receita"}
            </h2>
            <p>Cadastro de receita independente.</p>
          </div>

          <button
            type="button"
            aria-label="Fechar"
            disabled={salvando}
            onClick={aoFechar}
          >
            <X size={20} />
          </button>
        </header>

        <div className="receita-modal-conteudo">
          <fieldset disabled={salvando}>
            <legend>Identificação</legend>

            <div className="receita-grid">
              <label>
                Tipo de vínculo
                <select
                  value={dados.vinculo}
                  onChange={e => alterarVinculo(
                    e.target.value as VinculoReceita
                  )}
                >
                  {Object.entries(vinculosReceita).map(
                    ([id, nome]) => (
                      <option key={id} value={id}>{nome}</option>
                    )
                  )}
                </select>
              </label>

              {dados.vinculo === "empresa" && (
                <label>
                  Empresa
                  <select
                    required
                    value={dados.empresaCodigo ?? ""}
                    onChange={e => alterar(
                      "empresaCodigo", e.target.value || null
                    )}
                  >
                    <option value="">Selecione</option>
                    {empresas.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.nome}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {dados.vinculo === "clienteAvulso" && (
                <label>
                  Cliente avulso
                  <select
                    required
                    value={dados.clienteAvulsoId ?? ""}
                    onChange={e => alterar(
                      "clienteAvulsoId", e.target.value || null
                    )}
                  >
                    <option value="">Selecione</option>
                    {clientes.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.nome}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="receita-largura-total">
                Descrição
                <input
                  required
                  maxLength={200}
                  value={dados.descricao}
                  onChange={e => alterar(
                    "descricao", e.target.value
                  )}
                />
              </label>

              <label>
                Categoria
                <select
                  value={dados.categoria}
                  onChange={e => alterar(
                    "categoria",
                    e.target.value as CategoriaReceita
                  )}
                >
                  {Object.entries(categoriasReceita).map(
                    ([id, nome]) => (
                      <option key={id} value={id}>{nome}</option>
                    )
                  )}
                </select>
              </label>

              <label>
                Nota fiscal
                <input
                  maxLength={100}
                  value={dados.notaFiscal}
                  onChange={e => alterar(
                    "notaFiscal", e.target.value
                  )}
                />
              </label>
            </div>
          </fieldset>

          <fieldset disabled={salvando}>
            <legend>Informações financeiras</legend>

            <div className="receita-grid">
              <label>
                Competência
                <input
                  required
                  type="month"
                  value={dados.competencia}
                  onChange={e => alterar(
                    "competencia", e.target.value
                  )}
                />
              </label>

              <label>
                Vencimento
                <input
                  required
                  type="date"
                  value={dados.vencimento}
                  onChange={e => alterar(
                    "vencimento", e.target.value
                  )}
                />
              </label>

              <label>
                Valor original (R$)
                <input
                  required
                  inputMode="decimal"
                  value={valor}
                  onChange={e => setValor(e.target.value)}
                />
              </label>

              <label>
                Desconto (R$)
                <input
                  required
                  inputMode="decimal"
                  value={desconto}
                  onChange={e => setDesconto(e.target.value)}
                />
              </label>
            </div>

            <div className="receita-valor-liquido">
              <span>Valor líquido</span>
              <strong>
                {Number.isSafeInteger(liquido) && liquido >= 0
                  ? formatarMoeda(liquido)
                  : "Valor inválido"}
              </strong>
            </div>
          </fieldset>

          <fieldset disabled={salvando}>
            <legend>Informações adicionais</legend>

            <label>
              Observações
              <textarea
                rows={4}
                maxLength={5000}
                value={dados.observacoes}
                onChange={e => alterar(
                  "observacoes", e.target.value
                )}
              />
            </label>
          </fieldset>
        </div>

        {erro && (
          <div className="receita-erro" role="alert">
            {erro}
          </div>
        )}

        <footer className="receita-modal-rodape">
          <button
            type="button"
            disabled={salvando}
            onClick={aoFechar}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="receita-primario"
            disabled={salvando}
          >
            {salvando ? "Salvando..." : "Salvar receita"}
          </button>
        </footer>
      </form>
    </div>
  );
}
