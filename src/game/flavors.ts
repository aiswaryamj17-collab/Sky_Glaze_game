import { DoughnutFlavor } from './types';

export const DOUGHNUT_FLAVORS: DoughnutFlavor[] = [
  {
    id: 'strawberry',
    name: 'Strawberry Sprinkle',
    doughTop: '#E9B16C',
    doughBase: '#C98740',
    doughShadow: '#9B5F22',
    glazeColor: '#EE6C8E',
    glazeHighlight: '#FFA3BC',
    glazeShadow: '#C8476A',
    toppingStyle: 'sprinkles',
    toppingColors: ['#FFF7D6', '#56CFE1', '#FDE047', '#FFFFFF', '#72EFDD'],
    widthFactor: 1.0,
  },
  {
    id: 'chocolate',
    name: 'Belgian Chocolate',
    doughTop: '#E5AA64',
    doughBase: '#C4813A',
    doughShadow: '#92581E',
    glazeColor: '#4E2C1E',
    glazeHighlight: '#7A4C39',
    glazeShadow: '#321910',
    toppingStyle: 'drizzle',
    toppingColors: ['#F3D5B5', '#D4A373'],
    widthFactor: 1.02,
  },
  {
    id: 'honey',
    name: 'Classic Honey Glaze',
    doughTop: '#F0BC76',
    doughBase: '#D39246',
    doughShadow: '#A26523',
    glazeColor: '#F7DC9F',
    glazeHighlight: '#FFF7E2',
    glazeShadow: '#D9AE62',
    toppingStyle: 'none',
    toppingColors: [],
    widthFactor: 1.0,
  },
  {
    id: 'matcha',
    name: 'Matcha Pistachio',
    doughTop: '#E7B16C',
    doughBase: '#C7873E',
    doughShadow: '#975E21',
    glazeColor: '#7FA666',
    glazeHighlight: '#B0D098',
    glazeShadow: '#587B44',
    toppingStyle: 'crumbs',
    toppingColors: ['#D7E8BA', '#4E6B3A', '#F4E8C1'],
    widthFactor: 0.98,
  },
  {
    id: 'blueberry',
    name: 'Blueberry Velvet',
    doughTop: '#E8B16D',
    doughBase: '#C6853D',
    doughShadow: '#965B20',
    glazeColor: '#5B67B0',
    glazeHighlight: '#8D98DE',
    glazeShadow: '#3E4885',
    toppingStyle: 'pearls',
    toppingColors: ['#FFFFFF', '#E2E8F0', '#FDE68A'],
    widthFactor: 0.99,
  },
  {
    id: 'lemon',
    name: 'Lemon Meringue',
    doughTop: '#EDBA74',
    doughBase: '#CF8F45',
    doughShadow: '#9D6223',
    glazeColor: '#F5CB42',
    glazeHighlight: '#FFF0A6',
    glazeShadow: '#CC9F1D',
    toppingStyle: 'drizzle',
    toppingColors: ['#FFFDF5', '#FEF3C7'],
    widthFactor: 0.98,
  },
  {
    id: 'caramel',
    name: 'Salted Caramel',
    doughTop: '#E5A960',
    doughBase: '#C17D35',
    doughShadow: '#8F551B',
    glazeColor: '#C97B35',
    glazeHighlight: '#EAA966',
    glazeShadow: '#98551B',
    toppingStyle: 'crumbs',
    toppingColors: ['#FFFBEB', '#78350F', '#FDE68A'],
    widthFactor: 1.01,
  },
];

export const GOLDEN_CRULLER_FLAVOR: DoughnutFlavor = {
  id: 'golden-cruller',
  name: 'Golden Honey Cruller',
  doughTop: '#F7C96B',
  doughBase: '#DD9B32',
  doughShadow: '#A46811',
  glazeColor: '#F5B82E',
  glazeHighlight: '#FFF6C2',
  glazeShadow: '#C78512',
  toppingStyle: 'pearls',
  toppingColors: ['#FFFFFF', '#FEF08A', '#FDE047'],
  widthFactor: 0.92,
  isBonus: true,
};

export function pickDoughnutFlavor(stackCount: number, lastFlavorId?: string): DoughnutFlavor {
  // Rare golden cruller appears occasionally after stack 4
  if (stackCount >= 4 && Math.random() < 0.11) {
    return GOLDEN_CRULLER_FLAVOR;
  }
  const pool = DOUGHNUT_FLAVORS.filter((f) => f.id !== lastFlavorId);
  return pool[Math.floor(Math.random() * pool.length)];
}
