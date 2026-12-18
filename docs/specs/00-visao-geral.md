# Visão geral

## Objetivo

Trocar a planilha de despesas por um app que faça o trabalho repetitivo: **trazer os lançamentos do extrato** e deixar para a pessoa só a classificação. A planilha original tinha: lista de **despesas fixas mensais** (condomínio, energia, planos de saúde, salários…), um total de **despesa fixa**, um total de **despesa variável** (açaí, supermercado, remédio, iFood, compras, cuidadora, seguros) e a **despesa total do mês**.

## Perfis

Duas pessoas no mesmo app, **o desenvolvedor** (`eu`) e **a mãe** (`mae`), **sob um único login** (o do desenvolvedor, que cuida das contas dos dois). **Cada pessoa tem um espaço de dados separado** (`usuarios/{uid}/perfis/{eu|mae}/...`): lançamentos, despesas fixas, categorias, regras e mês financeiro próprios — como se fossem dois apps. Troca-se de pessoa tocando no nome em **"Olá, Fulano ▾"** no Resumo (um `<select>` sem caixa por cima do nome); a escolha fica lembrada no aparelho e vale para todas as telas, a importação e o MCP (`perfil` em cada ferramenta). O nome do desenvolvedor vem do Google; o da mãe, de `usuarios/{uid}/perfis/mae.nome`. Não há visão combinada nem login da mãe (decisão de 2026-12-18, que substituiu os perfis misturados de 2026-12-14 a 16).

**Cores:** na pessoa `eu` o app é roxo; na `mae`, o app inteiro fica em **tons de marrom** (`:root[data-perfil='mae']` em `index.css`), para nunca confundir de quem são os dados na tela. Uma compra da mãe paga no cartão do desenvolvedor é lançada à mão no espaço dela (ou excluída do dele), se ele quiser separá-la.

**Mês financeiro (exercício):** o "mês" do app não é o do calendário: é o período entre dois fechamentos do cartão e **leva o nome do mês em que termina** (dezembro = de 22/11 a 21/12). O fechamento padrão (dia 21, ajustável em *Ajustes*) vem de `usuarios/{uid}/perfis/{perfil}.diaFechamento` (por pessoa). Como o fechamento muda entre os dias 21 e 25, cada exercício pode ter **datas exatas de início e de fim**: toque no nome do mês no seletor (Resumo, Lançamentos, Análise) e informe-as (guardadas em `usuarios/{uid}/perfis/{perfil}/exercicios/{AAAA-MM do fim}`). Sem datas próprias, o exercício termina no fechamento padrão e começa no dia seguinte ao fim do anterior; mudar o fim de um mês move o começo do seguinte. Se as datas de dois meses se sobrepõem, o app avisa e os dias em comum aparecem nos dois. Vale para Resumo, Lançamentos, Análise (semanas contadas do primeiro dia), despesas fixas pagas e MCP (`resumo_mes` recebe o mês em que o exercício termina). Os lançamentos mantêm a data real; só o agrupamento muda.

## Conceitos

- **Lançamento:** uma linha do extrato (ou digitada). Valor em centavos, negativo = saída. Entrada (positivo) não é despesa e nunca fica "pendente". **Entradas de dinheiro (salário, Pix recebido etc.) só se lançam à mão**, minhas ou da mãe: a importação grava apenas as saídas e ignora os créditos do extrato, e créditos importados antes dessa regra (`origem: 'extrato'`) não contam nas entradas nem aparecem nas listas. A descrição junta o tipo e o nome de quem recebeu (OFX: `MEMO` + `NAME`; CSV: coluna de favorecido/beneficiário/detalhes, se houver), e reimportar um extrato completa a descrição dos lançamentos que já existiam. **Excluir** um lançamento (folha de classificação) deixa uma marca em `.../perfis/{perfil}/excluidos/{id}`: reimportar o mesmo extrato não o traz de volta. Para excluir vários, *Selecionar* na aba Lançamentos: marque (ou *Todos*) e *Excluir N selecionados* (mesma marca).
- **Despesa fixa:** conta mensal cadastrada (nome, valor previsto), no espaço de cada pessoa. Entra no total do mês pelo valor **previsto**; fica "paga" quando há lançamentos classificados nela que cobrem o valor. Paga por fora dos extratos (dinheiro, outra conta)? No Resumo, toque na fixa → **Marcar como paga**: cria um lançamento manual com o que falta, já classificado nela, datado de hoje (ou no limite mais próximo do mês financeiro aberto). Para desmarcar, exclua esse lançamento.
- **Categoria:** grupo de despesa variável. Sugeridas: **Lazer, Alimentação, Moradia, Saúde e Diversos** (botão em Ajustes). São amplas de propósito; o que era "açaí", "supermercado" ou "iFood" na planilha vira **regra** apontando para uma delas (ex.: `ifood` → Alimentação). Só soma no variável o que estiver classificado; o resto aparece como "sem classificar".
- **Regra:** trecho de descrição (normalizado: sem acento, minúsculo, sem pontuação) → categoria ou fixa. Vale por palavras inteiras no início do trecho; a de trecho mais longo vence.
- **Total do mês** = fixas previstas + variáveis classificadas (igual à planilha).

## Fluxo

1. **Importar:** o extrato (OFX ou CSV: extrato do Nubank, fatura do Nubank, genérico com Data/Descrição/Valor ou Débito/Crédito) chega pelo app (aba Importar) ou pelo MCP.
2. A API descarta o que já foi importado (id estável: id do banco, ou data+valor+descrição+ordem), aplica as regras e grava.
3. **Classificar** o que sobrou (aba Lançamentos → "Para classificar"; ou pelo Claude). Marcando "Lembrar", cria a regra e já aplica aos pendentes parecidos.
4. **Resumo** do mês. Tocar numa despesa fixa ou numa categoria variável abre os lançamentos que a compõem (só saídas, da mais recente à mais antiga; a soma bate com o valor da linha); tocar num deles abre a reclassificação. Tocar em *Entradas*, no topo, lista as entradas do mês, da maior para a menor.

## MCP (Claude)

Servidor HTTP em `https://financas.sispersonal.training/mcp`, chave no cabeçalho `Authorization: Bearer`. Ferramentas: `importar_extrato`, `listar_nao_classificados`, `listar_categorias_e_fixas`, `criar_categoria`, `classificar_lancamento`, `resumo_mes`. Os valores saem em reais.

## Status (v1)

| Módulo | Escrito | No ar |
|---|---|---|
| Resumo do mês | ✅ | ⏳ |
| Análise (gráfico por semana) | ✅ | ⏳ |
| Lançamentos e classificação | ✅ | ⏳ |
| Despesas fixas | ✅ | ⏳ |
| Importar extrato (OFX/CSV) | ✅ | ⏳ |
| Categorias e regras (Ajustes) | ✅ | ⏳ |
| MCP | ✅ | ⏳ |

"No ar" depende de criar o projeto Firebase e publicar na VPS: [colocar no ar](../infra/01-colocar-no-ar.md).

## Fora da v1

Importar PDF de extrato · Open Finance (Pluggy; ver `docs/proximos-passos.md`) · cartão de crédito como fonte própria (hoje a fatura entra como CSV comum, e o pagamento da fatura no extrato deve ir para a fixa "Cartão de crédito" para não contar duas vezes) · metas por categoria.

## Critérios de aceite da importação

- Reimportar o mesmo arquivo não cria nenhum lançamento novo.
- Importar um período que se sobrepõe a outro só cria o que é novo.
- Lançamento reconhecido por regra entra classificado; o resto, pendente.
- Arquivo ilegível ou PDF devolve erro em português, sem gravar nada.
