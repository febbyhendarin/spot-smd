// User roles
export type UserRole = 'CUSTOMER' | 'MERCHANT' | 'DRIVER' | 'ADMIN';

// Order statuses
export type OrderStatus = 'PENDING' | 'ACCEPTED_MERCHANT' | 'PREPARING' | 'READY' | 'PICKED_UP' | 'DELIVERED' | 'CANCELLED';

// Payment methods
export type PaymentMethod = 'WALLET' | 'CASH';

// Pages/routes for each role
export type LandingPage = 'landing';
export type CustomerPage = 'customer-home' | 'customer-search' | 'customer-merchant-detail' | 'customer-cart' | 'customer-checkout' | 'customer-order-tracking' | 'customer-order-history' | 'customer-profile' | 'customer-chat' | 'customer-kurir';
export type MerchantPage = 'merchant-dashboard' | 'merchant-menu' | 'merchant-orders' | 'merchant-analytics' | 'merchant-wallet' | 'merchant-settings' | 'merchant-chat';
export type DriverPage = 'driver-home' | 'driver-orders' | 'driver-delivery' | 'driver-earnings' | 'driver-chat' | 'driver-profile';
export type AdminPage = 'admin-dashboard' | 'admin-users' | 'admin-merchants' | 'admin-orders' | 'admin-reports' | 'admin-fraud' | 'admin-settings' | 'admin-zones' | 'admin-commission';
export type AppPage = LandingPage | CustomerPage | MerchantPage | DriverPage | AdminPage;

// User
export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  avatar?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

// Relation user info (common shape used in includes)
export interface RelationUser {
  id: string;
  name: string;
  phone?: string;
  avatar?: string;
}

export interface CustomerProfile {
  id: string;
  userId: string;
  zoneCityId?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  zoneCity?: ZoneCity;
  user?: RelationUser;
}

export interface MerchantProfile {
  id: string;
  userId: string;
  zoneCityId?: string;
  name: string;
  description?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  logo?: string;
  banner?: string;
  isOpen: boolean;
  rating: number;
  totalOrders: number;
  zoneCity?: ZoneCity;
  user?: {
    id: string;
    name: string;
    phone?: string;
  };
}

export interface DriverProfile {
  id: string;
  userId: string;
  zoneCityId?: string;
  vehicleType: string;
  vehiclePlate?: string;
  isOnline: boolean;
  rating: number;
  totalOrders: number;
  zoneCity?: ZoneCity;
  user?: RelationUser;
}

export interface ZoneCity {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  isActive: boolean;
}

export interface ZoneKecamatan {
  id: string;
  name: string;
  cityId: string;
  latitude: number;
  longitude: number;
  isActive: boolean;
}

export interface MenuItem {
  id: string;
  merchantId: string;
  categoryId?: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  isAvailable: boolean;
  totalSold: number;
  category?: MenuCategory;
}

export interface MenuCategory {
  id: string;
  merchantId: string;
  name: string;
  sortOrder: number;
  items?: MenuItem[];
}

export interface CartItem {
  menuItem: MenuItem;
  merchant: MerchantProfile;
  quantity: number;
  notes?: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: number;
  price: number;
  notes?: string;
  menuItem?: MenuItem;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  merchantId?: string;
  driverId?: string;
  status: OrderStatus;
  subtotal: number;
  deliveryFee: number;
  tax: number;
  serviceFee: number;
  danaTalangan: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: string;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  destinationAddress: string;
  destinationLat: number;
  destinationLng: number;
  routePolyline?: string;
  estimatedDistance?: number;
  estimatedTime?: number;
  notes?: string;
  ratedByCustomer?: boolean;
  ratedByDriver?: boolean;
  createdAt: string;
  customer?: CustomerProfile;
  merchant?: MerchantProfile;
  driver?: DriverProfile;
  items?: OrderItem[];
}

export interface Wallet {
  id: string;
  userId: string;
  balance: number;
}

export interface WalletTransaction {
  id: string;
  walletId: string;
  type: string;
  amount: number;
  description?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  orderId: string;
  senderId: string;
  senderRole: string;
  message: string;
  createdAt: string;
}

export interface Promo {
  id: string;
  code: string;
  description?: string;
  discountType: string;
  discountValue: number;
  minOrder: number;
  maxDiscount?: number;
}

export interface AppSettings {
  appName: string;
  slogan: string;
  companyName: string;
  logo: string;
  whatsapp: string;
  driverCommission: number;
  merchantCommission: number;
  taxRate: number;
  serviceFeeRate: number;
}
