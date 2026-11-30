import { CAFETERIA_MENU, CafeteriaCategory, MenuItem } from './campusData';

export type CafeteriaOrderStatus = 'New' | 'Preparing' | 'Ready' | 'Delivered';

export interface CafeteriaOrderItem {
  item: MenuItem;
  qty: number;
}

export interface CafeteriaOrder {
  id: string;
  orderNumber: string;
  studentName: string;
  universityId: string;
  phoneNumber: string;
  items: CafeteriaOrderItem[];
  total: number;
  note: string;
  idCardPhoto?: string;
  placedAt: string;
  status: CafeteriaOrderStatus;
}

export const CATEGORY_FALLBACK_IMAGES: Record<Exclude<CafeteriaCategory, 'All'>, string> = {
  'Hot Meals': CAFETERIA_MENU[0].image,
  Sandwiches: CAFETERIA_MENU[2].image,
  Beverages: CAFETERIA_MENU[6].image,
  Snacks: CAFETERIA_MENU[3].image,
};

export const INITIAL_CAFETERIA_ORDERS: CafeteriaOrder[] = [
  {
    id: 'ord-101',
    orderNumber: 'UEC-482',
    studentName: 'Shady Waleed',
    universityId: '477',
    phoneNumber: '0100 458 2910',
    items: [
      { item: CAFETERIA_MENU[0], qty: 1 }, // Crispy Chicken Crepe 95
      { item: CAFETERIA_MENU[6], qty: 1 }, // Iced Latte 75
    ],
    total: 170,
    note: 'Extra sauce on the side, less ice in latte',
    placedAt: '2 mins ago',
    status: 'New',
  },
  {
    id: 'ord-102',
    orderNumber: 'UEC-479',
    studentName: 'Mariam Adel',
    universityId: '512',
    phoneNumber: '0112 739 4021',
    items: [
      { item: CAFETERIA_MENU[2], qty: 2 }, // Cheese Sandwich 45 x2
      { item: CAFETERIA_MENU[8], qty: 1 }, // Iced Matcha 95
    ],
    total: 185,
    note: 'Roumy cheese toasted well',
    placedAt: '6 mins ago',
    status: 'New',
  },
  {
    id: 'ord-103',
    orderNumber: 'UEC-474',
    studentName: 'Omar Khaled',
    universityId: '389',
    phoneNumber: '0109 841 2265',
    items: [
      { item: CAFETERIA_MENU[1], qty: 1 }, // French Fries 40
      { item: CAFETERIA_MENU[10], qty: 1 }, // Red Bull 55
      { item: CAFETERIA_MENU[12], qty: 1 }, // Mineral Water 10
    ],
    total: 105,
    note: '',
    placedAt: '11 mins ago',
    status: 'Preparing',
  },
  {
    id: 'ord-104',
    orderNumber: 'UEC-468',
    studentName: 'Nourhan Tarek',
    universityId: '604',
    phoneNumber: '0122 503 1984',
    items: [
      { item: CAFETERIA_MENU[7], qty: 1 }, // Iced Mocha 85
      { item: CAFETERIA_MENU[3], qty: 1 }, // Chocolate Biscuits 25
    ],
    total: 110,
    note: 'Pickup after 10:30 lecture',
    placedAt: '18 mins ago',
    status: 'Ready',
  },
];

export function isCafeteriaStaffLogin(universityId: string, role?: string): boolean {
  if (role === 'Cafeteria') return true;
  return universityId === '5' || universityId === '55' || universityId === '500';
}
