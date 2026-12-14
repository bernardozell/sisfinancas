# Design

Layout baseado no kit do Figma *Finance Management Mobile App UI/UX Kit* (versão da comunidade, salva pelo desenvolvedor), **recolorido em tons de cinza**. Foco no celular (iPhone, PWA instalado): uma coluna, toque, fonte de 16 px nos campos (evita zoom do Safari), áreas seguras (`env(safe-area-inset-*)`).

## Estrutura de tela

- **Faixa de cor no topo** (`.topo`): saudação e sino (Resumo) ou título e ação; métricas e barra de progresso no Resumo.
- **Folha** (`.corpo`): sobe por cima da faixa com cantos de 44 px e concentra controles e listas.
- **Cartão-resumo** (Resumo): anel de progresso (gastos classificados), despesa fixa e variável; toque abre a Análise.
- **Seletor segmentado** em pílula (Minhas | Mãe; Para classificar | Do mês).
- **Listas** (`ItemLista`): azulejo arredondado com ícone (3 tons: claro = pendente, médio = categoria/entrada, escuro = pago/classificado) | título + legenda | filete | meio | filete | valor.
- **Abas flutuantes**: só ícones, a ativa em círculo cheio; o ícone de Lançamentos leva o contador de pendentes. O sino do topo também.
- **Formulários** sobem em folha (`Folha`), como no iOS.

## Cores — onde trocar

Tudo está nas variáveis do bloco `:root` no topo de `app/src/index.css`. **Para trocar o cinza por outra cor (roxo, verde…), edite só esse bloco** e regenere os ícones (`scripts/gerar_icones.mjs`, constante `FUNDO`); ajuste também `theme-color` em `app/index.html` e `vite.config.ts`.

| Variável | Valor | Uso |
|---|---|---|
| `--cor-marca` | `#4b5157` | faixa do topo, cartão-resumo, barra de status do iPhone |
| `--cor-marca-escura` | `#2b3035` | progresso, anel, azulejos escuros |
| `--cor-primaria` | `#2b3035` | botões, aba ativa (texto branco, contraste ~13) |
| `--cor-fundo` | `#f3f4f5` | folha |
| `--cor-superficie` | `#e6e8ea` | campos, seletores, cartão do gráfico |
| `--cor-texto` / `--cor-texto-secundario` | `#1b1f23` / `#5b636a` | textos |
| `--cor-erro` | `#b3261e` | só erros e ações destrutivas |
| `--grafico-1` / `--grafico-2` | `#2b3035` / `#7d858c` | séries do gráfico (fixas / variáveis) |

Regra do iPhone: `html` e `body` têm a cor da faixa (`--cor-marca`); o `#root` usa a cor da folha.

## Gráfico (Análise)

Barras agrupadas por semana do mês, duas séries: **Fixas** (escuro) e **Variáveis** (médio). Paleta checada com o validador da skill de visualização: separação para daltônicos ΔE ≈ 31 e contraste ≥ 3:1 sobre o cartão (`#e8eaec`) passam; os avisos de "croma" e de faixa de luminosidade vêm de a paleta ser deliberadamente cinza. Por isso a identidade nunca depende só da cor: legenda no cabeçalho, valores ao tocar numa semana e tabela equivalente para leitor de tela (`.so-leitor`). Se trocar para uma cor com matiz, revalide: `node scripts/validate_palette.js "<hex,hex>" --mode light --surface "<fundo do cartão>"` (script da skill `dataviz`).

Tipografia: Poppins 400/500/600, empacotada no app (funciona offline).
