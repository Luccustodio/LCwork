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


---

# Registro de encerramento financeiro - 5.63

Atualizado em: 01/12/2026 14:16

## Regras das receitas independentes

- Valor original obrigatoriamente positivo.
- Desconto entre zero e o valor original.
- Valor liquido igual ao valor original menos descontos.
- Saldo igual ao valor liquido menos recebimentos liquidos.
- Recebimento nao pode superar o saldo disponivel.
- Estorno nao pode superar o valor disponivel do recebimento.
- Estornos exigem justificativa.
- Cancelamentos exigem justificativa.
- Receita com recebimento liquido positivo nao pode ser cancelada.
- Receita com historico financeiro nao pode ser editada,
  mesmo apos estorno integral.
- Clientes inativos nao podem receber novos vinculos.
- Vinculos anteriores e nomes historicos sao preservados.
- Estornos nao realizam devolucoes bancarias automaticamente.
- Registros cancelados permanecem armazenados.
- Indicadores excluem registros cancelados.
- Demonstrativo gerencial nao equivale a balanco contabil.

---

## Complemento - Periodos financeiros

- O intervalo de vencimento inclui as datas inicial e final.
- Alterar o periodo invalida os registros e cursores anteriores.
- Recebimentos, pagamentos e estornos nao alteram o vencimento original.
- Os indicadores representam a situacao atual dos titulos consultados.
- A consulta por vencimento nao representa fluxo de caixa por data de movimentacao.
- O filtro nao modifica os registros armazenados.
