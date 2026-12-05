import ptBR, { type Dict } from './pt-BR'

/** European Portuguese: overrides on top of pt-BR. */
const ptPT: Dict = {
  ...ptBR,
  appTagline: 'Enxoval, roupeiro e presentes do bebé num só lugar',
  nav: { ...ptBR.nav, wardrobe: 'Roupeiro', settings: 'Definições' },
  common: { ...ptBR.common, save: 'Guardar', delete: 'Eliminar' },
  enxoval: { ...ptBR.enxoval, linkHint: 'Cole o endereço do produto que querem, de qualquer loja online. Na lista de presentes aparece um botão "Comprar" para a família encontrar exatamente esse modelo.' },
  auth: {
    ...ptBR.auth, signupTitle: 'Crie a sua conta', signupHint: 'Só email e palavra-passe. Demora 10 segundos.', loginHint: 'Entre com o email e a palavra-passe da sua conta.',
    forgotTitle: 'Esqueceu-se da palavra-passe?', forgotHint: 'Escreva o seu email e enviamos uma ligação para criar uma nova.', forgotCta: 'Enviar ligação', forgot: 'Esqueci-me da palavra-passe',
    newPwTitle: 'Crie uma nova palavra-passe', newPwCta: 'Guardar nova palavra-passe', newPassword: 'Nova palavra-passe', updated: 'Palavra-passe alterada!',
    email: 'Email', password: 'Palavra-passe', pwRule: 'Mínimo de 6 caracteres.', noAccount: 'Ainda não tem conta?',
    sentTitle: 'Confirme o seu email', sentText: 'Enviámos uma ligação para {email}. Toque nela e entra diretamente na app.', sentSpam: 'Não chegou? Veja a pasta de spam ou promoções.',
    recoverSentTitle: 'Veja o seu email', recoverSentText: 'Se {email} tiver conta, vai receber uma ligação para criar uma nova palavra-passe.',
    existingNotice: 'Novidade: o Ninho Baby agora tem conta. Crie a sua (ou entre) para continuar — tudo o que já registou continua aqui.',
    account: 'A sua conta', logoutConfirm: 'Sair da conta? Os seus dados continuam guardados neste telemóvel.',
    errUnconfirmed: 'Falta confirmar o email: toque na ligação que enviámos.', errInvalid: 'Email ou palavra-passe incorretos.', errShort: 'A palavra-passe precisa de ter pelo menos 6 caracteres.',
    errOffline: 'Sem internet. Ligue-se para entrar.', errGeneric: 'Não resultou. Tente novamente.',
  },
  welcome: {
    ...ptBR.welcome, subtitle: 'O enxoval à medida, as roupinhas por fotografia e os presentes sem repetir — num só lugar.',
    chip2b: 'identificado pela fotografia', chip3: 'Reservado pela avó', together2: 'cada um no seu telemóvel',
    email: 'Entrar com email', soonTitle: 'Brevemente 💛',
    soonText: 'O início de sessão para sincronizar entre os telemóveis da família está quase pronto. Por agora, tudo fica guardado neste aparelho — e não perde nada quando a conta chegar.',
    soonInvite: 'Brevemente vão poder entrar no mesmo ninho com um convite. Por agora, cada um pode criar o seu — e a lista de presentes já pode ser partilhada pela ligação.',
  },
  onboarding: {
    ...ptBR.onboarding, welcome: 'Bem-vindo ao Ninho Baby', intro: 'Em 1 minuto criamos um enxoval à medida do seu bebé, do clima da sua região e da época do nascimento.',
    babyName: 'Nome do bebé (ou alcunha)', born: 'O bebé já nasceu?', dueDate: 'Data prevista de parto',
    south: 'Sul (Brasil…)', north: 'Norte (Portugal, Europa…)',
    stepName: 'Como se chama o bebé?', stepNameHint: 'Pode ser uma alcunha — dá para mudar depois.', stepDate: 'Quando chega o bebé?',
    stepClimate: 'Onde vivem?', stepStyleHint: 'Pode mudar depois e ajustar artigo a artigo.',
  },
  home: { ...ptBR.home, hello: 'Olá, família de {name}!', quickAdd: 'Fotografar peça', anyDay: 'Pode chegar a qualquer momento 💛', youAreHere: 'estão aqui', bornHint: 'A app passa para o modo dia a dia: idade, tamanho atual, "Usou hoje" no roupeiro e alertas de stock e lavandaria.',
    weekNote: 'Semanas contadas como nas consultas pré-natais (a partir da última menstruação). Cada gravidez tem o seu ritmo — fale sempre com o seu obstetra.' },
  firstSteps: {
    ...ptBR.firstSteps, enxoval: 'Reveja o enxoval e ajuste as quantidades', photo: 'Fotografe a primeira peça de roupa', gifts: 'Partilhe a lista de presentes',
    install: 'Instale a app no ecrã principal', installIos: 'No iPhone: toque em Partilhar ⬆️ e depois em "Adicionar ao ecrã principal".',
  },
  tour: {
    ...ptBR.tour, skip: 'Saltar', next: 'Seguinte',
    s1t: 'O seu enxoval, à medida', s1b: 'A lista é feita a partir do clima onde vivem e da estação em que cada tamanho vai ser usado. Podem ajustar tudo: quantidades, artigos e estilo.',
    s2t: 'Fotografe as roupas', s2b: 'Tire uma fotografia e a IA identifica tipo, tamanho e cor. A peça entra no roupeiro e marca o enxoval como adquirido.',
    s3t: 'Dia a dia sem sustos', s3b: 'Toque em "Usou hoje" e a app sabe o que está limpo, avisa quando faltam peças e quando um tamanho está a ficar pequeno.',
    s4t: 'Lista de presentes', s4b: 'Publique o que falta e envie pelo WhatsApp. Família e amigos reservam sem repetir presentes — sem precisar de conta.',
  },
  explain: { ...ptBR.explain, sized: '{size}: usado no {season} ({thermal}), ~{n} {months}' },
  wardrobe: { ...ptBR.wardrobe, title: 'Roupeiro', empty: 'Ainda não há peças. Fotografe a primeira — identificamos tipo, cor e tamanho.', wore: 'Usou hoje', laundry: 'Na lavandaria', returnLaundry: 'Voltou da lavandaria',
    subtitlePre: 'As roupas de bebé que já têm', preBirthTip: 'Cada fotografia entra no stock e marca o artigo no enxoval. Quando {name} nascer, aparece o botão "Usou hoje" para controlar o uso e a lavandaria.', inStock: 'Em stock' },
  color: { ...ptBR.color, brown: 'Castanho', mint: 'Verde-água', lightblue: 'Azul-claro' },
  gifts: { ...ptBR.gifts, whatsapp: 'Enviar por WhatsApp' },
  public: { ...ptBR.public, step1: 'Escolha os presentes', cartTitle: 'O seu presente 🎁', nameHint: 'Para a família saber quem vai oferecer',
    error: 'Não foi possível enviar agora. Verifique a ligação e tente novamente.', sentText: 'A família de {baby} já recebeu a sua escolha:',
    partial: 'Enquanto escolhia, outra pessoa reservou parte destes artigos:' },
  settings: { ...ptBR.settings, title: 'Definições', howItWorks: 'Como funciona a app', laundry: 'Lavo roupa a cada', privacy: 'Os seus dados ficam neste dispositivo. Só a lista de presentes publicada e as ligações da família (nome e semana do bebé) vão para a nuvem.' },
}
export default ptPT
