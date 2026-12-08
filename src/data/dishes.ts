import { Dish } from '@/src/types/duchef';
import { CHEFS } from './chefs';
import { EXTRA_DISHES } from './generated';
import { FOOD_PHOTOS } from './photos';

const PHOTO_BY_CAT: Record<string, string[]> = {
  'gastronomia-italiana': [FOOD_PHOTOS.trufflePasta, FOOD_PHOTOS.risotto, FOOD_PHOTOS.gnocchi],
  churrasqueiro: [FOOD_PHOTOS.churrascoPicanha, FOOD_PHOTOS.steakFire, FOOD_PHOTOS.bbqRibs],
  'gastronomia-japonesa': [FOOD_PHOTOS.sushiOmakase, FOOD_PHOTOS.sashimiPlatter, FOOD_PHOTOS.ramenBowl],
  'gastronomia-brasileira': [FOOD_PHOTOS.seafoodMoqueca, FOOD_PHOTOS.brazilianFeijoada, FOOD_PHOTOS.ceviche],
  'gastronomia-francesa': [FOOD_PHOTOS.frenchFineDining, FOOD_PHOTOS.duckConfit, FOOD_PHOTOS.tastingCourse],
  'jantar-romantico': [FOOD_PHOTOS.romanticDinner, FOOD_PHOTOS.winePairing, FOOD_PHOTOS.chocolateDessert],
  confeitaria: [FOOD_PHOTOS.pastryCake, FOOD_PHOTOS.chocolateDessert, FOOD_PHOTOS.macarons],
  'refeicoes-da-semana': [FOOD_PHOTOS.mealPrep, FOOD_PHOTOS.healthyBowl, FOOD_PHOTOS.salmonHealthy],
  'alimentacao-saudavel': [FOOD_PHOTOS.healthyBowl, FOOD_PHOTOS.salmonHealthy, FOOD_PHOTOS.mealPrep],
  'plant-based': [FOOD_PHOTOS.healthyBowl, FOOD_PHOTOS.risotto, FOOD_PHOTOS.artisanBread],
  'festas-e-eventos': [FOOD_PHOTOS.eventBanquet, FOOD_PHOTOS.charcuterie, FOOD_PHOTOS.artisanBread],
  'frutos-do-mar': [FOOD_PHOTOS.oystersSeafood, FOOD_PHOTOS.ceviche, FOOD_PHOTOS.seafoodMoqueca],
  'chef-em-casa': [FOOD_PHOTOS.tastingCourse, FOOD_PHOTOS.frenchFineDining, FOOD_PHOTOS.italianPasta],
  'outros-servicos': [FOOD_PHOTOS.brunchTable, FOOD_PHOTOS.winePairing, FOOD_PHOTOS.charcuterie],
  'cozinha-afetiva': [FOOD_PHOTOS.kitchenCooking, FOOD_PHOTOS.brazilianFeijoada, FOOD_PHOTOS.brunchTable],
};

// Dishes derived for every chef profile, plus extra synthetic dishes.
const DERIVED_DISHES: Dish[] = CHEFS.flatMap((chef, idx) => {
  const cat = chef.categories[0] ?? 'chef-em-casa';
  const imgs = PHOTO_BY_CAT[cat] ?? [chef.coverImage, FOOD_PHOTOS.tastingCourse];
  const m1 = chef.menus[0];
  return [
    {
      id: `dish-${idx * 2 + 1}`,
      chefId: chef.id,
      categoryId: cat,
      name: m1.courses[1] ?? `${chef.specialty} — Principal`,
      description: `Preparado na hora por ${chef.name} com ingredientes frescos selecionados.`,
      image: imgs[0 % imgs.length],
      course: cat === 'churrasqueiro' ? 'Assado' : cat === 'alimentacao-saudavel' ? 'Saudável' : 'Principal',
      priceEstimate: Math.round(chef.startingPrice * 0.72),
      prepTimeMin: 35,
      dietaryTags: m1.dietaryTags,
    },
    {
      id: `dish-${idx * 2 + 2}`,
      chefId: chef.id,
      categoryId: chef.categories[1] ?? cat,
      name: m1.courses[0] ?? `${chef.specialty} — Entrada`,
      description: `Entrada autoral que abre o menu "${m1.title}" de ${chef.name}.`,
      image: imgs[1 % imgs.length],
      course: cat === 'confeitaria' ? 'Sobremesa' : 'Entrada',
      priceEstimate: Math.round(chef.startingPrice * 0.45),
      prepTimeMin: 20,
      dietaryTags: ['Adaptável'],
    },
  ];
});

/** 540 pratos demonstrativos: 300 derivados dos 150 chefs + 240 pratos extras. */
export const DISHES: Dish[] = [...DERIVED_DISHES, ...EXTRA_DISHES];
