import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { Svg, Circle, Line, Path, Rect } from 'react-native-svg';

/**
 * Catálogo semântico de iconografia gastronômica.
 *
 * Cada chave representa um conceito do produto (não um nome de arquivo). Os
 * ícones desenhados à mão são SVGs originais da DuChef; os demais usam a
 * biblioteca Ionicons com o mesmo tamanho, espessura e alinhamento.
 */
export type GastronomyIconName =
  | 'chef'
  | 'chef_home'
  | 'churrasqueiro'
  | 'cozinheiro'
  | 'confeitaria'
  | 'buffet'
  | 'pizzaiolo'
  | 'sushi'
  | 'bartender'
  | 'garcom'
  | 'auxiliar'
  | 'marmitas'
  | 'refeicoes'
  | 'delivery'
  | 'retirada'
  | 'eventos'
  | 'casamentos'
  | 'festas'
  | 'empresas'
  | 'familia'
  | 'ingredientes'
  | 'compras'
  | 'estoque'
  | 'equipamentos'
  | 'seguranca_alimentar'
  | 'agenda'
  | 'pedidos'
  | 'carteira'
  | 'pagamentos'
  | 'localizacao'
  | 'rastreamento'
  | 'avaliacoes'
  | 'suporte'
  | 'ia'
  | 'receitas'
  | 'crm'
  | 'cozinha'
  | 'voz'
  | 'geladeira'
  | 'camera'
  | 'pdf'
  | 'qr'
  | 'clube'
  | 'fidelidade'
  | 'indicacao'
  | 'gift'
  | 'sair'
  | 'configuracoes';

interface CustomIconProps {
  size: number;
  color: string;
  strokeWidth: number;
}

const commonProps = (color: string, strokeWidth: number) => ({
  stroke: color,
  strokeWidth,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none' as const,
});

function ChefHatIcon({ size, color, strokeWidth }: CustomIconProps) {
  const p = commonProps(color, strokeWidth);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 12.6C5.3 12.6 4 11.2 4 9.5C4 7.8 5.3 6.4 7 6.4C7.3 4.5 8.9 3 10.9 3C11.9 3 12.9 3.4 13.6 4.2C14.2 3.5 15.1 3 16.1 3C18.2 3 20 4.8 20 6.9C20 8.8 18.6 10.2 16.9 10.4" {...p} />
      <Path d="M7 12.6V20H17V12.6" {...p} />
      <Path d="M7 12.6C8.7 14 15.3 14 17 12.6" {...p} />
      <Line x1="10" y1="16.5" x2="10" y2="20" {...p} />
      <Line x1="14" y1="16.5" x2="14" y2="20" {...p} />
    </Svg>
  );
}

function GrillIcon({ size, color, strokeWidth }: CustomIconProps) {
  const p = commonProps(color, strokeWidth);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 13H19C19 16.6 15.9 19.5 12 19.5C8.1 19.5 5 16.6 5 13Z" {...p} />
      <Line x1="8" y1="19.5" x2="7" y2="22" {...p} />
      <Line x1="16" y1="19.5" x2="17" y2="22" {...p} />
      <Line x1="8.5" y1="13" x2="8.5" y2="16" {...p} />
      <Line x1="12" y1="13" x2="12" y2="17" {...p} />
      <Line x1="15.5" y1="13" x2="15.5" y2="16" {...p} />
      <Path d="M12 10C10.7 8.6 11.4 6.9 12.9 6.2C12.5 7.6 13.7 8.1 13.7 9.2C13.7 10 13 10.5 12 10Z" {...p} />
    </Svg>
  );
}

function SushiIcon({ size, color, strokeWidth }: CustomIconProps) {
  const p = commonProps(color, strokeWidth);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 14.2C5 12.2 7 11 9 11H15C17 11 19 12.2 19 14.2C19 16.2 17 17.4 15 17.4H9C7 17.4 5 16.2 5 14.2Z" {...p} />
      <Path d="M6.2 11.4C6.2 8.7 8.4 7 12 7C15.6 7 17.8 8.7 17.8 11.4" {...p} />
      <Line x1="6.4" y1="12.6" x2="6.4" y2="15.8" {...p} />
      <Line x1="17.6" y1="12.6" x2="17.6" y2="15.8" {...p} />
      <Line x1="10" y1="14.6" x2="14" y2="14.6" {...p} />
    </Svg>
  );
}

function PizzaIcon({ size, color, strokeWidth }: CustomIconProps) {
  const p = commonProps(color, strokeWidth);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3L20 19C15.3 20.3 8.7 20.3 4 19Z" {...p} />
      <Path d="M4 19C8.7 20.7 15.3 20.7 20 19" {...p} />
      <Circle cx="12" cy="10" r="1.1" {...p} />
      <Circle cx="9.4" cy="14.6" r="1.1" {...p} />
      <Circle cx="14.6" cy="15" r="1.1" {...p} />
    </Svg>
  );
}

function CakeIcon({ size, color, strokeWidth }: CustomIconProps) {
  const p = commonProps(color, strokeWidth);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 14H19V20H5Z" {...p} />
      <Path d="M7.5 10.5H16.5V14H7.5Z" {...p} />
      <Path d="M7.5 12.2C8.6 13.2 10.2 12 11.3 13C12.4 14 13.6 12.4 14.8 13.3C15.5 13.8 16 13.6 16.5 13.3" {...p} />
      <Line x1="12" y1="7.4" x2="12" y2="10.5" {...p} />
      <Path d="M12 5.2C12.8 6 12.8 6.8 12 7.4C11.2 6.8 11.2 6 12 5.2Z" {...p} />
    </Svg>
  );
}

function CocktailIcon({ size, color, strokeWidth }: CustomIconProps) {
  const p = commonProps(color, strokeWidth);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 4H20L12 13Z" {...p} />
      <Line x1="12" y1="13" x2="12" y2="19.5" {...p} />
      <Line x1="8" y1="20" x2="16" y2="20" {...p} />
      <Circle cx="15.6" cy="6.6" r="1.5" {...p} />
      <Line x1="16.8" y1="5.4" x2="18.6" y2="3.6" {...p} />
    </Svg>
  );
}

function LunchboxIcon({ size, color, strokeWidth }: CustomIconProps) {
  const p = commonProps(color, strokeWidth);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="4.5" y="9" width="15" height="11" rx="2" {...p} />
      <Path d="M9 9V7.2C9 6 9.9 5 11.1 5H12.9C14.1 5 15 6 15 7.2V9" {...p} />
      <Line x1="4.5" y1="12.4" x2="19.5" y2="12.4" {...p} />
      <Line x1="10" y1="15.4" x2="14" y2="15.4" {...p} />
    </Svg>
  );
}

function WaiterIcon({ size, color, strokeWidth }: CustomIconProps) {
  const p = commonProps(color, strokeWidth);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 13.6C4 9.4 7.6 6 12 6C16.4 6 20 9.4 20 13.6Z" {...p} />
      <Line x1="2" y1="13.6" x2="22" y2="13.6" {...p} />
      <Line x1="12" y1="6" x2="12" y2="4.2" {...p} />
      <Circle cx="12" cy="3.2" r="1" {...p} />
      <Path d="M8.4 17.4L12 20.4L15.6 17.4" {...p} />
    </Svg>
  );
}

function PotIcon({ size, color, strokeWidth }: CustomIconProps) {
  const p = commonProps(color, strokeWidth);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 10H19V17C19 18.7 17.7 20 16 20H8C6.3 20 5 18.7 5 17Z" {...p} />
      <Path d="M6.5 10V8.7C6.5 7.8 7.2 7 8.1 7H15.9C16.8 7 17.5 7.8 17.5 8.7V10" {...p} />
      <Line x1="3" y1="12.2" x2="5" y2="12.2" {...p} />
      <Line x1="19" y1="12.2" x2="21" y2="12.2" {...p} />
      <Path d="M9 4.8C9.9 4.1 9.5 3.6 9.1 3" {...p} />
      <Path d="M13 4.8C13.9 4.1 13.5 3.6 13.1 3" {...p} />
    </Svg>
  );
}

interface IoniconMapping {
  ionicon: keyof typeof Ionicons.glyphMap;
}

const CUSTOM: Partial<Record<GastronomyIconName, (props: CustomIconProps) => React.ReactElement>> = {
  chef: ChefHatIcon,
  chef_home: ChefHatIcon,
  churrasqueiro: GrillIcon,
  cozinheiro: PotIcon,
  confeitaria: CakeIcon,
  pizzaiolo: PizzaIcon,
  sushi: SushiIcon,
  bartender: CocktailIcon,
  garcom: WaiterIcon,
  marmitas: LunchboxIcon,
  buffet: WaiterIcon,
};

const IONICONS: Record<string, IoniconMapping> = {
  auxiliar: { ionicon: 'people-outline' },
  refeicoes: { ionicon: 'fast-food-outline' },
  delivery: { ionicon: 'bicycle-outline' },
  retirada: { ionicon: 'bag-handle-outline' },
  eventos: { ionicon: 'sparkles-outline' },
  casamentos: { ionicon: 'heart-circle-outline' },
  festas: { ionicon: 'musical-notes-outline' },
  empresas: { ionicon: 'business-outline' },
  familia: { ionicon: 'people-circle-outline' },
  ingredientes: { ionicon: 'leaf-outline' },
  compras: { ionicon: 'basket-outline' },
  estoque: { ionicon: 'file-tray-stacked-outline' },
  equipamentos: { ionicon: 'construct-outline' },
  seguranca_alimentar: { ionicon: 'shield-checkmark-outline' },
  agenda: { ionicon: 'calendar-outline' },
  pedidos: { ionicon: 'receipt-outline' },
  carteira: { ionicon: 'wallet-outline' },
  pagamentos: { ionicon: 'card-outline' },
  localizacao: { ionicon: 'location-outline' },
  rastreamento: { ionicon: 'navigate-outline' },
  avaliacoes: { ionicon: 'star-outline' },
  suporte: { ionicon: 'headset-outline' },
  ia: { ionicon: 'sparkles-outline' },
  receitas: { ionicon: 'book-outline' },
  crm: { ionicon: 'people-outline' },
  cozinha: { ionicon: 'timer-outline' },
  voz: { ionicon: 'mic-outline' },
  geladeira: { ionicon: 'snow-outline' },
  camera: { ionicon: 'camera-outline' },
  pdf: { ionicon: 'document-text-outline' },
  qr: { ionicon: 'qr-code-outline' },
  clube: { ionicon: 'ribbon-outline' },
  fidelidade: { ionicon: 'diamond-outline' },
  indicacao: { ionicon: 'share-social-outline' },
  gift: { ionicon: 'gift-outline' },
  sair: { ionicon: 'log-out-outline' },
  configuracoes: { ionicon: 'settings-outline' },
};

export function SemanticIcon({
  name,
  size = 20,
  color = '#166534',
  strokeWidth = 1.8,
  accessibilityLabel,
}: {
  name: GastronomyIconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  accessibilityLabel?: string;
}) {
  const custom = CUSTOM[name];
  if (custom) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel ?? name}
        style={{ width: size, height: size }}
      >
        {custom({ size, color, strokeWidth })}
      </View>
    );
  }
  const mapping = IONICONS[name];
  return (
    <Ionicons
      name={mapping?.ionicon ?? 'restaurant-outline'}
      size={size}
      color={color}
      accessibilityLabel={accessibilityLabel ?? name}
    />
  );
}

/** Semantic mapping for the 30 marketplace categories. */
export const CATEGORY_SEMANTIC_ICONS: Record<string, GastronomyIconName> = {
  'chef-em-casa': 'chef_home',
  churrasqueiro: 'churrasqueiro',
  'festas-e-eventos': 'eventos',
  'jantar-romantico': 'casamentos',
  'refeicoes-da-semana': 'marmitas',
  confeitaria: 'confeitaria',
  'outros-servicos': 'buffet',
  'gastronomia-italiana': 'pizzaiolo',
  'gastronomia-japonesa': 'sushi',
  'gastronomia-brasileira': 'cozinheiro',
  'gastronomia-francesa': 'chef',
  'gastronomia-asiatica': 'cozinheiro',
  'alimentacao-saudavel': 'ingredientes',
  'plant-based': 'ingredientes',
  'frutos-do-mar': 'cozinheiro',
  'cozinha-afetiva': 'cozinheiro',
  'cozinha-arabe': 'cozinheiro',
  'cozinha-mediterranea': 'cozinheiro',
  'cozinha-mexicana': 'cozinheiro',
  'cozinha-indiana': 'cozinheiro',
  'cozinha-peruana': 'cozinheiro',
  'cozinha-tailandesa': 'cozinheiro',
  'cozinha-coreana': 'cozinheiro',
  'cozinha-vegana': 'ingredientes',
  'cozinha-saudavel': 'ingredientes',
  'padaria-artesanal': 'confeitaria',
  'chocolateria': 'confeitaria',
  'sorvetes': 'confeitaria',
  'bebidas-e-drinks': 'bartender',
  'cafe-e-brunch': 'cozinheiro',
  'aulas-de-cozinha': 'receitas',
  'equipes-e-garcons': 'garcom',
  'eventos-corporativos': 'empresas',
  'casamentos-e-celebracoes': 'casamentos',
  'refeicoes-corporativas': 'refeicoes',
  'chef-fixo': 'familia',
};

export function semanticIconForCategory(categoryId: string): GastronomyIconName {
  return CATEGORY_SEMANTIC_ICONS[categoryId] ?? 'chef';
}

/** Human-readable catalog used by documentation and the Demo Center. */
export const GASTRONOMY_ICON_LABELS: { name: GastronomyIconName; label: string }[] = [
  { name: 'chef', label: 'Chef particular' },
  { name: 'churrasqueiro', label: 'Churrasqueiro' },
  { name: 'cozinheiro', label: 'Cozinheiro residencial' },
  { name: 'confeitaria', label: 'Confeitaria' },
  { name: 'buffet', label: 'Buffet' },
  { name: 'pizzaiolo', label: 'Pizzaiolo' },
  { name: 'sushi', label: 'Sushi' },
  { name: 'bartender', label: 'Bartender' },
  { name: 'garcom', label: 'Garçom' },
  { name: 'auxiliar', label: 'Auxiliar' },
  { name: 'marmitas', label: 'Marmitas' },
  { name: 'refeicoes', label: 'Refeições' },
  { name: 'delivery', label: 'Delivery' },
  { name: 'retirada', label: 'Retirada' },
  { name: 'eventos', label: 'Eventos' },
  { name: 'casamentos', label: 'Casamentos' },
  { name: 'festas', label: 'Festas' },
  { name: 'empresas', label: 'Empresas' },
  { name: 'familia', label: 'Família' },
  { name: 'ingredientes', label: 'Ingredientes' },
  { name: 'compras', label: 'Compras' },
  { name: 'estoque', label: 'Estoque' },
  { name: 'equipamentos', label: 'Equipamentos' },
  { name: 'seguranca_alimentar', label: 'Segurança alimentar' },
  { name: 'agenda', label: 'Agenda' },
  { name: 'pedidos', label: 'Pedidos' },
  { name: 'carteira', label: 'Carteira' },
  { name: 'pagamentos', label: 'Pagamentos' },
  { name: 'localizacao', label: 'Localização' },
  { name: 'rastreamento', label: 'Rastreamento' },
  { name: 'avaliacoes', label: 'Avaliações' },
  { name: 'suporte', label: 'Suporte' },
  { name: 'ia', label: 'Inteligência artificial' },
];
