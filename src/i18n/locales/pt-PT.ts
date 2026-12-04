import ptBR, { type Dict } from './pt-BR'

/** European Portuguese: overrides on top of pt-BR. */
const ptPT: Dict = {
  ...ptBR,
  appTagline: 'Enxoval, roupeiro e presentes do bebé num só lugar',
  nav: { ...ptBR.nav, wardrobe: 'Roupeiro', settings: 'Definições' },
  common: { ...ptBR.common, save: 'Guardar', delete: 'Eliminar' },
  onboarding: {
    ...ptBR.onboarding, welcome: 'Bem-vindo ao Ninho Baby', intro: 'Em 1 minuto criamos um enxoval à medida do seu bebé, do clima da sua região e da época do nascimento.',
    babyName: 'Nome do bebé (ou alcunha)', born: 'O bebé já nasceu?', dueDate: 'Data prevista de parto',
    south: 'Sul (Brasil…)', north: 'Norte (Portugal, Europa…)',
  },
  home: { ...ptBR.home, hello: 'Olá, família de {name}!', quickAdd: 'Fotografar peça' },
  explain: { ...ptBR.explain, sized: '{size}: usado no {season} ({thermal}), ~{n} {months}' },
  wardrobe: { ...ptBR.wardrobe, title: 'Roupeiro', empty: 'Ainda não há peças. Fotografe a primeira — identificamos tipo, cor e tamanho.', wore: 'Usou hoje', laundry: 'Na lavandaria', returnLaundry: 'Voltou da lavandaria' },
  color: { ...ptBR.color, brown: 'Castanho', mint: 'Verde-água', lightblue: 'Azul-claro' },
  gifts: { ...ptBR.gifts, whatsapp: 'Enviar por WhatsApp' },
  settings: { ...ptBR.settings, title: 'Definições', laundry: 'Lavo roupa a cada', privacy: 'Os seus dados ficam neste dispositivo. Só a lista de presentes publicada vai para a nuvem.' },
}
export default ptPT
