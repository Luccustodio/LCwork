# Seguranca e auditoria

## Implementado ou em validacao

- Firebase Authentication.
- Controle administrativo por administradoresLC.
- Verificacao de administrador ativo.
- Regras Firestore versionadas.
- Validacao de campos e tipos nas regras.
- Restricoes de acesso a dados administrativos.
- Transacoes para pagamentos e estornos.
- Registros financeiros imutaveis.
- Justificativas de cancelamento e estorno.
- Identificacao do usuario responsavel.
- Timestamps do servidor.
- Controle acumulado de estornos.
- Vinculacao entre movimentacao e saldo atualizado.

## Publicacao das regras

As regras sao mantidas em firebase/firestore.rules.
Atualmente a publicacao e manual pelo Firebase Console.

Comando para copiar:

    Get-Content .\firebase\firestore.rules -Raw -Encoding utf8 | Set-Clipboard

Publicar o arquivo completo.
Nao substituir regras por fragmentos isolados.

## Requisitos futuros

- Autenticacao em dois fatores.
- Matriz detalhada de permissoes.
- Isolamento efetivo entre empresas.
- Auditoria de acesso de suporte LC Solutions.
- Protecao de registros offline.
- Politica de retencao de selfies e documentos.
- Backups e recuperacao.
- Monitoramento de custos e seguranca.
- Testes automatizados das regras em emulador.
- Adequacao a LGPD e requisitos de ponto eletronico.

## Cuidados

A interface nao substitui as regras do banco.
Nao armazenar credenciais no GitHub.
Nao declarar conformidade legal sem validacao especializada.
Nao considerar regras locais como publicadas sem confirmacao.
