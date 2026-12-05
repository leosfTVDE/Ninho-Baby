# Ninho+ — ideias guardadas (não aplicado)

> **Status (05/12/2026):** "Família que acompanha" (cartão semanal pro WhatsApp, links da família com aviso semanal, tons de mensagem, datas especiais) **já está no ar** — Ajustes → Família que acompanha.

## 1. Família que acompanha ⭐ (aprovada pelo dono para o Ninho+)
![Família que acompanha](familia-que-acompanha.png)

- O casal cadastra quem acompanha a gravidez: nome + WhatsApp (ou e-mail). Ex.: Vovó Lúcia, Vovô João, Vó Rosa, Tia Carol.
- A cada **semana nova** (e em marcos: mês novo, trimestre, "Nasceu!"), cada pessoa recebe uma mensagem personalizada:
  imagem da fase do bebê + tamanho comparado a uma fruta + o que mudou ("já abre os olhos, reconhece a voz da mamãe") + quantos dias faltam.
- Botões na mensagem: **💌 Mandar carinho** (a resposta aparece no app dos pais) e **🎁 Ver presentes** (abre a lista).
- Os pais veem "Carinhos da família", quem leu, e podem anexar uma foto da barriga na próxima mensagem.
- Continua depois do nascimento ("Helena fez 3 meses!") — segura o cliente após o parto, ponto fraco do Enxovaly.
- **Plano:** grátis = 1 pessoa; **Ninho+ = família ilimitada + fotos na mensagem**.
- **Envio:** fase 1 grátis = app gera a mensagem com imagem e o casal envia com 1 toque pelo próprio WhatsApp / e-mail automático.
  Fase 2 = WhatsApp Business API (automático, custo de centavos por mensagem).
- Concorrência: BabyBloom, Pregnancy+, Cubtale deixam a família entrar no app; nenhum encontrado envia a semana para os avós pelo WhatsApp. Enxovaly não tem.

## 2. Assinatura Ninho+ (proposta)
![Telas de monetização](monetizacao-telas.png)

- Grátis: enxoval, gestação, lista de presentes básica, 15 fotos com IA/mês.
- Ninho+: sincronização com parceiro e avós, IA ilimitada, lista de presentes completa (presente em dinheiro), alertas de tamanho, cupons de parceiros, Família que acompanha ilimitada.
- Preço: referência Enxovaly = R$ 34,90/mês ou R$ 99,90/ano, sem versão grátis (~US$ 8 mil MRR, nov/2026).
  Sugestão: pagamento único "gravidez inteira" R$ 79,90–99,90 (€19,99–24,99) + mensal R$ 9,90 (€2,99), 7 dias grátis.

## 3. Outras receitas e diferenciais
- Afiliados no botão "Comprar" (3–8%).
- Presente em dinheiro em cotas (Pix / MB Way), taxa ~3,5%.
- Parcerias: lojas de bebê (destaque + desconto + kit da estação) e farmácias (mala da maternidade, clube das fraldas, amostras). Sempre identificadas como parceria.
- Pós-nascimento: alertas de tamanho, brechó entre mães para revender roupinhas, orçamento do enxoval com alerta de promoção.
- Diferenciais atuais: IA que reconhece a roupa pela foto, lista de presentes como carrinho, gestação semana a semana, PWA sem instalar, Portugal + Brasil, plano grátis real.

## Família que acompanha — versão grátis (decidido em 05/12/2026)

WhatsApp automático pela API **não** fica mais barato em grupo (a Meta cobra por pessoa do grupo, limite de 8 e exige conta oficial). Por isso, duas formas sem custo, configuráveis em **Ajustes → Família** (grupo, link ou os dois):

1. **Botão "Enviar pra família"** — o app monta o card da semana (imagem do feto + fruta + novidade) e lembra a mãe; ela envia com 1 toque no grupo da família que já tem. ![](familia-1-botao-whatsapp.png)
2. **Link "Acompanhe o bebê"** (`ninhobaby.app/f/<id>`) — página só leitura, com prévia no WhatsApp. O familiar toca em "Me avise toda semana" e recebe **notificação do celular** (web push), não do WhatsApp. No iPhone precisa "Adicionar à Tela de Início" uma vez (regra da Apple). ![](familia-2-link.png) ![](familia-3-como-recebe-link.png)

Configuração ![](familia-4-configuracao.png):
- Mostrar a **imagem do feto** da semana (já existe em `/public/fetus`).
- **Mensagem editável** com tons prontos (neutro, com fé, divertido, só o meu), variáveis {semana} {fruta} {novidade} {faltam} e "algo diferente só esta semana".
- **Datas especiais** prontas (nascimento, mesversários, faltam 30/7 dias) + criadas pela mãe (batizado, chá de bebê, ultrassom, promessa…), cada uma com mensagem própria.
- Controle do que a família vê (feto, tamanho, lista de presentes) e botão para desativar o link.

## Marketing: "A família longe, perto da gestação"

Público: brasileiros que vivem fora (Portugal é o maior grupo na Europa), com avós, tios e amigos no Brasil, e também famílias que moram em cidades diferentes.
- Mensagem: "Vocês estão longe, mas a vovó acompanha cada semana."
- Conteúdo: histórias reais de casais imigrantes (começar pelo nosso), vídeo da vovó recebendo o aviso, a reação ao "Nasceu!".
- Onde divulgar: grupos e páginas de brasileiros em Portugal/Europa/EUA, consulados, comunidades de imigrantes e influenciadoras brasileiras que moram fora.
- Crescimento natural: cada mãe convida de 4 a 8 familiares, que veem a marca "Ninho Baby" toda semana (amigas grávidas viram usuárias).
- Detalhes: fuso horário do aviso por familiar, idioma por familiar (pt-BR/pt-PT/en).

## Vários links da família (sem limite de pessoas)

![](familia-5-links.png)

- Não há limite de pessoas: o link pode ser aberto por quantos familiares quiserem; o grupo comum do WhatsApp aceita até ~1.000 pessoas. (O limite de 8 era só do WhatsApp automático pago, descartado.)
- Em **Ajustes → Família → Links**, a mãe cria vários links, cada um com nome e ícone: sugestões prontas **"Família da mãe"**, **"Família do pai"** e **"Amigos"**, e pode criar outros (ex.: "Igreja", "Trabalho").
- Cada link tem: recado próprio, o que mostra (feto, tamanho, lista de presentes, datas especiais), idioma e fuso, contador de quantas pessoas ativaram o aviso, e botões **Enviar no WhatsApp**, **Copiar**, **Desativar/Gerar novo**.
- **Explicação na própria tela** (card "Como funciona?", com desenho de 3 passos):
  1. "Crie um link para cada lado da família."
  2. "Mande no WhatsApp; quem abrir vê a semana do bebê, sem baixar app nem criar conta."
  3. "Quem tocar em 'Me avise toda semana' recebe o aviso sozinho. No iPhone, peça para 'Adicionar à Tela de Início'."
  - Mais: "Eles só veem, não mudam nada. Você pode desativar um link quando quiser."
