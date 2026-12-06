# Pendências (juntar e publicar de uma vez)

Lista de correções/melhorias pedidas pelo dono, para fazer num lote só.

1. **Janelas que sobem de baixo não têm como fechar** (ex.: "Semana a semana").
   - Causa: o componente `Sheet` (`src/components/ui.tsx`) só fecha tocando fora ou com Esc.
     Quando a janela ocupa a tela toda no iPhone, não sobra espaço "fora" para tocar,
     e o tracinho do topo é só decorativo.
   - Plano: botão "✕ Fechar" fixo no topo de todo `Sheet`, arrastar para baixo para
     fechar, e o botão "voltar" do Android/gesto do iPhone fechando a janela.
     Vale para todas as janelas do app, não só esta.
