# Arquitetura tecnica

## Ambiente atual

- Windows e PowerShell 5.1.
- Node.js 26.13.0.
- npm 11.20.
- Git e GitHub.
- React, TypeScript e Vite.
- Firebase Authentication e Firestore.
- Lucide React para icones.

Repositorio:
https://github.com/Luccustodio/LCwork

Branch principal: main.

## Estrutura confirmada

apps/web: aplicacao web.
apps/web/src/config: configuracao Firebase.
apps/web/src/layouts/admin: layout administrativo.
apps/web/src/pages/admin: paginas administrativas.
apps/web/src/services: acesso a dados e regras de servico.
apps/web/src/types: interfaces e tipos.
packages/firebase: pacote compartilhado de Firebase.
firebase/firestore.rules: regras de seguranca.
docs: documentacao oficial.

## Estrategia multicliente

Planejamento aprovado:
- Projeto Firebase central para LC Solutions.
- Um projeto Firebase separado por empresa cliente.
- Identificacao da empresa por codigo no primeiro acesso.
- Persistencia da empresa selecionada no dispositivo.
- Isolamento de dados e permissoes.

A infraestrutura multicliente completa ainda nao foi implementada.

## Firebase

Projeto de desenvolvimento atual: sistemapontolc-55c2a.
Plano inicial gratuito.
Autenticacao por e-mail e senha.

Colecoes centrais utilizadas:
- administradoresLC
- empresas
- unidades, conforme estrutura do servico existente
- licencas
- fornecedores
- despesas

Consultar os servicos e as regras para confirmar caminhos exatos.

Cobrancas vinculadas a licencas possuem pagamentos, estornos
e documentos de controle.

Despesas possuem subcolecoes:
- pagamentos
- estornos
- controleEstornos

## Integridade financeira

Valores monetarios armazenados em centavos inteiros.
Transacoes Firestore para movimentacoes financeiras.
Identificadores unicos para pagamentos e estornos.
Saldo calculado com base no valor original e total pago.
Historico financeiro preservado.

## Otimizacao

- Paginacao de 25 registros nos servicos atuais.
- Consultas sob demanda.
- Historicos carregados quando solicitados.
- Evitar listeners globais.
- Indicadores consolidados previstos para etapas futuras.

## Aplicativo planejado

React Native e Expo.
SQLite protegido para registros offline.
Sincronizacao automatica com identificadores unicos.
Horario original, fuso e horario de recebimento separados.

## Ambientes futuros

Desenvolvimento, homologacao e producao.
Backups, monitoramento de custos e recuperacao de dados.
Firebase Storage, Functions e notificacoes conforme necessidade
e autorizacao de custos.


---

# Registro de encerramento financeiro - 5.63

Atualizado em: 01/12/2026 14:16

## Arquitetura das receitas independentes

Colecoes do Firestore central:

- clientesAvulsos/{clienteId}
- receitas/{receitaId}
- receitas/{receitaId}/pagamentos/{pagamentoId}
- receitas/{receitaId}/estornos/{estornoId}
- receitas/{receitaId}/controleEstornos/{pagamentoId}

As receitas independentes permanecem separadas das cobrancas
de licencas para evitar duplicidade de faturamento.

O servico financeiroGeral consolida os valores das duas origens.

Os valores monetarios sao armazenados em centavos inteiros.
As movimentacoes utilizam transacoes do Firestore.

Consultas sob demanda, sem listeners permanentes.
Paginacao de 25 registros nos cadastros e historicos.
Seletores limitados temporariamente a 100 cadastros por origem.

Componentes compartilhados de confirmacao:

- components/confirmacao/Confirmacao.tsx
- components/confirmacao/Confirmacao.css
- components/confirmacao/useConfirmacao.ts

O componente utiliza dialog HTML personalizado e confirmacao
assincrona, sem utilizar window.confirm.

---

## Complemento - Componentes financeiros compartilhados

- apps/web/src/utils/periodoFinanceiro.ts
- apps/web/src/components/financeiro/FiltroPeriodo.tsx
- apps/web/src/components/financeiro/FiltroPeriodo.css

Os servicos listarReceitas, listarDespesas e listarCobrancas
aceitam intervalo financeiro opcional.

As consultas utilizam limites inclusivos de vencimento,
ordenacao e cursores de paginacao do Firestore.

A estrutura preserva a compatibilidade com chamadas
anteriores que nao informam um periodo.
