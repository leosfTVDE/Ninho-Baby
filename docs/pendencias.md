# Pendências (juntar e publicar de uma vez)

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
