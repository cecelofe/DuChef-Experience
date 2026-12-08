import { calculateBookingPrice } from '@/src/services/pricing';
import {
  AdminClient,
  AdminDispute,
  AdminPayout,
  Booking,
  Category,
  Chef,
  ChefMenu,
  Conversation,
  Coupon,
  Dish,
  Experience,
  QuoteProposal,
  RecurringPlan,
  Review,
  SupportTicket,
} from '@/src/types/duchef';
import {
  computeServiceScheduleWindow,
  formatDateIso,
  getRelativeIsoDate,
} from '@/src/utils/dates';
import { CHEF_PORTRAITS, FOOD_PHOTOS } from './photos';

/**
 * Deterministic synthetic marketplace dataset (DuChef V3.5).
 *
 * Everything here is generated from a fixed seed so screenshots, tests and demos
 * stay reproducible across reloads. Names, addresses, documents and availability
 * are fictional; no real person, address or certification is represented.
 */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(3500360);
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const money = (min: number, max: number) => Math.round(int(min, max) / 5) * 5;
const round1 = (value: number) => Number(value.toFixed(1));

const CURRENT_YEAR = new Date().getFullYear();

const CITIES: { city: string; neighborhoods: string[] }[] = [
  { city: 'São Paulo', neighborhoods: ['Jardins', 'Itaim Bibi', 'Pinheiros', 'Vila Madalena', 'Moema', 'Perdizes'] },
  { city: 'Rio de Janeiro', neighborhoods: ['Leblon', 'Ipanema', 'Botafogo', 'Tijuca', 'Barra da Tijuca', 'Laranjeiras'] },
  { city: 'Porto Alegre', neighborhoods: ['Moinhos de Vento', 'Bela Vista', 'Cidade Baixa', 'Tristeza', 'Petrópolis'] },
  { city: 'Curitiba', neighborhoods: ['Batel', 'Água Verde', 'Bigorrilho', 'Centro Cívico', 'Juvevê'] },
  { city: 'Florianópolis', neighborhoods: ['Jurerê', 'Lagoa da Conceição', 'Centro', 'Campeche', 'Trindade'] },
  { city: 'Goiânia', neighborhoods: ['Setor Bueno', 'Setor Sul', 'Marista', 'Jardim Goiás'] },
  { city: 'Brasília', neighborhoods: ['Asa Sul', 'Asa Norte', 'Lago Sul', 'Sudoeste'] },
  { city: 'Belo Horizonte', neighborhoods: ['Savassi', 'Lourdes', 'Funcionários', 'Pampulha'] },
  { city: 'Caxias do Sul', neighborhoods: ['Centro', 'Panazzolo', 'Exposição', 'Pio X'] },
  { city: 'Nova Petrópolis', neighborhoods: ['Centro', 'Bavária', 'Pousada da Neve'] },
  { city: 'Gramado', neighborhoods: ['Centro', 'Planalto', 'Carniel', 'Vale do Quilombo'] },
  { city: 'Canela', neighborhoods: ['Centro', 'São Luiz', 'Santa Marta', 'Vila Suzana'] },
];

const FIRST_NAMES = [
  'Alice', 'André', 'Antônio', 'Beatriz', 'Bernardo', 'Bianca', 'Bruno', 'Camila', 'Carla',
  'Caio', 'Clara', 'Daniel', 'Débora', 'Diego', 'Eduarda', 'Eduardo', 'Elisa', 'Fábio',
  'Fernanda', 'Felipe', 'Gabriel', 'Gabriela', 'Gustavo', 'Helena', 'Henrique', 'Isabela',
  'João', 'Juliana', 'Larissa', 'Leonardo', 'Letícia', 'Lucas', 'Luiza', 'Manuela', 'Marcelo',
  'Marina', 'Mateus', 'Nathália', 'Otávio', 'Paula', 'Pedro', 'Rafael', 'Renata', 'Ricardo',
  'Roberta', 'Sofia', 'Thiago', 'Valentina', 'Vinícius', 'Vitória',
];

const LAST_NAMES = [
  'Almeida', 'Antunes', 'Araújo', 'Barbosa', 'Barros', 'Bastos', 'Borges', 'Campos',
  'Cardoso', 'Carvalho', 'Castro', 'Costa', 'Dias', 'Duarte', 'Faria', 'Ferraz', 'Ferreira',
  'Freitas', 'Gomes', 'Lima', 'Lopes', 'Machado', 'Mendes', 'Moura', 'Nogueira', 'Oliveira',
  'Pereira', 'Pinto', 'Prado', 'Ramos', 'Rezende', 'Ribeiro', 'Rocha', 'Salles', 'Sampaio',
  'Santos', 'Silva', 'Silveira', 'Siqueira', 'Souza', 'Teixeira', 'Vasconcelos', 'Viana',
];

const CATEGORY_SPECIALTIES: { categoryId: string; specialty: string; dishes: string[] }[] = [
  { categoryId: 'chef-em-casa', specialty: 'Chef particular em casa', dishes: ['Menu degustação', 'Jantar autoral', 'Almoço em família'] },
  { categoryId: 'churrasqueiro', specialty: 'Churrasco e parrilla', dishes: ['Picanha na brasa', 'Costela de 8 horas', 'Provoleta com chimichurri'] },
  { categoryId: 'festas-e-eventos', specialty: 'Eventos e recepções', dishes: ['Coquetel volante', 'Buffet de festa', 'Estação de massas'] },
  { categoryId: 'jantar-romantico', specialty: 'Jantares românticos', dishes: ['Menu a dois', 'Risoto trufado', 'Sobremesa empratada'] },
  { categoryId: 'refeicoes-da-semana', specialty: 'Refeições da semana', dishes: ['Marmitas balanceadas', 'Planejamento semanal', 'Comida caseira'] },
  { categoryId: 'confeitaria', specialty: 'Confeitaria e pâtisserie', dishes: ['Bolo autoral', 'Macarons', 'Sobremesas finas'] },
  { categoryId: 'gastronomia-italiana', specialty: 'Cozinha italiana artesanal', dishes: ['Massas frescas', 'Ravioli de burrata', 'Tiramisù'] },
  { categoryId: 'gastronomia-japonesa', specialty: 'Culinária japonesa', dishes: ['Sushi omakase', 'Sashimi', 'Ramen artesanal'] },
  { categoryId: 'gastronomia-brasileira', specialty: 'Cozinha brasileira contemporânea', dishes: ['Moqueca', 'Feijoada leve', 'Ceviche brasileiro'] },
  { categoryId: 'gastronomia-francesa', specialty: 'Alta gastronomia francesa', dishes: ['Menu empratado', 'Confit de pato', 'Tarte tatin'] },
  { categoryId: 'alimentacao-saudavel', specialty: 'Alimentação saudável', dishes: ['Bowls nutritivos', 'Salmon grelhado', 'Menu plant-forward'] },
  { categoryId: 'plant-based', specialty: 'Cozinha plant-based', dishes: ['Risoto vegetal', 'Burgers vegetais', 'Menu vegano'] },
  { categoryId: 'frutos-do-mar', specialty: 'Frutos do mar', dishes: ['Ostras frescas', 'Camarões grelhados', 'Moqueca de frutos do mar'] },
  { categoryId: 'cozinha-afetiva', specialty: 'Cozinha afetiva brasileira', dishes: ['Feijoada de família', 'Brunch caseiro', 'Doces de vó'] },
  { categoryId: 'cozinha-mediterranea', specialty: 'Cozinha mediterrânea', dishes: ['Mezze de entrada', 'Peixes na brasa', 'Saladas levianas'] },
  { categoryId: 'cozinha-arabe', specialty: 'Cozinha árabe', dishes: ['Esfihas abertas', 'Cordeiro com especiarias', 'Baklava'] },
  { categoryId: 'cozinha-mexicana', specialty: 'Cozinha mexicana', dishes: ['Tacos autorais', 'Ceviche mexicano', 'Churros'] },
  { categoryId: 'padaria-artesanal', specialty: 'Padaria artesanal', dishes: ['Pão de fermentação natural', 'Croissants', 'Focaccia'] },
  { categoryId: 'chocolateria', specialty: 'Chocolateria artesanal', dishes: ['Bombons autorais', 'Torta de chocolate', 'Chocolate quente'] },
  { categoryId: 'bebidas-e-drinks', specialty: 'Bartender e drinks', dishes: ['Coquetéis autorais', 'Harmonização de vinhos', 'Drinks sem álcool'] },
  { categoryId: 'eventos-corporativos', specialty: 'Eventos corporativos', dishes: ['Coffee break', 'Almoço executivo', 'Coquetel de confraternização'] },
  { categoryId: 'casamentos-e-celebracoes', specialty: 'Casamentos e celebrações', dishes: ['Jantar de casamento', 'Brunch de celebração', 'Menu de gala'] },
  { categoryId: 'equipes-e-garcons', specialty: 'Equipes de serviço', dishes: ['Serviço empratado', 'Coquetel volante', 'Recepção de convidados'] },
  { categoryId: 'chef-fixo', specialty: 'Chef fixo residencial', dishes: ['Planejamento semanal', 'Refeições recorrentes', 'Menu familiar'] },
];

const MENU_TITLES = [
  'Noite na Toscana', 'Parrilla Porteña', 'Omakase Privado', 'Raízes Brasileiras',
  'Le Petit Jardin', 'Brunch da Manhã', 'Mesa Mediterrânea', 'Do Mar à Mesa',
  'Cozinha de Família', 'Jantar de Celebração', 'Menu Plant-Forward', 'Sabor de Minas',
  'Arabe na Mesa', 'Tacos & Festa', 'Pâtisserie Autoral', 'Coffee Break Executivo',
  'Mesa de Chocolates', 'Drinks & Petiscos', 'Casamento à Mesa', 'Estação Italiana',
];

const MENU_SUBTITLES = [
  'Entrada, principal e sobremesa preparados na hora',
  'Menu degustação com ingredientes frescos de produtores locais',
  'Serviço completo com montagem, atendimento e limpeza',
  'Cardápio demo adaptável para restrições alimentares',
];

const TAG_POOL = [
  ['Sem Glúten'],
  ['Sem Lactose'],
  ['Vegetariano'],
  ['Vegano'],
  ['Sem Glúten', 'Sem Lactose'],
  ['Frutos do Mar'],
  ['Adaptável'],
];

const SPECIALTY_TAGS = ['Massas frescas', 'Risotos', 'Carnes na brasa', 'Peixes', 'Confitaria', 'Menus execuivos', 'Cozinha afetiva', 'Street food', 'Pratos autorais'];
const LANGUAGE_POOL = ['Português', 'Inglês', 'Espanhol', 'Italiano', 'Francês'];
const RESPONSE_TIMES = ['em até 15 min', 'em até 30 min', 'em até 1h', 'em até 2h'];
const COVER_POOL = Object.values(FOOD_PHOTOS);
const AVAILABLE_OFFSETS = [1, 2, 3, 5, 6, 8, 10, 12, 15, 18, 21, 26];

function buildAvailableDates(index: number): string[] {
  const count = 7 + (index % 4);
  const offsets = AVAILABLE_OFFSETS.map((offset) => getRelativeIsoDate(offset + (index % 3)));
  return Array.from(new Set(offsets)).slice(0, count).sort();
}

function buildMenu(chefIndex: number, specialty: { dishes: string[] }, price: number): ChefMenu {
  const tags = TAG_POOL[chefIndex % TAG_POOL.length];
  const title = MENU_TITLES[chefIndex % MENU_TITLES.length];
  return {
    id: `menu-g-${chefIndex + 1}`,
    title,
    subtitle: MENU_SUBTITLES[chefIndex % MENU_SUBTITLES.length],
    pricePerGuest: price + 15,
    minGuests: 4 + (chefIndex % 4),
    courses: [
      `${specialty.dishes[0]} de entrada`,
      `${specialty.dishes[1] ?? specialty.dishes[0]} como principal`,
      `${specialty.dishes[2] ?? 'Sobremesa da casa'} para finalizar`,
    ],
    dietaryTags: tags,
    durationHours: 3 + (chefIndex % 3),
    ingredientsSummary: ['Ingredientes frescos', 'Produtores locais (demo)', 'Temperos naturais'],
    crossContaminationRisks: tags.includes('Sem Glúten') ? ['Avaliar contaminação cruzada com trigo'] : [],
    storageInstructions: 'Consumir imediatamente após o preparo. Sobras refrigeradas por até 24h (demo).',
  };
}

export const GENERATED_CHEFS: Chef[] = Array.from({ length: 120 }, (_, index) => {
  const cityEntry = CITIES[index % CITIES.length];
  const neighborhood = cityEntry.neighborhoods[index % cityEntry.neighborhoods.length];
  const firstName = FIRST_NAMES[(index * 7 + 3) % FIRST_NAMES.length];
  const lastName = LAST_NAMES[(index * 11 + 5) % LAST_NAMES.length];
  const specialty = CATEGORY_SPECIALTIES[index % CATEGORY_SPECIALTIES.length];
  const secondary = CATEGORY_SPECIALTIES[(index * 3 + 7) % CATEGORY_SPECIALTIES.length];
  const price = money(80, 260);
  const rating = Number((4.55 + ((index * 13) % 45) / 100).toFixed(2));
  const categories = Array.from(
    new Set([specialty.categoryId, secondary.categoryId, index % 4 === 0 ? 'chef-em-casa' : specialty.categoryId])
  );
  const menu = buildMenu(index, specialty, price);
  const status: Chef['approvalStatus'] =
    index % 23 === 0 ? 'pending' : index % 37 === 0 ? 'suspended' : 'approved';

  return {
    id: `chef-${31 + index}`,
    name: `${firstName} ${lastName}`,
    specialty: specialty.specialty,
    bio: `Profissional demonstrativo de ${specialty.specialty.toLowerCase()} em ${neighborhood}, ${cityEntry.city}. Perfil criado para a base sintética DuChef V3.5.`,
    avatar: CHEF_PORTRAITS[index % CHEF_PORTRAITS.length],
    coverImage: COVER_POOL[index % COVER_POOL.length],
    city: cityEntry.city,
    neighborhood,
    distanceKm: round1(0.8 + (index % 115) / 10),
    mapX: 8 + ((index * 7) % 84),
    mapY: 18 + ((index * 13) % 70),
    demoCurated: status === 'approved',
    approvalStatus: status,
    rating,
    reviewCount: 12 + ((index * 17) % 220),
    yearsExperience: 3 + (index % 23),
    completedEvents: 24 + ((index * 19) % 380),
    responseTime: RESPONSE_TIMES[index % RESPONSE_TIMES.length],
    availableToday: index % 3 === 0,
    recommended: index % 9 === 0,
    startingPrice: price,
    maxGuests: 12 + (index % 49),
    verifiedDietaryTags: index % 5 === 0 ? [] : TAG_POOL[index % TAG_POOL.length],
    ingredientPolicy:
      'Ingredientes selecionados no dia do atendimento. Restrições alimentares são confirmadas explicitamente antes do pagamento simulado. Nenhuma certificação oficial é alegada.',
    categories,
    specialties: [
      SPECIALTY_TAGS[index % SPECIALTY_TAGS.length],
      SPECIALTY_TAGS[(index + 3) % SPECIALTY_TAGS.length],
      specialty.dishes[0],
    ],
    languages: [LANGUAGE_POOL[0], LANGUAGE_POOL[1 + (index % 4)]],
    credentials: [
      'Perfil demonstrativo DuChef V3.5',
      `${3 + (index % 18)} anos de experiência`,
      'Dados sintéticos — sem verificação real',
    ],
    availableDates: buildAvailableDates(index),
    menus: [menu],
    services: [
      specialty.specialty,
      menu.title,
      index % 2 === 0 ? 'Eventos corporativos (demo)' : 'Celebrações em família (demo)',
    ],
  };
});

const DISH_COMMENT = [
  'Preparado na hora com ingredientes frescos e finalização do chef.',
  'Receita autoral pensada para o menu demonstrativo.',
  'Prato equilibrado, adaptável a restrições alimentares.',
];

export const EXTRA_DISHES: Dish[] = GENERATED_CHEFS.flatMap((chef, index) => {
  const specialty = CATEGORY_SPECIALTIES[index % CATEGORY_SPECIALTIES.length];
  return specialty.dishes.slice(0, 2).map((dishName, dishIndex) => ({
    id: `dish-g-${index + 1}-${dishIndex + 1}`,
    chefId: chef.id,
    categoryId: chef.categories[dishIndex % chef.categories.length],
    name: dishName,
    description: `${DISH_COMMENT[(index + dishIndex) % DISH_COMMENT.length]} Prato demonstrativo de ${chef.name}.`,
    image: COVER_POOL[(index * 2 + dishIndex) % COVER_POOL.length],
    course: dishIndex === 0 ? 'Principal' : 'Entrada',
    priceEstimate: Math.max(22, Math.round(chef.startingPrice * (dishIndex === 0 ? 0.72 : 0.4))),
    prepTimeMin: 20 + ((index + dishIndex) % 40),
    dietaryTags: chef.verifiedDietaryTags,
    ingredients: ['Ingredientes frescos (demo)', 'Temperos naturais'],
    crossContaminationRisks: chef.verifiedDietaryTags.includes('Sem Glúten')
      ? ['Avaliar contaminação cruzada com trigo']
      : [],
    substitutions: ['Adaptável a restrições alimentares com confirmação do chef'],
    storageInstructions: 'Consumir imediatamente. Sobras refrigeradas por até 24h (demo).',
  }));
});

export const GENERATED_CATEGORIES: Category[] = [
  ['gastronomia-asiatica', 'Cozinha Asiática', 'Asiática', 'restaurant-outline'],
  ['cozinha-arabe', 'Cozinha Árabe', 'Árabe', 'restaurant-outline'],
  ['cozinha-mediterranea', 'Cozinha Mediterrânea', 'Mediterrânea', 'leaf-outline'],
  ['cozinha-mexicana', 'Cozinha Mexicana', 'Mexicana', 'flame-outline'],
  ['cozinha-indiana', 'Cozinha Indiana', 'Indiana', 'restaurant-outline'],
  ['cozinha-peruana', 'Cozinha Peruana', 'Peruana', 'fish-outline'],
  ['cozinha-tailandesa', 'Cozinha Tailandesa', 'Tailandesa', 'restaurant-outline'],
  ['cozinha-coreana', 'Cozinha Coreana', 'Coreana', 'restaurant-outline'],
  ['cozinha-vegana', 'Cozinha Vegana', 'Vegana', 'leaf-outline'],
  ['cozinha-saudavel', 'Cozinha Saudável', 'Saudável', 'nutrition-outline'],
  ['padaria-artesanal', 'Padaria Artesanal', 'Padaria', 'cafe-outline'],
  ['chocolateria', 'Chocolateria', 'Chocolate', 'ice-cream-outline'],
  ['sorvetes', 'Sorvetes Artesanais', 'Sorvetes', 'ice-cream-outline'],
  ['bebidas-e-drinks', 'Bebidas e Drinks', 'Drinks', 'wine-outline'],
  ['cafe-e-brunch', 'Café e Brunch', 'Brunch', 'cafe-outline'],
  ['aulas-de-cozinha', 'Aulas de Cozinha', 'Aulas', 'school-outline'],
  ['equipes-e-garcons', 'Equipes e Garçons', 'Equipes', 'people-outline'],
  ['eventos-corporativos', 'Eventos Corporativos', 'Corporativo', 'business-outline'],
  ['casamentos-e-celebracoes', 'Casamentos e Celebrações', 'Casamentos', 'heart-circle-outline'],
  ['refeicoes-corporativas', 'Refeições Corporativas', 'Corporativo', 'briefcase-outline'],
  ['chef-fixo', 'Chef Fixo', 'Chef fixo', 'repeat-outline'],
].map(([id, name, shortName, icon], index) => ({
  id,
  name,
  shortName,
  description: `Categoria demonstrativa ${name.toLowerCase()} com profissionais sintéticos.`,
  icon,
  image: COVER_POOL[(index * 3 + 1) % COVER_POOL.length],
  homePrimary: false,
  active: true,
})) as Category[];

export const GENERATED_EXPERIENCES: Experience[] = Array.from({ length: 60 }, (_, index) => {
  const chef = GENERATED_CHEFS[index % GENERATED_CHEFS.length];
  const menu = chef.menus[0];
  return {
    id: `exp-g-${index + 1}`,
    title: `${MENU_TITLES[index % MENU_TITLES.length]} com ${chef.name.split(' ')[0]}`,
    subtitle: menu.subtitle,
    description: `Experiência demonstrativa conduzida por ${chef.name} em ${chef.neighborhood}, ${chef.city}.`,
    chefId: chef.id,
    categoryId: chef.categories[0],
    image: COVER_POOL[index % COVER_POOL.length],
    pricePerGuest: menu.pricePerGuest,
    minGuests: menu.minGuests,
    maxGuests: Math.min(chef.maxGuests, menu.minGuests + 18),
    duration: `${menu.durationHours}h`,
    rating: Number((4.6 + ((index * 7) % 39) / 100).toFixed(2)),
    locationLabel: `Na sua residência · ${chef.city}`,
    included: ['Chef particular', 'Menu em 3 tempos', 'Limpeza da cozinha (demo)'],
  };
});

const REVIEW_AUTHORS = [
  'Ana Beatriz', 'Carlos Eduardo', 'Débora Lins', 'Enzo Prado', 'Fernanda Torres',
  'Gustavo Lima', 'Helena Duarte', 'Igor Menezes', 'Joana Freitas', 'Kleber Rocha',
  'Lúcia Barros', 'Márcio Pires', 'Nara Campos', 'Otávio Salles', 'Priscila Moraes',
  'Quirino Alves', 'Rita Nogueira', 'Samuel Tavares', 'Tânia Ribeiro', 'Ubiratan Souza',
];

const REVIEW_COMMENTS = [
  'Serviço impecável e pratos muito bem apresentados. (Demonstração)',
  'Adaptou as restrições alimentares com cuidado e transparência.',
  'Chegou no horário, organizou a cozinha e entregou tudo como combinado.',
  'Menu equilibrado, ingredientes frescos e atendimento atencioso.',
  'Experiência excelente para receber convidados em casa.',
  'Comunicação clara no chat e checklist de segurança alimentar completo.',
];

export const GENERATED_REVIEWS: Review[] = Array.from({ length: 750 }, (_, index) => {
  const chef = GENERATED_CHEFS[index % GENERATED_CHEFS.length];
  return {
    id: `rev-g-${index + 1}`,
    chefId: chef.id,
    authorName: REVIEW_AUTHORS[index % REVIEW_AUTHORS.length],
    authorCity: chef.city,
    rating: index % 11 === 0 ? 4.5 : 5,
    date: getRelativeIsoDate(-(1 + (index % 150))),
    eventType: `${chef.menus[0].title} · ${4 + (index % 10)} pessoas`,
    comment: `${REVIEW_COMMENTS[index % REVIEW_COMMENTS.length]} — ${chef.name}.`,
    tags: index % 2 === 0 ? ['Pontualidade', 'Sabor memorável'] : ['Organização', 'Cozinha limpa'],
    visible: index % 37 !== 0,
  };
});

const PRESENTIAL_STATUSES: Booking['status'][] = [
  'concluido', 'solicitado', 'aceito', 'cancelado', 'preparo', 'em_andamento',
  'pago_simulado', 'concluido', 'concluido',
];
const DELIVERY_STATUSES: Booking['status'][] = [
  'concluido', 'solicitado', 'aceito', 'cancelado', 'preparo', 'embalando', 'saiu_entrega', 'entregue', 'concluido',
];
const EXECUTION_STATUSES = new Set<Booking['status']>([
  'preparo', 'embalando', 'saiu_entrega', 'entregue', 'a_caminho', 'chegou', 'em_andamento', 'concluido',
]);
const GENERATED_CLIENT_NAMES = [
  'Renata Valença', 'Bruno Siqueira', 'Carolina Mansur', 'Diego Fontes', 'Elisa Brandão',
  'Felipe Arruda', 'Gabriela Seixas', 'Henrique Villas', 'Isabela Porto', 'João Vitor Assis',
  'Larissa Camargo', 'Marcelo Furtado', 'Natália Braga', 'Pedro Salgado', 'Rafaela Mendonça',
  'Sérgio Bittencourt', 'Tatiana Fagundes', 'Vitor Andrade', 'Yara Coelho', 'Zeca Marques',
];

function paymentStatusForGenerated(status: Booking['status']): Booking['paymentStatus'] {
  if (status === 'cancelado') return 'reembolsado_demo';
  if (EXECUTION_STATUSES.has(status)) return 'simulado_pago';
  return 'pendente';
}

let generatedSlots = new Set<string>();

export const GENERATED_BOOKINGS: Booking[] = Array.from({ length: 280 }, (_, index) => {
  const chef = GENERATED_CHEFS[index % GENERATED_CHEFS.length];
  const menu = chef.menus[0];
  const flowKind: 'presencial' | 'entrega' = index % 9 < 4 ? 'entrega' : 'presencial';
  const status = flowKind === 'entrega'
    ? DELIVERY_STATUSES[index % DELIVERY_STATUSES.length]
    : PRESENTIAL_STATUSES[index % PRESENTIAL_STATUSES.length];
  const isHistorical = status === 'concluido' || status === 'cancelado';
  const guests = Math.max(menu.minGuests, 4 + ((index * 3) % 14));
  const addons = index % 7 === 0 ? [{ id: 'addon-wine', label: 'Harmonização de vinhos (demo)', price: 120 }] : [];

  let date = isHistorical
    ? getRelativeIsoDate(-(5 + (index % 45)))
    : chef.availableDates[(index % chef.availableDates.length + 1) % chef.availableDates.length];
  let slotKey = `${chef.id}|${date}`;
  let attempt = 0;
  while (generatedSlots.has(slotKey)) {
    attempt += 1;
    date = isHistorical
      ? getRelativeIsoDate(-(5 + ((index + attempt) % 60)))
      : chef.availableDates[attempt % chef.availableDates.length];
    slotKey = `${chef.id}|${date}`;
  }
  if (status !== 'cancelado') generatedSlots.add(slotKey);

  const time = index % 2 === 0 ? '19:30' : '12:30';
  const schedule = computeServiceScheduleWindow({
    startTime: time,
    durationHours: menu.durationHours,
    distanceKm: chef.distanceKm,
  });
  const pricing = calculateBookingPrice({
    pricePerGuest: menu.pricePerGuest,
    guests,
    ingredientProvider: index % 3 === 0 ? 'conjunto' : 'chef',
    addons,
    distanceKm: chef.distanceKm,
    travelFeeOverrideCents: flowKind === 'entrega' ? 0 : undefined,
    deliveryFee: flowKind === 'entrega' ? 18 : 0,
    commissionPercent: 10,
    clientServiceFeePercent: 5,
  });
  const paymentStatus = paymentStatusForGenerated(status);
  const deliveryFeeCents = flowKind === 'entrega' ? pricing.deliveryFeeCents : undefined;
  const dietaryAllergies = index % 6 === 0 ? ['Sem Lactose'] : [];

  return {
    id: `bk-g-${index + 1}`,
    code: `DC-${CURRENT_YEAR}-${2000 + index}`,
    chefId: chef.id,
    clientName: GENERATED_CLIENT_NAMES[index % GENERATED_CLIENT_NAMES.length],
    serviceType: chef.services[0],
    modalityId: flowKind === 'entrega' ? 'entregas_gastronomicas' : 'chef_em_casa',
    flowKind,
    menuId: menu.id,
    menuTitle: menu.title,
    selectedDishIds: [],
    date,
    time: schedule.startTime,
    endTime: schedule.endTime,
    durationHours: schedule.durationHours,
    prepMinutes: schedule.prepMinutes,
    travelMinutes: schedule.travelMinutes,
    guests,
    address: `Rua Sintética, ${120 + index * 7} · ${chef.neighborhood}, ${chef.city}`,
    dietaryNotes: dietaryAllergies.length > 0 ? '1 convidado com restrição alimentar demo.' : 'Sem restrições informadas.',
    allergies: dietaryAllergies,
    dietaryConfirmationRequired: false,
    dietaryConfirmedByChef: true,
    ingredientProvider: index % 3 === 0 ? 'conjunto' : 'chef',
    addons,
    extraExpenses: [],
    deliveryDetails:
      flowKind === 'entrega'
        ? {
            fulfillmentMode: 'entrega_chef',
            recipientName: GENERATED_CLIENT_NAMES[index % GENERATED_CLIENT_NAMES.length],
            instructions: 'Entregar na portaria do endereço demonstrativo.',
            deliveryFeeCents: deliveryFeeCents ?? 0,
            radiusKm: 8,
            attempts: [],
          }
        : undefined,
    deliveryCode:
      flowKind === 'entrega' && status !== 'cancelado'
        ? {
            code: String(4000 + (index % 6000)).padStart(4, '0'),
            purpose: 'entrega',
            expiresAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
            attempts: 0,
            maxAttempts: 3,
          }
        : undefined,
    arrivalCode:
      flowKind === 'presencial' && (status === 'em_andamento' || status === 'a_caminho')
        ? {
            code: String(1000 + (index % 9000)).padStart(4, '0'),
            purpose: 'chegada',
            expiresAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
            attempts: 0,
            maxAttempts: 3,
          }
        : undefined,
    checkInOut:
      status === 'em_andamento'
        ? { checkedInAt: new Date().toISOString() }
        : undefined,
    baseSubtotal: pricing.baseSubtotal,
    ingredientsCost: pricing.ingredientsCost,
    travelFee: pricing.travelFee,
    deliveryFee: pricing.deliveryFee,
    addonsTotal: pricing.addonsTotal,
    extraExpensesTotal: 0,
    tipAmount: 0,
    platformFee: pricing.platformFee,
    platformCommission: pricing.platformCommission,
    discountAmount: pricing.discountAmount,
    totalPrice: pricing.totalPrice,
    chefNetPayout: pricing.chefNetPayout,
    baseSubtotalCents: pricing.baseSubtotalCents,
    ingredientsCostCents: pricing.ingredientsCostCents,
    travelFeeCents: pricing.travelFeeCents,
    deliveryFeeCents,
    addonsTotalCents: pricing.addonsTotalCents,
    extraExpensesTotalCents: 0,
    tipAmountCents: 0,
    platformFeeCents: pricing.platformFeeCents,
    platformCommissionCents: pricing.platformCommissionCents,
    discountAmountCents: pricing.discountAmountCents,
    totalPriceCents: pricing.totalPriceCents,
    chefNetPayoutCents: pricing.chefNetPayoutCents,
    paymentMethod: index % 2 === 0 ? 'cartao_simulado' : 'pix_simulado',
    paymentStatus,
    status,
    cancelReason: status === 'cancelado' ? 'Cancelamento demonstrativo sintético.' : undefined,
    createdAt: formatDateIso(new Date(Date.now() - (index + 2) * 86_400_000)),
    reviewed: status === 'concluido',
  };
});

export const GENERATED_PROPOSALS: QuoteProposal[] = Array.from({ length: 138 }, (_, index) => {
  const chef = GENERATED_CHEFS[index % GENERATED_CHEFS.length];
  const menu = chef.menus[0];
  const guests = Math.max(menu.minGuests, 6 + (index % 12));
  const pricing = calculateBookingPrice({
    pricePerGuest: menu.pricePerGuest,
    guests,
    ingredientProvider: 'chef',
    addons: [],
    distanceKm: chef.distanceKm,
    commissionPercent: 10,
    clientServiceFeePercent: 5,
  });
  const status: QuoteProposal['status'] = index % 5 < 3 ? 'enviada' : index % 5 === 3 ? 'solicitado' : 'recusada';
  return {
    id: `prop-g-${index + 1}`,
    code: `ORC-${CURRENT_YEAR}-${2000 + index}`,
    chefId: chef.id,
    clientName: GENERATED_CLIENT_NAMES[(index + 3) % GENERATED_CLIENT_NAMES.length],
    serviceType: chef.services[0],
    menuId: menu.id,
    menuTitle: menu.title,
    durationHours: menu.durationHours,
    date: chef.availableDates[index % chef.availableDates.length],
    time: index % 2 === 0 ? '20:00' : '12:30',
    guests,
    address: `Rua Sintética, ${300 + index * 5} · ${chef.neighborhood}, ${chef.city}`,
    dietaryNotes: index % 4 === 0 ? '1 convidado celíaco (demo).' : 'Sem restrições.',
    allergies: index % 4 === 0 ? ['Sem Glúten'] : [],
    ingredientProvider: 'chef',
    addons: [],
    estimatedTotal: pricing.totalPrice,
    estimatedTotalCents: pricing.totalPriceCents,
    chefNote: `Proposta sintética para ${menu.title}. Condições demonstrativas.`,
    status,
    createdAt: getRelativeIsoDate(-(1 + (index % 20))),
  };
});

export const GENERATED_CONVERSATIONS: Conversation[] = Array.from({ length: 85 }, (_, index) => {
  const chef = GENERATED_CHEFS[index % GENERATED_CHEFS.length];
  const clientName = GENERATED_CLIENT_NAMES[(index + 7) % GENERATED_CLIENT_NAMES.length];
  const menu = chef.menus[0];
  return {
    id: `conv-g-${index + 1}`,
    chefId: chef.id,
    clientName,
    clientAvatar: CHEF_PORTRAITS[index % CHEF_PORTRAITS.length],
    bookingCode: GENERATED_BOOKINGS[index % GENERATED_BOOKINGS.length]?.code,
    unreadCount: index % 6 === 0 ? 1 : 0,
    lastUpdated: index % 2 === 0 ? 'Ontem' : 'Hoje',
    messages: [
      {
        id: `m-g-${index}-1`,
        sender: 'client',
        kind: 'text',
        text: `Olá! Queria entender melhor o menu "${menu.title}" para ${4 + (index % 10)} convidados.`,
        timestamp: '10:20',
        read: true,
      },
      {
        id: `m-g-${index}-2`,
        sender: 'pro',
        kind: 'text',
        text: 'Claro! Posso adaptar as etapas e confirmar as restrições alimentares antes do pagamento demonstrativo.',
        timestamp: '10:24',
        read: true,
      },
    ],
  };
});

export const GENERATED_PAYOUTS: AdminPayout[] = GENERATED_BOOKINGS.filter(
  (booking) =>
    booking.paymentStatus === 'simulado_pago' &&
    booking.status !== 'cancelado' &&
    // Presential-only payouts keep gross === commission + net under the legacy
    // reconciliation contract used by the certified financial audit.
    booking.flowKind !== 'entrega'
)
  .slice(0, 100)
  .map((booking, index) => {
    const chef = GENERATED_CHEFS.find((item) => item.id === booking.chefId);
    const grossCents =
      booking.baseSubtotalCents +
      booking.ingredientsCostCents +
      booking.travelFeeCents +
      (booking.deliveryFeeCents ?? 0) +
      booking.addonsTotalCents;
    return {
      id: `pay-g-${index + 1}`,
      chefId: booking.chefId,
      chefName: chef?.name ?? 'Profissional demo',
      bookingCode: booking.code,
      grossAmount: grossCents / 100,
      commissionAmount: booking.platformCommission,
      netAmount: booking.chefNetPayout,
      date: booking.date,
      status: index % 3 === 0 ? 'pendente' : 'pago',
    };
  });

export const GENERATED_COUPONS: Coupon[] = Array.from({ length: 44 }, (_, index) => ({
  code: `DEMO${String(index + 1).padStart(2, '0')}`,
  description:
    index % 2 === 0
      ? `${5 + (index % 15)}% OFF demonstrativo em contratações`
      : `R$ ${20 + (index % 8) * 10} OFF demonstrativo`,
  discountType: index % 2 === 0 ? 'percent' : 'fixed',
  value: index % 2 === 0 ? 5 + (index % 15) : 20 + (index % 8) * 10,
  minOrder: 200 + (index % 6) * 100,
  active: index % 9 !== 0,
  usageCount: 3 + ((index * 7) % 180),
}));

export const GENERATED_SUPPORT_TICKETS: SupportTicket[] = Array.from({ length: 45 }, (_, index) => ({
  id: `sup-g-${index + 1}`,
  requester: index % 3 === 0 ? GENERATED_CHEFS[index % GENERATED_CHEFS.length].name : GENERATED_CLIENT_NAMES[index % GENERATED_CLIENT_NAMES.length],
  role: index % 3 === 0 ? 'Chef' : 'Cliente',
  subject: [
    'Dúvida sobre reagendamento demonstrativo',
    'Comprovante de reserva para relatório',
    'Restrição alimentar incluída após o aceite',
    'Ajuste de endereço sintético',
    'Verificação documental pendente (demo)',
  ][index % 5],
  priority: (['baixa', 'media', 'alta'] as const)[index % 3],
  date: getRelativeIsoDate(-(1 + (index % 30))),
  status: (['aberto', 'respondido', 'fechado'] as const)[index % 3],
}));

export const GENERATED_DISPUTES: AdminDispute[] = Array.from({ length: 22 }, (_, index) => {
  const booking = GENERATED_BOOKINGS[index % GENERATED_BOOKINGS.length];
  const chef = GENERATED_CHEFS.find((item) => item.id === booking.chefId);
  return {
    id: `disp-g-${index + 1}`,
    bookingCode: booking.code,
    clientName: booking.clientName,
    chefName: chef?.name ?? 'Profissional demo',
    amount: 60 + (index % 10) * 45,
    reason: [
      'Divergência sobre taxa de deslocamento demonstrativa',
      'Reagendamento com menos de 24h',
      'Ajuste de insumos em duplicidade',
      'Entrega sintética não recebida',
    ][index % 4],
    date: getRelativeIsoDate(-(2 + (index % 25))),
    status: (['aberta', 'mediacao', 'resolvida'] as const)[index % 3],
  };
});

export const GENERATED_ADMIN_CLIENTS: AdminClient[] = Array.from({ length: 25 }, (_, index) => ({
  id: `cli-g-${index + 1}`,
  name: GENERATED_CLIENT_NAMES[index % GENERATED_CLIENT_NAMES.length] + (index >= 20 ? ' II' : ''),
  email: `cliente.sintetico${index + 1}@exemplo.com.br`,
  city: CITIES[index % CITIES.length].city,
  joinedAt: getRelativeIsoDate(-(20 + index * 4)),
  bookingsCount: 1 + (index % 8),
  totalSpent: 650 + index * 380,
  status: index % 11 === 0 ? 'inativo' : 'ativo',
}));

export const GENERATED_RECURRING_PLANS: RecurringPlan[] = Array.from({ length: 39 }, (_, index) => {
  const chef = GENERATED_CHEFS[index % GENERATED_CHEFS.length];
  const menu = chef.menus[0];
  const frequency = (['semanal', 'quinzenal', 'mensal', 'refeicoes_semana'] as const)[index % 4];
  const status = (['ativa', 'pausada', 'cancelada'] as const)[index % 3];
  const occurrences = Array.from({ length: 6 }, (_, occurrenceIndex) => ({
    id: `occ-g-${index}-${occurrenceIndex}`,
    date: getRelativeIsoDate(2 + occurrenceIndex * (frequency === 'semanal' ? 7 : frequency === 'quinzenal' ? 14 : 30)),
    time: index % 2 === 0 ? '19:00' : '12:00',
    status: (status === 'cancelada' ? 'cancelada' : occurrenceIndex === 2 ? 'pausada' : 'agendada') as RecurringPlan['occurrences'][number]['status'],
  }));
  return {
    id: `rec-g-${index + 1}`,
    code: `REC-${CURRENT_YEAR}-${1000 + index}`,
    chefId: chef.id,
    clientName: GENERATED_CLIENT_NAMES[(index + 5) % GENERATED_CLIENT_NAMES.length],
    modalityId: index % 2 === 0 ? 'contratacao_recorrente' : 'refeicoes_personalizadas',
    menuTitle: menu.title,
    frequency,
    time: index % 2 === 0 ? '19:00' : '12:00',
    guests: 2 + (index % 6),
    estimatedPerOccurrence: menu.pricePerGuest * (2 + (index % 6)),
    status,
    occurrences,
    createdAt: getRelativeIsoDate(-(30 + index)),
  };
});

/** Synthetic event/company/team records used by the Events module documentation. */
export const SYNTHETIC_COMPANIES = Array.from({ length: 25 }, (_, index) => ({
  id: `company-${index + 1}`,
  name: `Empresa Demo ${index + 1} Ltda.`,
  city: CITIES[index % CITIES.length].city,
  costCenters: [`CC-${String(index + 1).padStart(3, '0')}`],
  approver: GENERATED_ADMIN_CLIENTS[index % GENERATED_ADMIN_CLIENTS.length].name,
  monthlyEvents: 1 + (index % 6),
}));

export const SYNTHETIC_EVENTS = Array.from({ length: 40 }, (_, index) => ({
  id: `event-${index + 1}`,
  kind: (['aniversario', 'casamento', 'churrasco', 'confraternizacao', 'jantar', 'corporativo'] as const)[index % 6],
  guests: 8 + (index % 60),
  city: CITIES[index % CITIES.length].city,
  chefId: GENERATED_CHEFS[index % GENERATED_CHEFS.length].id,
  status: (['planejado', 'confirmado', 'concluido', 'cancelado'] as const)[index % 4],
}));

export const SYNTHETIC_TEAMS = Array.from({ length: 30 }, (_, index) => ({
  id: `team-${index + 1}`,
  eventId: SYNTHETIC_EVENTS[index % SYNTHETIC_EVENTS.length].id,
  leadChefId: GENERATED_CHEFS[index % GENERATED_CHEFS.length].id,
  roles: ['chef', 'garcom', 'auxiliar', index % 2 === 0 ? 'bartender' : 'confeiteiro'],
  membersCount: 3 + (index % 5),
}));

export const GENERATED_DATASET_SUMMARY = {
  chefs: GENERATED_CHEFS.length,
  extraDishes: EXTRA_DISHES.length,
  categories: GENERATED_CATEGORIES.length,
  experiences: GENERATED_EXPERIENCES.length,
  reviews: GENERATED_REVIEWS.length,
  bookings: GENERATED_BOOKINGS.length,
  proposals: GENERATED_PROPOSALS.length,
  conversations: GENERATED_CONVERSATIONS.length,
  payouts: GENERATED_PAYOUTS.length,
  coupons: GENERATED_COUPONS.length,
  supportTickets: GENERATED_SUPPORT_TICKETS.length,
  disputes: GENERATED_DISPUTES.length,
  recurringPlans: GENERATED_RECURRING_PLANS.length,
  companies: SYNTHETIC_COMPANIES.length,
  events: SYNTHETIC_EVENTS.length,
  teams: SYNTHETIC_TEAMS.length,
};
