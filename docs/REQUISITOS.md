# Requisitos funcionais

Este documento registra requisitos aprovados ou planejados.
Consultar PROGRESSO.md para saber o que foi implementado.

## Painel LC Solutions

- Cadastro exclusivo de empresas e unidades.
- Gestao de licencas, modulos e controle de acesso.
- Cadastro de fornecedores e despesas.
- Cobrancas, pagamentos, descontos e estornos.
- Controle financeiro geral.
- Contas a pagar e receber.
- Relatorios e balancos.
- Gestao de produtos e contratos.
- Suporte, notificacoes, auditoria e monitoramento.
- Administradores e permissoes.

## Empresas e unidades

- Codigo exclusivo e imutavel de empresa.
- Codigo de unidade definido pela LC Solutions.
- Identidade visual personalizada por cliente.
- Unidades principais e adicionais.
- Gestores responsaveis por uma ou varias unidades.
- Transferencias preservando historico.
- Desativacao sem exclusao de historico.

## Autenticacao

- E-mail e senha.
- Recuperacao de senha por e-mail.
- Opcao de manter conectado.
- Sem cadastro publico de funcionarios.
- Autenticacao em dois fatores obrigatoria para LC Solutions.
- Autenticacao em dois fatores opcional para RH e gestores.
- Senhas provisorias com troca no primeiro acesso.

## Perfis

- Administrador LC Solutions.
- Administrador empresarial.
- RH.
- Gestor regional.
- Gerente.
- Funcionario.

Permissoes personalizaveis, respeitando hierarquia e unidades.

## Registro de ponto

- Relogio com horas, minutos e segundos.
- Sugestao inteligente da proxima marcacao.
- Entrada, saida para almoco, retorno e saida final.
- Marcacoes adicionais e escolha manual.
- Confirmacao e comprovante.
- Registro offline com sincronizacao posterior.
- Preservacao do horario original e fuso.
- Identificador unico contra duplicidade.
- GPS somente no momento da marcacao.
- Raio configuravel por unidade, inicialmente 100 metros.
- Selfie na entrada e saida final.
- Camera frontal, sem utilizacao da galeria.
- Permitir marcacoes sem internet, GPS ou camera.
- Permitir marcacoes fora da area, com alerta.
- Permitir trabalho em outras unidades.
- Nao bloquear marcacao por atraso ou ausencia de ponto anterior.
- QR Code nao faz parte do escopo atual.

## Escalas e jornadas

- Regimes 5x2, 6x1, 12x36 e personalizados.
- Escalas semanais, mensais e por periodo personalizado.
- Modelos de turnos e horarios individuais.
- Rascunho e publicacao.
- Historico de alteracoes.
- Copia de escalas anteriores.
- Trocas de folgas e horarios.
- Solicitacao de troca pelo funcionario, uma por mes.
- Alertas de conflitos e descanso.
- Contador circular de almoco.
- Avisos antes e ao termino do intervalo.

## Correcoes de ponto

- Inclusao manual pelo RH.
- Edicao e desconsideracao com justificativa obrigatoria.
- Preservacao da marcacao original.
- Solicitacao de correcao pelo funcionario.
- Aprovacao ou recusa pelo RH.
- Recusa com justificativa.
- Correcoes retroativas com controle de fechamento.
- Permissoes configuraveis para gerentes.

## Banco de horas

- Regime de horas extras, banco de horas ou misto.
- Tolerancias configuraveis dentro dos limites legais.
- Calculo automatico sujeito a revisao.
- Adicional noturno.
- Feriados nacionais, estaduais e municipais.
- Compensacoes programadas.
- Ajustes manuais justificados.
- Fechamento mensal individual e coletivo.
- Reabertura autorizada e auditada.
- Jornadas incompletas permanecem pendentes.

## Ferias e afastamentos

- Modulo separado.
- Solicitacao de ferias pelo aplicativo.
- Limite de uma solicitacao por mes de envio.
- Analise pelo RH.
- Cadastro de atestados pelo RH ou gestor autorizado.
- Preservacao do historico.

## Modulo comercial

- Ativacao opcional pela LC Solutions.
- Metas individuais e coletivas por unidade.
- Ciclo comercial com fechamento inicialmente no dia 25.
- Categorias personalizaveis.
- Furos promocionais, furos inteiros, lobuloplastia e microdermal.
- Vendas e procedimentos registrados separadamente.
- Venda e procedimento podem pertencer a funcionarios diferentes.
- Lancamentos por gerentes autorizados.
- Registro offline no aplicativo gerencial.
- Valores configuraveis com preservacao historica.
- Correcoes e estornos justificados.
- Visualizacao individual, equipe ou unidade configuravel.
- Notificacao de meta atingida.
- Transferencia durante ciclo com redefinicao de meta.
- Comissoes ficam para etapa futura.

## Notificacoes

- Lembretes de entrada, saida e almoco.
- Antecedencia configuravel, inicialmente cinco minutos.
- Alertas de marcacoes ausentes.
- Avisos de escalas publicadas ou alteradas.
- Respostas de solicitacoes.
- Ocorrencias de GPS, selfie e localizacao.
- Central interna e notificacoes push.
- Resumo diario de ocorrencias para gestores.

## Relatorios

- Filtros por empresa, unidade, funcionario e periodo.
- Exportacao PDF, Excel e CSV.
- Espelho de ponto disponivel no aplicativo.
- Confirmacao de ciencia sem bloquear registro.
- Importacao de funcionarios em lote.
- Integracao futura com folha de pagamento.
- Arquivos legais sujeitos a validacao normativa.

## Interfaces

- Tema claro, escuro e automatico.
- Menu lateral recolhivel no sistema web.
- Tabelas no desktop e cartoes no celular.
- Identidade visual do cliente dentro do sistema.
- Aplicativo do funcionario abre na tela de ponto.
- Aplicativo do gerente possui painel gerencial e ponto pessoal.
- Acessibilidade e responsividade.

## Suporte

- Chamados com protocolo, empresa, unidade e solicitante.
- Categoria, prioridade, descricao e anexos.
- Responsavel, mensagens, prazo e historico.
- Status de abertura, analise, atendimento, espera,
  resolucao, encerramento e reabertura.

Este levantamento inicial deve ser refinado com as decisoes
detalhadas recuperadas das conversas de planejamento.


---

# Registro de encerramento financeiro - 5.63

Atualizado em: 01/12/2026 14:16

## Requisitos implementados - Etapas 5.55 a 5.63

- Cadastro e gerenciamento de clientes avulsos.
- Receitas vinculadas a empresas cadastradas.
- Receitas vinculadas a clientes avulsos.
- Receitas sem vinculo cadastral.
- Categorias de receitas e descontos individuais.
- Recebimentos parciais e integrais.
- Estornos parciais e integrais com justificativa.
- Cancelamento de receitas sem saldo recebido.
- Preservacao dos registros financeiros originais.
- Historico financeiro paginado.
- Consolidacao das receitas e cobrancas de licencas.
- Demonstrativo financeiro gerencial por vencimento.
- Componente compartilhado de confirmacao.
- Padronizacao da nomenclatura Saldo pendente.

---

## Complemento - Filtros financeiros

- Permitir consultas por dia, semana, mes, ano e intervalo personalizado.
- Permitir selecionar periodos passados e futuros.
- Utilizar o mes atual como referencia inicial.
- Considerar semanas de segunda-feira a domingo.
- Impedir consultas com intervalos invalidos.
- Executar consultas mediante acao explicita do usuario.
- Preservar o periodo durante as operacoes financeiras.
- Aplicar o intervalo antes da paginacao no banco de dados.
- Utilizar o vencimento como referencia das consultas.
