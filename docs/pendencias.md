# Pendências (juntar e publicar de uma vez)

> 06/12/2026: itens 1, 2 e 3 **feitos no branch `claude/login-obrigatorio`, aguardando aprovação do dono** (não publicados).

Lista de correções/melhorias pedidas pelo dono, para fazer num lote só.

1. **Janelas que sobem de baixo não têm como fechar** (ex.: "Semana a semana").
   - Causa: o componente `Sheet` (`src/components/ui.tsx`) só fecha tocando fora ou com Esc.
     Quando a janela ocupa a tela toda no iPhone, não sobra espaço "fora" para tocar,
     e o tracinho do topo é só decorativo.
   - Plano: botão "✕ Fechar" fixo no topo de todo `Sheet`, arrastar para baixo para
     fechar, e o botão "voltar" do Android/gesto do iPhone fechando a janela.
     Vale para todas as janelas do app, não só esta.

2. **Onboarding focado na dor** (prévia aprovada como direção, não como versão final).
   - Antes de aplicar: **estudo dos apps concorrentes** (gestação, enxoval, bebê) — telas de
     boas-vindas, perguntas do cadastro, momento "uau", paywall e primeiros passos —
     e adaptar a melhor estratégia ao Ninho (sem copiar textos/arte de ninguém).
   - Direção da prévia (`docs/revisao/previa-onboarding.png`, fora do git):
     1. Boas-vindas nomeando a dor ("Chega de comprar roupinha que o bebê nem vai usar").
     2. Cadastro que responde na hora (estação/clima → o que muda no enxoval).
     3. Momento "uau" com os números reais dela (peças × lista pronta, economia estimada).
        Números precisam vir do cálculo real do app e de uma referência honesta.
     4. Primeira ação no lugar do tour (fotografar o que já ganhou).

3. **Guia dentro do app ("o que fazer agora")** — estudo feito em dez/2026, aplicar no lote.
   - O que o mercado faz:
     - BabyCenter: painel "num relance" + "3 coisas para fazer hoje" + cards da semana.
       Reclamação que levou ao redesign: ter que rolar para achar o painel e não saber o que importa.
     - Babylist: quiz curto → checklist que se marca sozinha conforme a lista cresce + prêmio por completar.
     - Companinho / Enxovaly / NestGuide (concorrentes diretos de enxoval por clima/tamanho):
       mesma proposta de lista por estação; o Ninho se diferencia por foto com IA, família e presentes.
     - Boas práticas (Appcues/Shopify): valor antes de tutorial; tela vazia sempre com a próxima ação;
       checklist que já começa com 1 item feito motiva mais; nada de várias dicas empilhadas;
       dica só na primeira vez que a pessoa entra em cada tela; tour curto e pulável.
   - Plano para o Ninho:
     1. **Cartão "Próximo passo" no topo da tela inicial**: UMA ação por vez, botão grande,
        "2 de 6". Começa com "Enxoval criado ✓" já marcado. Passos: enxoval criado → revisar
        enxoval → fotografar 1ª roupinha → compartilhar lista de presentes → **avisar a família**
        (hoje fora dos primeiros passos) → instalar o app. Substitui a lista "Primeiros passos".
     2. **Dica de primeira visita em cada aba** (Enxoval, Guarda-roupa, Presentes, Família):
        1 frase do que é a tela + 1 ação; some ao fechar ou ao fazer a ação.
     3. **Telas vazias com botão** (ex.: Guarda-roupa vazio → "📷 Fotografar a primeira peça").
     4. **Bolinha na aba da barra de baixo** onde está o próximo passo.
     5. "Como funciona?" continua como consulta, não como obrigação.
