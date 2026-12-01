# Guia de continuidade do LCwork

Atualizado em 01/12/2026.

## Ambiente

Pasta local:
C:\Users\Pichau\Desktop\LCwork

Repositorio:
https://github.com/Luccustodio/LCwork

Branch: main.
Windows PowerShell 5.1.

## Como retomar

1. Ler AGENTS.md e todos os documentos da pasta docs.
2. Solicitar git status --short.
3. Solicitar git --no-pager log -5 --oneline.
4. Conferir arquivos envolvidos na proxima etapa.
5. Nao reiniciar o projeto nem recriar modulos existentes.
6. Preservar decisoes e regras aprovadas.

O proprietario executa os comandos localmente e informa
os resultados ao ChatGPT.

## Ponto atual

Desenvolvimento do painel administrativo da LC Solutions.
Modulo financeiro geral, especificamente despesas.

Ultima etapa concluida: 5.43.
Historico detalhado de estornos confirmado pelo proprietario.

Etapas 5.31 a 5.33:
Estrutura e preenchimento inicial da documentacao.

Ultimo commit confirmado:
fe12de0 - pagamentos e estornos de despesas e documentacao oficial.

## Arquivos da sessao atual

apps/web/src/types/despesa.ts
apps/web/src/services/pagamentosDespesas.ts
apps/web/src/services/estornosDespesas.ts
apps/web/src/services/despesas.ts
apps/web/src/pages/admin/financeiro/Despesas.tsx
apps/web/src/pages/admin/financeiro/Despesas.css
apps/web/src/pages/admin/financeiro/PagamentoDespesaModal.tsx
apps/web/src/pages/admin/financeiro/HistoricoDespesa.tsx
apps/web/src/pages/admin/financeiro/EstornoDespesaFormulario.tsx
apps/web/src/pages/admin/financeiro/HistoricoEstornosDespesa.tsx
firebase/firestore.rules

## Proxima acao imediata

Protecao de edicao conferida nas tres camadas.
Lint e build aprovados.
Commit e push confirmados.
Repositorio limpo e sincronizado.
Regras aparentemente publicadas; comparacao integral pendente.
Retomar pela etapa 5.44.

## Proxima sessao funcional

Melhorar o historico financeiro:
- Situacao individual do pagamento.
- Valor original, estornado e liquido.
- Total de estornos no resumo.

Nao calcular totais completos utilizando apenas uma pagina
incompleta de estornos.

Depois, avaliar recorrencias e contas a pagar e receber.

## Comandos usuais

    npm run dev:web
    npm run lint:web
    npm run build:web
    git status --short
    git --no-pager diff
    git --no-pager log -5 --oneline

## Observacoes

Nao presumir que funcionalidades planejadas estao prontas.
Nao presumir que regras locais foram publicadas.
Nao presumir que um commit foi enviado sem verificar.
Atualizar este documento ao final de cada sessao.
