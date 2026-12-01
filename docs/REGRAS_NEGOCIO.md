# Regras de negocio

## Licencas e acesso

Licencas de demonstracao, cortesia e comerciais.
Controle de vigencia, renovacao e limites contratados.
Suspensao e reativacao preservam dados e historico.
A suspensao efetiva do acesso do cliente ainda depende
da implementacao da infraestrutura multicliente.

## Financeiro

- Valores em centavos.
- Separar faturamento, recebimentos e previsoes.
- Descontos nao podem ser contabilizados duas vezes.
- Custos diretos separados de despesas operacionais.
- Pagamentos realizados diretamente pelo cliente nao
  compoem o caixa da LC Solutions.
- Resultado de caixa nao equivale automaticamente a lucro contabil.
- Retiradas dos proprietarios devem ser separadas.

## Cobrancas

Mensalidade, implantacao e cobrancas avulsas.
Pagamentos parciais e integrais.
Estornos parciais e integrais com justificativa.
Composicao financeira e descontos por vigencia.
Snapshot da composicao no momento da emissao mensal.
Reemissao permitida apos cancelamento, sem duplicidade ativa.

## Despesas

Classificacao fixa ou variavel.
Frequencia avulsa, semanal, mensal, trimestral,
semestral ou anual.

Frequencia ainda nao gera recorrencias automaticamente.

Destinacao direta ou operacional.
Despesa direta exige empresa vinculada.
Despesa operacional nao possui empresa vinculada.
Pagamento pelo cliente exige despesa direta.

Fornecedor pode ser vinculado.
Fornecedor inativo nao pode receber novos vinculos,
mas vinculos existentes podem ser preservados.

## Pagamentos e estornos de despesas

Pagamento positivo e limitado ao saldo pendente.
Estorno positivo e limitado ao valor disponivel do pagamento.
Justificativa obrigatoria para estorno.
Movimentacoes originais nao sao apagadas.

Estorno financeiro interno nao executa devolucao bancaria.

Despesa com historico financeiro nao deve ser editada,
mesmo apos estorno integral.

Despesa sem valor pago restante pode ser cancelada,
com justificativa e preservacao do historico.

Protecao implementada na interface, no servico e nas regras locais do Firestore.

## Ponto e jornadas

Nenhuma marcacao deve ser bloqueada por atraso, falta
de GPS, camera, internet ou ausencia de marcacao anterior.

Marcacoes originais devem ser preservadas.
Correcoes administrativas exigem justificativa.
O horario offline nao deve ser apresentado como
independentemente validado pelo servidor.

## Comercial

Somente gerentes autorizados realizam lancamentos.
Vendas e procedimentos permanecem separados.
RH possui acesso conforme permissoes, sem alterar metas
ou valores comerciais na configuracao inicial.
Alteracoes de metas pelo gerente nao exigem auditoria,
conforme decisao anterior.
Estornos e correcoes de vendas exigem justificativa.
