import { Plus, Trash2 } from "lucide-react";

import {
  categoriasComponentes,
  responsaveisPagamento,
  novoComponente,
  novoDesconto,
  calcularComposicao
} from "../../../types/composicaoFinanceira";

import type {
  ComposicaoFinanceira,
  ComponenteFinanceiro,
  DescontoFinanceiro,
  CategoriaComponente,
  ResponsavelPagamento,
  TipoDesconto
} from "../../../types/composicaoFinanceira";

import { formatarMoeda } from "../../../types/licenca";
import { dataAtualBrasil } from "../../../types/cobranca";

import "./ComposicaoFinanceira.css";

interface Props {
  composicao: ComposicaoFinanceira;
  aoAlterar: (valor: ComposicaoFinanceira) => void;
  desabilitado?: boolean;
}

export default function ComposicaoFinanceiraFormulario({
  composicao,
  aoAlterar,
  desabilitado = false
}: Props) {
  const resumo = calcularComposicao(
    composicao,
    dataAtualBrasil()
  );

  function atualizarComponente(
    id: string,
    alteracao: Partial<ComponenteFinanceiro>
  ) {
    aoAlterar({
      ...composicao,
      componentes: composicao.componentes.map(item =>
        item.id === id ? { ...item, ...alteracao } : item
      )
    });
  }

  function atualizarDesconto(
    id: string,
    alteracao: Partial<DescontoFinanceiro>
  ) {
    aoAlterar({
      ...composicao,
      descontos: composicao.descontos.map(item =>
        item.id === id ? { ...item, ...alteracao } : item
      )
    });
  }

  return (
    <fieldset
      className="composicao-financeira empresa-full"
      disabled={desabilitado}
    >
      <div className="composicao-cabecalho">
        <div>
          <h3>Composição contratual</h3>
          <small>Serviços, fornecedores e custos mensais</small>
        </div>

        <button
          type="button"
          className="empresa-secondary-button"
          onClick={() => aoAlterar({
            ...composicao,
            componentes: [
              ...composicao.componentes,
              novoComponente()
            ]
          })}
        >
          <Plus size={16} /> Adicionar componente
        </button>
      </div>

      {composicao.componentes.map(item => (
        <article className="composicao-item" key={item.id}>
          <div className="composicao-cabecalho">
            <strong>
              {item.descricao || "Novo componente"}
            </strong>

            <button
              type="button"
              className="composicao-remover"
              aria-label="Remover componente"
              onClick={() => aoAlterar({
                ...composicao,
                componentes: composicao.componentes.filter(
                  c => c.id !== item.id
                )
              })}
            >
              <Trash2 size={17} />
            </button>
          </div>

          <div className="empresa-form-grid">
            <label className="empresa-full">
              Descrição *
              <input
                required
                maxLength={150}
                value={item.descricao}
                onChange={e => atualizarComponente(item.id, {
                  descricao: e.target.value
                })}
              />
            </label>

            <label>
              Categoria
              <select
                value={item.categoria}
                onChange={e => atualizarComponente(item.id, {
                  categoria: e.target.value as CategoriaComponente
                })}
              >
                {Object.entries(categoriasComponentes).map(
                  ([id, nome]) => (
                    <option key={id} value={id}>{nome}</option>
                  )
                )}
              </select>
            </label>

            <label>
              Fornecedor
              <input
                maxLength={150}
                value={item.fornecedor}
                placeholder="Ex.: Google Firebase"
                onChange={e => atualizarComponente(item.id, {
                  fornecedor: e.target.value
                })}
              />
            </label>

            <label>
              Valor contratual (R$)
              <input
                type="number"
                min="0"
                max="999999999.99"
                step="0.01"
                value={item.valorCobradoCentavos / 100}
                onChange={e => atualizarComponente(item.id, {
                  valorCobradoCentavos:
                    Math.round(Number(e.target.value) * 100)
                })}
              />
            </label>

            <label>
              Custo estimado do fornecedor (R$)
              <input
                type="number"
                min="0"
                max="999999999.99"
                step="0.01"
                value={item.custoEstimadoCentavos / 100}
                onChange={e => atualizarComponente(item.id, {
                  custoEstimadoCentavos:
                    Math.round(Number(e.target.value) * 100)
                })}
              />
            </label>

            <label className="empresa-full">
              Responsável pelo pagamento
              <select
                value={item.responsavelPagamento}
                onChange={e => atualizarComponente(item.id, {
                  responsavelPagamento:
                    e.target.value as ResponsavelPagamento
                })}
              >
                {Object.entries(responsaveisPagamento).map(
                  ([id, nome]) => (
                    <option key={id} value={id}>{nome}</option>
                  )
                )}
              </select>
            </label>

            {item.responsavelPagamento === "cliente" && (
              <div className="empresa-info empresa-full">
                Este componente não será cobrado pela LC Solutions
                nem contabilizado como custo próprio da LC.
              </div>
            )}
          </div>
        </article>
      ))}

      {composicao.componentes.length === 0 && (
        <div className="empresa-info">
          Nenhum componente financeiro cadastrado.
        </div>
      )}

      <div className="composicao-cabecalho">
        <div>
          <h3>Descontos comerciais</h3>
          <small>Benefícios e condições negociadas</small>
        </div>

        <button
          type="button"
          className="empresa-secondary-button"
          onClick={() => aoAlterar({
            ...composicao,
            descontos: [
              ...composicao.descontos,
              novoDesconto()
            ]
          })}
        >
          <Plus size={16} /> Adicionar desconto
        </button>
      </div>

      {composicao.descontos.map(item => (
        <article className="composicao-item" key={item.id}>
          <div className="composicao-cabecalho">
            <strong>{item.descricao || "Novo desconto"}</strong>

            <button
              type="button"
              className="composicao-remover"
              aria-label="Remover desconto"
              onClick={() => aoAlterar({
                ...composicao,
                descontos: composicao.descontos.filter(
                  d => d.id !== item.id
                )
              })}
            >
              <Trash2 size={17} />
            </button>
          </div>

          <div className="empresa-form-grid">
            <label className="empresa-full">
              Descrição *
              <input
                required
                maxLength={150}
                placeholder="Ex.: Desconto de fidelidade"
                value={item.descricao}
                onChange={e => atualizarDesconto(item.id, {
                  descricao: e.target.value
                })}
              />
            </label>

            <label>
              Tipo de desconto
              <select
                value={item.tipo}
                onChange={e => atualizarDesconto(item.id, {
                  tipo: e.target.value as TipoDesconto,
                  valor: 0
                })}
              >
                <option value="fixo">Valor fixo (R$)</option>
                <option value="percentual">Percentual (%)</option>
              </select>
            </label>

            <label>
              {item.tipo === "fixo" ? "Valor (R$)" : "Percentual (%)"}
              <input
                type="number"
                min="0"
                step="0.01"
                max={item.tipo === "percentual" ? 100 : 999999999.99}
                value={item.valor / 100}
                onChange={e => atualizarDesconto(item.id, {
                  valor: Math.round(Number(e.target.value) * 100)
                })}
              />
            </label>

            <label>
              Início da vigência
              <input
                type="date"
                value={item.inicioVigencia}
                onChange={e => atualizarDesconto(item.id, {
                  inicioVigencia: e.target.value
                })}
              />
            </label>

            <label>
              Fim da vigência
              <input
                type="date"
                min={item.inicioVigencia || undefined}
                value={item.fimVigencia}
                onChange={e => atualizarDesconto(item.id, {
                  fimVigencia: e.target.value
                })}
              />
            </label>

            <label className="empresa-full">
              Justificativa (opcional)
              <textarea
                rows={2}
                maxLength={2000}
                value={item.justificativa}
                onChange={e => atualizarDesconto(item.id, {
                  justificativa: e.target.value
                })}
              />
            </label>

            <label className="empresa-full">
              Situação
              <select
                value={item.ativo ? "ativo" : "inativo"}
                onChange={e => atualizarDesconto(item.id, {
                  ativo: e.target.value === "ativo"
                })}
              >
                <option value="ativo">Ativo</option>
                <option value="inativo">Inativo</option>
              </select>
            </label>
          </div>
        </article>
      ))}

      {composicao.descontos.length === 0 && (
        <div className="empresa-info">
          Nenhum desconto comercial cadastrado.
        </div>
      )}

      <div className="composicao-resumo">
        <h3>Resumo financeiro mensal</h3>
        <small>Estimativa considerando os descontos vigentes hoje.</small>

        <dl>
          <dt>Valor total contratado</dt>
          <dd>{formatarMoeda(resumo.valorBrutoCentavos)}</dd>

          <dt>Pagamento direto pelo cliente</dt>
          <dd>{formatarMoeda(resumo.valorDiretoCentavos)}</dd>

          <dt>Valor bruto cobrado pela LC</dt>
          <dd>{formatarMoeda(resumo.valorCobradoCentavos)}</dd>

          <dt>Descontos comerciais vigentes</dt>
          <dd>{formatarMoeda(resumo.descontoCentavos)}</dd>

          <dt>Mensalidade líquida</dt>
          <dd><strong>{formatarMoeda(
            resumo.mensalidadeLiquidaCentavos
          )}</strong></dd>

          <dt>Custos estimados da LC</dt>
          <dd>{formatarMoeda(resumo.custoEstimadoCentavos)}</dd>
        </dl>

        <div className="composicao-resultado">
          <small>Resultado mensal estimado</small>

          <h2 className={
            resumo.resultadoEstimadoCentavos >= 0
              ? "composicao-positivo"
              : "composicao-negativo"
          }>
            {formatarMoeda(resumo.resultadoEstimadoCentavos)}
          </h2>

          <small>
            Margem estimada: {
              resumo.margemPercentual === null
                ? "Não aplicável"
                : resumo.margemPercentual.toFixed(2) + "%"
            }
          </small>
        </div>

        <small>
          Não considera impostos, despesas gerais ou retiradas.
        </small>
      </div>

      {!resumo.valido && (
        <div className="empresa-erro">
          Os descontos superam o valor cobrado pela LC Solutions.
        </div>
      )}
    </fieldset>
  );
}
