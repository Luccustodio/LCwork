# Instrucoes de desenvolvimento - LCwork

## Leitura obrigatoria

Antes de implementar qualquer alteracao, consultar:

- docs/CONTEXTO.md
- docs/CONTINUIDADE.md
- docs/PROGRESSO.md
- docs/REQUISITOS.md
- docs/ARQUITETURA.md
- docs/REGRAS_NEGOCIO.md
- docs/SEGURANCA.md
- docs/PENDENCIAS.md
- docs/TESTES.md
- docs/CHANGELOG.md

## Metodologia obrigatoria

- Trabalhar em portugues brasileiro.
- Desenvolver por etapas numeradas.
- Consultar os arquivos existentes antes de modificar codigo.
- Fornecer comandos compativeis com Windows PowerShell 5.1.
- Nao modificar decisoes aprovadas sem autorizacao.
- Nao implementar funcionalidades fora do escopo aprovado.
- Priorizar economia de leituras e escritas no Firebase.
- Evitar consultas ilimitadas e listeners desnecessarios.
- Utilizar paginacao e carregamento sob demanda.
- Nao contratar servicos pagos sem autorizacao.
- Preservar a identidade visual da LC Solutions.
- Preservar historicos financeiros e auditorias.
- Validar permissoes no banco, nao apenas na interface.
- Nao armazenar senhas, tokens ou credenciais no repositorio.
- Nao declarar testes executados sem evidencia.
- Nao confundir planejamento com implementacao.
- Nao sobrescrever alteracoes locais sem verificacao.
- Respeitar os horarios de encerramento definidos pelo proprietario.

## Encerramento de cada sessao

1. Atualizar a documentacao afetada.
2. Registrar testes e problemas conhecidos.
3. Atualizar o guia de continuidade.
4. Executar npm run lint:web.
5. Executar npm run build:web.
6. Conferir git status e diff.
7. Realizar commit e push.
8. Confirmar sincronizacao com o GitHub.

A documentacao faz parte da entrega de cada funcionalidade.
