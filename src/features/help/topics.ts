import type { Locale } from '../../domain/types'

/** One "Como funciona?" explainer: what it is, what YOU do, what the APP does on its own. */
export interface HelpTopic { title: string; how: string; you: string[]; app: string[]; tip?: string }
type T = { 'pt-BR': HelpTopic; 'pt-PT'?: HelpTopic; en: HelpTopic }

export const HELP_LABELS: Record<Locale, { open: string; how: string; you: string; app: string; tip: string; ok: string }> = {
  'pt-BR': { open: 'Como funciona?', how: 'Como funciona', you: '👆 O que você faz', app: '✨ O que o app faz sozinho', tip: '💡 Dica', ok: 'Entendi' },
  'pt-PT': { open: 'Como funciona?', how: 'Como funciona', you: '👆 O que faz', app: '✨ O que a app faz sozinha', tip: '💡 Dica', ok: 'Percebi' },
  en: { open: 'How it works', how: 'How it works', you: '👆 What you do', app: '✨ What the app does on its own', tip: '💡 Tip', ok: 'Got it' },
}

export const HELP = {
  home: {
    'pt-BR': {
      title: 'Tela inicial',
      how: 'É o resumo do dia: em que semana vocês estão, o tamanho do bebê, o que falta no enxoval e os alertas.',
      you: ['Toque na imagem do bebê para ver o "Semana a semana".', 'Siga o cartão "Primeiros passos" para começar.', 'Quando o bebê nascer, toque em "já nasceu?" e salve a data.'],
      app: ['Atualiza a semana, o tamanho e a novidade todos os dias.', 'Calcula quanto do enxoval já está pronto.', 'Mostra o cartão da semana para enviar à família.', 'Depois do nascimento, passa a mostrar idade, tamanho atual e alertas de estoque.'],
      tip: 'O botão "Como funciona", no topo, mostra a apresentação completa do app.',
    },
    'pt-PT': {
      title: 'Ecrã inicial',
      how: 'É o resumo do dia: em que semana estão, o tamanho do bebé, o que falta no enxoval e os alertas.',
      you: ['Toque na imagem do bebé para ver o "Semana a semana".', 'Siga o cartão "Primeiros passos" para começar.', 'Quando o bebé nascer, toque em "já nasceu?" e guarde a data.'],
      app: ['Atualiza a semana, o tamanho e a novidade todos os dias.', 'Calcula quanto do enxoval já está pronto.', 'Mostra o cartão da semana para enviar à família.', 'Depois do nascimento, mostra a idade, o tamanho atual e alertas de stock.'],
      tip: 'O botão "Como funciona", no topo, mostra a apresentação completa da app.',
    },
    en: {
      title: 'Home',
      how: 'Your daily summary: which week you are in, the baby’s size, what is missing from the layette and alerts.',
      you: ['Tap the baby image to open "Week by week".', 'Follow the "First steps" card to get started.', 'When the baby is born, tap "born yet?" and save the date.'],
      app: ['Updates the week, size and news every day.', 'Works out how much of the layette is ready.', 'Shows the weekly card to send to family.', 'After birth, shows age, current size and stock alerts.'],
      tip: 'The "How it works" button at the top shows the full app tour.',
    },
  },
  enxoval: {
    'pt-BR': {
      title: 'Enxoval',
      how: 'Uma lista sob medida para o seu bebê: as quantidades levam em conta o clima, a estação em que cada tamanho vai ser usado, o estilo escolhido e de quantos em quantos dias vocês lavam roupa.',
      you: ['Marque a bolinha quando já tiver tudo daquele item.', 'Use − e + para mudar quantos querem ter.', 'Em ✏️ Editar: quantos já têm, link da loja, preço e se aparece na lista de presentes.', 'Toque no nome do item para ver por que aquela quantidade foi sugerida.'],
      app: ['Sugere as quantidades e explica o motivo.', 'Desconta sozinho as roupinhas que você fotografa no Guarda-roupa.', 'Mostra o que foi reservado pela família na lista de presentes.', 'Recalcula se você mudar a data, o clima ou o estilo, sem apagar suas escolhas.'],
      tip: 'Se mudar de ideia sobre uma quantidade, "↺ sugerido" volta ao número calculado.',
    },
    'pt-PT': {
      title: 'Enxoval',
      how: 'Uma lista à medida do seu bebé: as quantidades têm em conta o clima, a estação em que cada tamanho vai ser usado, o estilo escolhido e de quantos em quantos dias lavam a roupa.',
      you: ['Marque a bolinha quando já tiver tudo desse item.', 'Use − e + para mudar quantos querem ter.', 'Em ✏️ Editar: quantos já têm, ligação da loja, preço e se aparece na lista de presentes.', 'Toque no nome do item para ver porque foi sugerida aquela quantidade.'],
      app: ['Sugere as quantidades e explica o motivo.', 'Desconta sozinha as roupinhas que fotografa no Guarda-roupa.', 'Mostra o que a família reservou na lista de presentes.', 'Recalcula se mudar a data, o clima ou o estilo, sem apagar as suas escolhas.'],
      tip: 'Se mudar de ideias sobre uma quantidade, "↺ sugerido" volta ao número calculado.',
    },
    en: {
      title: 'Layette',
      how: 'A list made for your baby: quantities consider the climate, the season each size will be worn in, your chosen style and how often you do laundry.',
      you: ['Tick the circle when you already have all of an item.', 'Use − and + to change how many you want.', 'In ✏️ Edit: how many you have, store link, price and whether it shows on the gift list.', 'Tap an item’s name to see why that quantity was suggested.'],
      app: ['Suggests quantities and explains why.', 'Subtracts the clothes you photograph in the Wardrobe.', 'Shows what family reserved on the gift list.', 'Recalculates if you change the date, climate or style, keeping your choices.'],
      tip: 'Changed your mind? "↺ suggested" goes back to the calculated number.',
    },
  },
  wardrobe: {
    'pt-BR': {
      title: 'Guarda-roupa',
      how: 'O estoque das roupinhas que vocês já têm. Cada peça cadastrada desconta do enxoval.',
      you: ['Toque em "Tirar foto" e fotografe a peça esticada, com boa luz.', 'Confira o tipo, a cor e o tamanho sugeridos e salve.', 'Sem foto? Use "Cadastrar sem foto".', 'Depois do nascimento: "Usou hoje", "Na lavanderia" e "Não serve mais".'],
      app: ['Reconhece tipo, cor e tamanho pela foto.', 'Marca o item no enxoval na hora.', 'Depois do nascimento, conta os usos e avisa quando faltam peças limpas ou um tamanho está ficando pequeno.'],
      tip: 'Superfície lisa e luz natural ajudam a foto a acertar de primeira.',
    },
    'pt-PT': {
      title: 'Guarda-roupa',
      how: 'O stock das roupinhas que já têm. Cada peça registada desconta do enxoval.',
      you: ['Toque em "Tirar foto" e fotografe a peça esticada, com boa luz.', 'Confirme o tipo, a cor e o tamanho sugeridos e guarde.', 'Sem foto? Use "Registar sem foto".', 'Depois do nascimento: "Usou hoje", "Na lavandaria" e "Já não serve".'],
      app: ['Reconhece o tipo, a cor e o tamanho pela foto.', 'Marca o item no enxoval na hora.', 'Depois do nascimento, conta as utilizações e avisa quando faltam peças limpas ou um tamanho está a ficar pequeno.'],
      tip: 'Superfície lisa e luz natural ajudam a foto a acertar à primeira.',
    },
    en: {
      title: 'Wardrobe',
      how: 'The stock of baby clothes you already have. Each item you add is subtracted from the layette.',
      you: ['Tap "Take photo" and shoot the garment laid flat, in good light.', 'Check the suggested type, colour and size and save.', 'No photo? Use "Add without photo".', 'After birth: "Worn today", "In the laundry" and "Outgrown".'],
      app: ['Recognises type, colour and size from the photo.', 'Ticks the item in the layette straight away.', 'After birth, counts wears and warns when clean pieces run low or a size is getting small.'],
      tip: 'A flat surface and daylight help the photo get it right first time.',
    },
  },
  gifts: {
    'pt-BR': {
      title: 'Lista de presentes',
      how: 'Um link para a família e os amigos escolherem presentes sem repetir. Eles não precisam baixar nada nem criar conta.',
      you: ['No Enxoval, em ✏️ Editar, marque "Mostrar na lista de presentes" nos itens que quer ganhar.', 'Escreva um recado e toque em "Publicar / atualizar link".', 'Envie o link no WhatsApp.'],
      app: ['Mostra só o que ainda falta.', 'Quando alguém reserva, o item sai da lista para os outros e aparece aqui quem reservou.', 'Desconta do enxoval o que foi reservado.'],
      tip: 'Mudou algo no enxoval? Toque em "Publicar / atualizar link" de novo para a família ver a versão nova. O link continua o mesmo.',
    },
    'pt-PT': {
      title: 'Lista de presentes',
      how: 'Uma ligação para a família e os amigos escolherem presentes sem repetir. Não precisam de instalar nada nem de criar conta.',
      you: ['No Enxoval, em ✏️ Editar, marque "Mostrar na lista de presentes" nos itens que quer receber.', 'Escreva um recado e toque em "Publicar / atualizar ligação".', 'Envie a ligação pelo WhatsApp.'],
      app: ['Mostra só o que ainda falta.', 'Quando alguém reserva, o item sai da lista para os outros e aparece aqui quem reservou.', 'Desconta do enxoval o que foi reservado.'],
      tip: 'Mudou algo no enxoval? Toque em "Publicar / atualizar" de novo para a família ver a versão nova. A ligação continua a mesma.',
    },
    en: {
      title: 'Gift list',
      how: 'A link for family and friends to pick gifts without duplicates. No app or account needed.',
      you: ['In the Layette, under ✏️ Edit, tick "Show on gift list" for the items you’d like.', 'Write a note and tap "Publish / update link".', 'Send the link on WhatsApp.'],
      app: ['Shows only what is still missing.', 'When someone reserves an item, it disappears for the others and you see who reserved it.', 'Subtracts reserved items from the layette.'],
      tip: 'Changed the layette? Tap "Publish / update link" again so family sees the new version. The link stays the same.',
    },
  },
  settings: {
    'pt-BR': {
      title: 'Ajustes',
      how: 'Aqui ficam os dados do bebê, a família que acompanha, o idioma, a moeda, o tema e de quantos em quantos dias vocês lavam roupa.',
      you: ['Corrija o nome ou a data do bebê e toque em Salvar.', 'Ajuste "Lavo roupa a cada" para o enxoval calcular as quantidades certas.', 'Instale o app na tela inicial para abrir mais rápido.'],
      app: ['Recalcula o enxoval quando você muda a data ou a lavagem, mantendo suas escolhas.', 'Atualiza sozinho os links da família quando você muda o nome do bebê.'],
      tip: 'Seus dados ficam neste aparelho. Use "Exportar dados" para guardar uma cópia.',
    },
    'pt-PT': {
      title: 'Definições',
      how: 'Aqui ficam os dados do bebé, a família que acompanha, o idioma, a moeda, o tema e de quantos em quantos dias lavam a roupa.',
      you: ['Corrija o nome ou a data do bebé e toque em Guardar.', 'Ajuste "Lavo roupa a cada" para o enxoval calcular as quantidades certas.', 'Instale a app no ecrã principal para abrir mais depressa.'],
      app: ['Recalcula o enxoval quando muda a data ou a lavagem, mantendo as suas escolhas.', 'Atualiza sozinha as ligações da família quando muda o nome do bebé.'],
      tip: 'Os seus dados ficam neste dispositivo. Use "Exportar dados" para guardar uma cópia.',
    },
    en: {
      title: 'Settings',
      how: 'Baby details, family follow-along, language, currency, theme and how often you do laundry.',
      you: ['Fix the baby’s name or date and tap Save.', 'Set "I do laundry every" so the layette suggests the right quantities.', 'Install the app on your home screen to open it faster.'],
      app: ['Recalculates the layette when you change the date or laundry, keeping your choices.', 'Updates family links on its own when you change the baby’s name.'],
      tip: 'Your data stays on this device. Use "Export data" to keep a copy.',
    },
  },
  familyCard: {
    'pt-BR': {
      title: 'Contar a novidade pra família',
      how: 'Toda semana este cartão traz a mensagem pronta, com a imagem do bebê, para você mandar no grupo do WhatsApp da família.',
      you: ['Toque em "Enviar pra família" e escolha o grupo. Vai imagem e texto juntos.', 'Ou "Copiar texto" para colar onde quiser.', 'Para mudar o texto, toque em "Ajustar mensagem e links".'],
      app: ['Troca a semana, a fruta, a novidade e a imagem sozinho.', 'Depois do nascimento, vira o cartão do mesversário.', 'Quem tem o link da família recebe o aviso no celular sem você enviar nada.'],
      tip: 'O WhatsApp não deixa apps postarem sozinhos em grupos: por isso o envio no grupo é com o seu toque. Os links, não: avisam sozinhos.',
    },
    'pt-PT': {
      title: 'Contar a novidade à família',
      how: 'Todas as semanas este cartão traz a mensagem pronta, com a imagem do bebé, para enviar no grupo do WhatsApp da família.',
      you: ['Toque em "Enviar para a família" e escolha o grupo. Vão imagem e texto juntos.', 'Ou "Copiar texto" para colar onde quiser.', 'Para mudar o texto, toque em "Ajustar mensagem e ligações".'],
      app: ['Troca sozinha a semana, a fruta, a novidade e a imagem.', 'Depois do nascimento, passa a ser o cartão do mêsversário.', 'Quem tem a ligação da família recebe o aviso no telemóvel sem enviar nada.'],
      tip: 'O WhatsApp não deixa as apps publicarem sozinhas em grupos: por isso o envio no grupo é com o seu toque. As ligações, não: avisam sozinhas.',
    },
    en: {
      title: 'Share the news with family',
      how: 'Every week this card has the message ready, with the baby image, for you to post in the family WhatsApp group.',
      you: ['Tap "Send to family" and pick the group. Image and text go together.', 'Or "Copy text" to paste anywhere.', 'To change the text, tap "Adjust message and links".'],
      app: ['Swaps the week, fruit, news and image on its own.', 'After birth, it becomes the monthly birthday card.', 'People with the family link get the phone notice without you sending anything.'],
      tip: 'WhatsApp doesn’t let apps post to groups on their own, so group posts need your tap. Links don’t: they notify on their own.',
    },
  },
  familyMode: {
    'pt-BR': {
      title: 'Como a família acompanha',
      how: 'Existem dois caminhos, e você pode usar os dois: o grupo do WhatsApp (você envia) e o link com aviso (chega sozinho).',
      you: ['Escolha "Os dois" se parte da família prefere o grupo e parte prefere o aviso.', '"Só grupo do WhatsApp" esconde os links.', '"Só link" esconde o cartão semanal do Início.'],
      app: ['No modo com link, avisa sozinho às 9h, no horário de cada pessoa.', 'No modo com WhatsApp, deixa o cartão pronto no Início toda semana.'],
    },
    'pt-PT': {
      title: 'Como a família acompanha',
      how: 'Há dois caminhos, e pode usar os dois: o grupo do WhatsApp (envia você) e a ligação com aviso (chega sozinho).',
      you: ['Escolha "Os dois" se parte da família prefere o grupo e parte prefere o aviso.', '"Só grupo do WhatsApp" esconde as ligações.', '"Só ligação" esconde o cartão semanal do Início.'],
      app: ['Com ligação, avisa sozinha às 9h, na hora de cada pessoa.', 'Com WhatsApp, deixa o cartão pronto no Início todas as semanas.'],
    },
    en: {
      title: 'How the family follows',
      how: 'There are two ways and you can use both: the WhatsApp group (you send) and the link with notices (arrives on its own).',
      you: ['Pick "Both" if some relatives prefer the group and others the notice.', '"WhatsApp group only" hides the links.', '"Link only" hides the weekly card on Home.'],
      app: ['With links, notifies at 9am in each person’s time zone.', 'With WhatsApp, has the card ready on Home every week.'],
    },
  },
  familyReminder: {
    'pt-BR': {
      title: 'Lembrete para vocês',
      how: 'Um aviso só para os pais, no dia em que a semana muda (ou no mesversário), às 8h: uma hora antes de a família receber o aviso dela.',
      you: ['Ative "Me lembrar toda semana" e permita as notificações.', 'No Android e no computador, a notificação tem botões: "Enviar agora" abre o cartão para mandar no grupo e "Modificar" abre a mensagem para editar.', 'No iPhone não há botões: tocar na notificação abre direto a mensagem da semana, que também tem o botão de enviar.', 'Para ignorar, é só deslizar a notificação.'],
      app: ['Calcula sozinho o dia em que cada semana começa.', 'Se você mudar a data do parto ou marcar o nascimento, o lembrete se ajusta.', 'Depois do nascimento, lembra nos mesversários.'],
      tip: 'Mudou a mensagem antes das 9h? A família já recebe o texto novo.',
    },
    'pt-PT': {
      title: 'Lembrete para vocês',
      how: 'Um aviso só para os pais, no dia em que a semana muda (ou no mêsversário), às 8h: uma hora antes de a família receber o aviso dela.',
      you: ['Ative "Lembrar-me todas as semanas" e permita as notificações.', 'No Android e no computador, a notificação tem botões: "Enviar agora" abre o cartão para enviar no grupo e "Modificar" abre a mensagem para editar.', 'No iPhone não há botões: tocar na notificação abre logo a mensagem da semana, que também tem o botão de enviar.', 'Para ignorar, basta deslizar a notificação.'],
      app: ['Calcula sozinha o dia em que cada semana começa.', 'Se mudar a data do parto ou marcar o nascimento, o lembrete ajusta-se.', 'Depois do nascimento, lembra nos mêsversários.'],
      tip: 'Mudou a mensagem antes das 9h? A família já recebe o texto novo.',
    },
    en: {
      title: 'Reminder for you',
      how: 'A notice just for the parents on the day the week changes (or the monthly birthday), at 8am: one hour before family gets theirs.',
      you: ['Turn on "Remind me every week" and allow notifications.', 'On Android and computers the notice has buttons: "Send now" opens the card to post in the group and "Edit" opens the message.', 'On iPhone there are no buttons: tapping opens this week’s message, which also has a send button.', 'To ignore it, just swipe it away.'],
      app: ['Works out the day each week starts.', 'If you change the due date or mark the birth, the reminder adjusts.', 'After birth, reminds you on monthly birthdays.'],
      tip: 'Changed the message before 9am? Family gets the new text.',
    },
  },
  familyMessage: {
    'pt-BR': {
      title: 'Mensagem da semana',
      how: 'É o texto que vai no cartão do WhatsApp e no aviso do celular. Você escreve uma vez e as partes entre chaves, como {semana} e {fruta}, mudam sozinhas toda semana.',
      you: ['Escolha um tom: neutro, com fé, divertido ou o seu.', 'Edite o texto quando quiser. A mudança vale para as próximas semanas.', 'Semana especial? "Escrever algo diferente só nesta semana". Na seguinte, volta ao normal.'],
      app: ['Muda sozinho toda semana: número da semana, tamanho (fruta) e quantas semanas faltam.', 'A novidade e a imagem do bebê mudam a cada fase da gestação, de poucas em poucas semanas.', 'O seu texto e o tom continuam iguais até você mudar.'],
      tip: 'Veja na Prévia como a família vai receber. As mudanças são salvas sozinhas.',
    },
    'pt-PT': {
      title: 'Mensagem da semana',
      how: 'É o texto que vai no cartão do WhatsApp e no aviso do telemóvel. Escreve uma vez e as partes entre chavetas, como {semana} e {fruta}, mudam sozinhas todas as semanas.',
      you: ['Escolha um tom: neutro, com fé, divertido ou o seu.', 'Edite o texto quando quiser. A mudança vale para as próximas semanas.', 'Semana especial? "Escrever algo diferente só nesta semana". Na seguinte, volta ao normal.'],
      app: ['Muda sozinha todas as semanas: número da semana, tamanho (fruta) e quantas semanas faltam.', 'A novidade e a imagem do bebé mudam a cada fase da gestação, de poucas em poucas semanas.', 'O seu texto e o tom ficam iguais até os mudar.'],
      tip: 'Veja na Pré-visualização como a família vai receber.',
    },
    en: {
      title: 'Weekly message',
      how: 'The text used on the WhatsApp card and the phone notice. Write it once; the parts in braces, like {semana} and {fruta}, change every week on their own.',
      you: ['Pick a tone: neutral, faith, fun or your own.', 'Edit the text anytime. Changes apply to the coming weeks.', 'Special week? "Write something different just this week". The next week goes back to normal.'],
      app: ['Changes every week: week number, size (fruit) and weeks to go.', 'The news and baby image change with each stage, every few weeks.', 'Your text and tone stay the same until you change them.'],
      tip: 'Check the Preview to see what family will receive.',
    },
  },
  familyLinks: {
    'pt-BR': {
      title: 'Links da família',
      how: 'Cada link abre uma página "Acompanhe o bebê", sem conta e sem baixar app. Quem toca em "Me avise toda semana" recebe as notificações no celular.',
      you: ['Crie um link para cada grupo (Família da mãe, do pai, Amigos…) e envie uma vez só.', 'Em ✏️ Editar: recado, idioma, o que aparece e "Desativar".', 'No iPhone, a pessoa precisa "Adicionar à Tela de Início" antes de ativar o aviso. A página explica.'],
      app: ['Atualiza a página sozinho toda semana. A pessoa não precisa de link novo.', 'Manda o aviso às 9h no horário de cada pessoa: semana nova, datas especiais e nascimento.', 'Mostra quantas pessoas ativaram o aviso.'],
      tip: '"Gerar novo" cria outro endereço e desliga o antigo, caso o link tenha ido para quem não devia.',
    },
    'pt-PT': {
      title: 'Ligações da família',
      how: 'Cada ligação abre uma página "Acompanhe o bebé", sem conta e sem instalar nada. Quem toca em "Avisem-me todas as semanas" recebe as notificações no telemóvel.',
      you: ['Crie uma ligação para cada grupo (Família da mãe, do pai, Amigos…) e envie uma vez só.', 'Em ✏️ Editar: recado, idioma, o que aparece e "Desativar".', 'No iPhone, é preciso "Adicionar ao ecrã principal" antes de ativar o aviso. A página explica.'],
      app: ['Atualiza a página sozinha todas as semanas. Não é preciso ligação nova.', 'Envia o aviso às 9h na hora de cada pessoa: semana nova, datas especiais e nascimento.', 'Mostra quantas pessoas ativaram o aviso.'],
      tip: '"Gerar nova" cria outro endereço e desliga o antigo, caso a ligação tenha ido para quem não devia.',
    },
    en: {
      title: 'Family links',
      how: 'Each link opens a "Follow the baby" page, no account or app needed. Whoever taps "Notify me every week" gets phone notifications.',
      you: ['Create one link per group (Mum’s family, Dad’s, Friends…) and send it once.', 'In ✏️ Edit: note, language, what shows and "Turn off".', 'On iPhone, people must "Add to Home Screen" before turning notices on. The page explains.'],
      app: ['Updates the page every week. No new link needed.', 'Sends notices at 9am in each person’s time zone: new week, special dates and birth.', 'Shows how many people turned notices on.'],
      tip: '"New link" creates another address and turns the old one off, in case it reached the wrong people.',
    },
  },
  familyDates: {
    'pt-BR': {
      title: 'Datas especiais',
      how: 'Além do aviso semanal, a família recebe um aviso nas datas que importam.',
      you: ['Ligue ou desligue as datas prontas.', 'Toque em "＋ Adicionar data" para o chá de bebê, ultrassom, batizado… com uma mensagem sua.'],
      app: ['No dia, manda o aviso às 9h no horário de cada pessoa.', 'Nascimento: avisa na hora em que você marca que o bebê nasceu.', 'Mesversários e "faltam 30 / 7 dias" são calculados sozinhos.'],
    },
    'pt-PT': {
      title: 'Datas especiais',
      how: 'Além do aviso semanal, a família recebe um aviso nas datas que importam.',
      you: ['Ligue ou desligue as datas prontas.', 'Toque em "＋ Adicionar data" para o chá de bebé, ecografia, batizado… com uma mensagem sua.'],
      app: ['No dia, envia o aviso às 9h na hora de cada pessoa.', 'Nascimento: avisa no momento em que marca que o bebé nasceu.', 'Mêsversários e "faltam 30 / 7 dias" são calculados sozinhos.'],
    },
    en: {
      title: 'Special dates',
      how: 'Besides the weekly notice, family gets a notice on the dates that matter.',
      you: ['Turn the built-in dates on or off.', 'Tap "＋ Add date" for the baby shower, scan, christening… with your own message.'],
      app: ['On the day, sends the notice at 9am in each person’s time zone.', 'Birth: notifies the moment you mark the baby as born.', 'Monthly birthdays and "30 / 7 days to go" are worked out on their own.'],
    },
  },
  publicFamily: {
    'pt-BR': {
      title: 'Acompanhe o bebê',
      how: 'Esta página foi enviada pela família do bebê e mostra a semana da gestação. Não precisa de conta, nem de senha, nem de baixar nada.',
      you: ['Toque em "Me avise toda semana" para receber as novidades no celular.', 'No iPhone: antes, "Adicionar à Tela de Início" e abrir pelo ícone.', 'Para parar, toque em "Parar de receber".'],
      app: ['A página se atualiza sozinha toda semana.', 'O aviso chega às 9h no seu horário, onde você estiver.', 'Você só vê: ninguém consegue mudar nada por aqui.'],
    },
    'pt-PT': {
      title: 'Acompanhe o bebé',
      how: 'Esta página foi enviada pela família do bebé e mostra a semana da gestação. Não precisa de conta, nem de palavra-passe, nem de instalar nada.',
      you: ['Toque em "Avisem-me todas as semanas" para receber as novidades no telemóvel.', 'No iPhone: antes, "Adicionar ao ecrã principal" e abrir pelo ícone.', 'Para parar, toque em "Parar de receber".'],
      app: ['A página atualiza-se sozinha todas as semanas.', 'O aviso chega às 9h na sua hora, onde estiver.', 'Só vê: ninguém consegue mudar nada por aqui.'],
    },
    en: {
      title: 'Follow the baby',
      how: 'The baby’s family sent you this page; it shows the pregnancy week. No account, password or download needed.',
      you: ['Tap "Notify me every week" to get the news on your phone.', 'On iPhone: first "Add to Home Screen" and open from the icon.', 'To stop, tap "Stop notices".'],
      app: ['The page updates itself every week.', 'Notices arrive at 9am your time, wherever you are.', 'View only: nobody can change anything here.'],
    },
  },
} satisfies Record<string, T>

export type HelpKey = keyof typeof HELP
export const helpTopic = (k: HelpKey, locale: Locale): HelpTopic => {
  const e: T = HELP[k]
  return locale === 'pt-PT' ? e['pt-PT'] ?? e['pt-BR'] : e[locale]
}
