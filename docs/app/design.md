# Design

Layout baseado no kit do Figma *Finance Management Mobile App UI/UX Kit* (versão da comunidade, salva pelo desenvolvedor), **recolorido em roxo bem escuro** (começou em tons de cinza, trocado em 2026-12-14). Foco no celular (iPhone, PWA instalado): uma coluna, toque, fonte de 16 px nos campos (evita zoom do Safari), áreas seguras (`env(safe-area-inset-*)`). Na **pessoa mãe** o app inteiro fica **marrom** (bloco `:root[data-perfil='mae']`, logo abaixo do tema; contrastes: texto branco sobre a marca 12,6, sobre o azulejo médio 5,6; texto secundário sobre o fundo 6,1).

## Estrutura de tela

- **Faixa de cor no topo** (`.topo`): saudação e sino (Resumo) ou título e ação; métricas e barra de progresso no Resumo.
- **Folha** (`.corpo`): sobe por cima da faixa com cantos de 44 px e concentra controles e listas.
- **Cartão-resumo** (Resumo): anel de progresso (gastos classificados), despesa fixa e variável; toque abre a Análise.
- **Seletor segmentado** em pílula (Para classificar | Do mês; Gasto | Entrada).
- **Seletor de pessoa:** o nome em "Olá, Fulano ▾" é um `<select>` transparente por cima do texto (no iPhone abre a roda nativa).
- **Listas** (`ItemLista`): azulejo arredondado com ícone (3 tons: claro = pendente, médio = categoria/entrada, escuro = pago/classificado) | título + legenda | filete | meio | filete | valor.
- **Abas flutuantes**: só ícones, a ativa em círculo cheio; o ícone de Lançamentos leva o contador de pendentes. O sino do topo também.
- **Formulários** sobem em folha (`Folha`), como no iOS.

## Cores — onde trocar

Tudo está nas variáveis do bloco `:root` no topo de `app/src/index.css`. **Para trocar a cor do app, edite só esse bloco** e regenere os ícones (`scripts/gerar_icones.mjs`, constante `FUNDO`); ajuste também `theme-color` em `app/index.html` e `vite.config.ts`.

| Variável | Valor | Uso |
|---|---|---|
| `--cor-marca` | `#3a1c71` | faixa do topo, cartão-resumo, barra de status do iPhone |
| `--cor-marca-escura` | `#24104a` | progresso, anel, azulejos escuros |
| `--cor-primaria` | `#2e1560` | botões, aba ativa (texto branco, contraste ~14) |
| `--cor-fundo` | `#f6f3fb` | folha |
| `--cor-superficie` | `#ebe5f5` | campos, seletores, cartão do gráfico |
| `--cor-superficie-forte` | `#ddd3ee` | barra de abas |
| `--cor-texto` / `--cor-texto-secundario` | `#1c1230` / `#5e5470` | textos |
| `--azulejo-claro` / `--azulejo-medio` | `#d6cbea` / `#7b5fb0` | azulejos das listas (o escuro é `--cor-marca-escura`) |
| `--cor-erro` | `#b3261e` | só erros e ações destrutivas |
| `--grafico-1` / `--grafico-2` | `#2e1560` / `#8a68c4` | séries do gráfico (fixas / variáveis) |

Regra do iPhone: `html` e `body` têm a cor da faixa (`--cor-marca`); o `#root` usa a cor da folha.

## Gráfico (Análise)

Barras agrupadas por semana do mês, duas séries: **Fixas** (escuro) e **Variáveis** (médio). Paleta checada com o validador da skill de visualização sobre o cartão (`#ebe5f5`): croma, separação para daltônicos (ΔE ≈ 29) e contraste ≥ 3:1 passam; só a faixa de luminosidade avisa, porque a série escura é muito escura de propósito. Mesmo assim a identidade nunca depende só da cor: legenda no cabeçalho, valores ao tocar numa semana e tabela equivalente para leitor de tela (`.so-leitor`). Se trocar de cor, revalide: `node scripts/validate_palette.js "<hex,hex>" --mode light --surface "<fundo do cartão>"` (script da skill `dataviz`).

Tipografia: Poppins 400/500/600, empacotada no app (funciona offline).
