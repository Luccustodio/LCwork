import { useState } from "react";
import type { FormEvent } from "react";
import { X, Save } from "lucide-react";

import {
  categoriasFornecedor,
  novoFornecedor
} from "../../../types/fornecedor";

import type {
  DadosFornecedor,
  Fornecedor,
  CategoriaFornecedor
} from "../../../types/fornecedor";

import { salvarFornecedor } from "../../../services/fornecedores";

import "./Fornecedores.css";

interface Props {
  fornecedor?: Fornecedor;
  aoFechar: () => void;
  aoSalvar: () => void;
}

export default function FornecedorFormulario({
  fornecedor,
  aoFechar,
  aoSalvar
}: Props) {
  const [dados, setDados] = useState<DadosFornecedor>(
    fornecedor ?? novoFornecedor()
  );

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  function alterar<K extends keyof DadosFornecedor>(
    campo: K,
    valor: DadosFornecedor[K]
  ) {
    setDados(anterior => ({
      ...anterior,
      [campo]: valor
    }));
  }

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando) return;

    setSalvando(true);
    setErro("");

    try {
      await salvarFornecedor(dados, fornecedor?.id);
      aoSalvar();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar o fornecedor."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="fornecedor-overlay">
      <form
        className="fornecedor-modal"
        onSubmit={salvar}
        role="dialog"
        aria-modal="true"
        aria-labelledby="fornecedor-titulo"
      >
        <header className="fornecedor-modal-header">
          <div>
            <span className="admin-eyebrow">
              LC SOLUTIONS
            </span>

            <h2 id="fornecedor-titulo">
              {fornecedor
                ? "Editar fornecedor"
                : "Novo fornecedor"}
            </h2>

            <p>
              Cadastro de parceiros e prestadores de serviços.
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

        <div className="fornecedor-scroll"><fieldset className="fornecedor-form-body" disabled={salvando}>
          <h3>Identificação</h3>

          <div className="fornecedor-form-grid">
            <label>
              Nome do fornecedor *
              <input
                required
                maxLength={150}
                value={dados.nome}
                onChange={e => alterar("nome", e.target.value)}
                placeholder="Ex.: Google Cloud"
              />
            </label>

            <label>
              Razão social
              <input
                maxLength={200}
                value={dados.razaoSocial}
                onChange={e => alterar("razaoSocial", e.target.value)}
              />
            </label>

            <label>
              CPF, CNPJ ou documento
              <input
                maxLength={30}
                value={dados.documento}
                onChange={e => alterar("documento", e.target.value)}
              />
            </label>

            <label>
              Categoria *
              <select
                required
                value={dados.categoria}
                onChange={e => alterar(
                  "categoria",
                  e.target.value as CategoriaFornecedor
                )}
              >
                {Object.entries(categoriasFornecedor).map(
                  ([id, titulo]) => (
                    <option key={id} value={id}>
                      {titulo}
                    </option>
                  )
                )}
              </select>
            </label>
          </div>

          <h3>Informações de contato</h3>

          <div className="fornecedor-form-grid">
            <label>
              Responsável pelo contato
              <input
                maxLength={150}
                value={dados.responsavel}
                onChange={e => alterar("responsavel", e.target.value)}
              />
            </label>

            <label>
              Telefone
              <input
                type="tel"
                maxLength={40}
                value={dados.telefone}
                onChange={e => alterar("telefone", e.target.value)}
              />
            </label>

            <label>
              E-mail
              <input
                type="email"
                maxLength={200}
                value={dados.email}
                onChange={e => alterar("email", e.target.value)}
              />
            </label>

            <label>
              Site
              <input
                type="url"
                maxLength={500}
                placeholder="https://"
                value={dados.site}
                onChange={e => alterar("site", e.target.value)}
              />
            </label>
          </div>

          <h3>Informações adicionais</h3>

          <label>
            Observações
            <textarea
              rows={4}
              maxLength={5000}
              value={dados.observacoes}
              onChange={e => alterar("observacoes", e.target.value)}
            />
          </label>

          <label className="fornecedor-checkbox">
            <input
              type="checkbox"
              checked={dados.ativo}
              onChange={e => alterar("ativo", e.target.checked)}
            />
            <div>
              <strong>Fornecedor ativo</strong>
              <small>
                Disponível para vinculação a novas despesas.
              </small>
            </div>
          </label>
        </fieldset></div>

        {erro && (
          <div className="fornecedor-erro" role="alert">
            {erro}
          </div>
        )}

        <footer className="fornecedor-modal-footer">
          <button
            type="button"
            className="fornecedor-secundario"
            disabled={salvando}
            onClick={aoFechar}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="fornecedor-primario"
            disabled={salvando}
          >
            <Save size={17} />
            {salvando
              ? "Salvando..."
              : fornecedor
                ? "Salvar alterações"
                : "Cadastrar fornecedor"}
          </button>
        </footer>
      </form>
    </div>
  );
}
