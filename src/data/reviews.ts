import { Review } from '@/src/types/duchef';
import { getRelativeIsoDate } from '@/src/utils/dates';
import { CHEFS } from './chefs';
import { GENERATED_REVIEWS } from './generated';

const AUTHOR_NAMES = [
  'Mariana Costa', 'Eduardo Almeida', 'Fernanda Lemos', 'Ricardo Neves', 'Juliana Prado',
  'Henrique Bastos', 'Gustavo Meireles', 'Beatriz Salles', 'Pedro Henrique', 'Andréa Soares',
  'Lucas Faria', 'Carolina Viana', 'Thiago Ribeiro', 'Larissa Rocha', 'Roberto Silveira',
  'Isabella Moura', 'Daniela Azevedo', 'Marcelo Tavares', 'Patrícia Gomes', 'Fábio Rezende',
  'Amanda Queiroz', 'Sérgio Barreto', 'Natália Ferraz', 'Renato Machado', 'Cláudia Pires',
  'Bruno Nogueira', 'Vanessa Lima', 'Leonardo Dias', 'Gabriela Pinto', 'Vitor Hugo',
  'Tatiana Ribeiro', 'Rodrigo Campos', 'Paula Mendes', 'Caio Teixeira', 'Simone Duarte',
  'Rafael Cardoso', 'Aline Borges', 'Thiago Naves', 'Luana Freitas', 'Diego Vasconcelos',
  'Bianca Amaral', 'Marcelo Antunes', 'Camila Peixoto', 'Matheus Monteiro', 'Sofia Barroso',
  'Flávio Moreira', 'Helena Sampaio', 'João Pedro', 'Clara Siqueira', 'Vinícius Moura',
  'Lúcia Andrade', 'Gabriel Rocha',
];

const COMMENTS = [
  'Pontual, organizado e comida memorável. Deixou a cozinha impecável ao final!',
  'Superou todas as expectativas dos convidados. Já queremos repetir em breve.',
  'Pratos servidos na temperatura exata, ingredientes frescos e atendimento muito simpático.',
  'Adaptou sem dificuldade as restrições alimentares de dois convidados. Nota dez.',
  'Facilitou toda a nossa noite — não precisamos nos preocupar com nada.',
];

const TAG_SETS = [
  ['Pontualidade', 'Sabor memorável'],
  ['Cozinha limpa', 'Simpatia'],
  ['Apresentação', 'Organização'],
  ['Custo-benefício', 'Pontualidade'],
];

// 52 curated reviews + 750 deterministic synthetic reviews (802 total).
const BASE_REVIEWS: Review[] = AUTHOR_NAMES.map((authorName, i) => {
  const chef = CHEFS[i % 27];
  return {
    id: `rev-${String(i + 1).padStart(2, '0')}`,
    chefId: chef.id,
    authorName,
    authorCity: chef.city,
    rating: i % 7 === 0 ? 4.8 : 5,
    date: getRelativeIsoDate(-(i * 3 + 2)),
    eventType: `${chef.menus[0].title} · ${4 + (i % 8)} pessoas`,
    comment: `${COMMENTS[i % COMMENTS.length]} (${chef.name} — ${chef.neighborhood}).`,
    tags: TAG_SETS[i % TAG_SETS.length],
    visible: true,
  };
});

export const INITIAL_REVIEWS: Review[] = [...BASE_REVIEWS, ...GENERATED_REVIEWS];
