export const APP_NAME = 'SPOT';
export const APP_SLOGAN = 'Semua Kebutuhan Kuliner & Kurir Dalam Satu Aplikasi';
export const APP_COMPANY = 'SPOT Technology';

export const ORDER_STATUSES = [
  { value: 'PENDING', label: 'Menunggu', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'ACCEPTED_MERCHANT', label: 'Diterima Merchant', color: 'bg-orange-100 text-orange-800' },
  { value: 'PREPARING', label: 'Disiapkan', color: 'bg-orange-100 text-orange-800' },
  { value: 'READY', label: 'Siap Diambil', color: 'bg-green-100 text-green-800' },
  { value: 'PICKED_UP', label: 'Dalam Pengiriman', color: 'bg-indigo-100 text-indigo-800' },
  { value: 'DELIVERED', label: 'Selesai', color: 'bg-emerald-100 text-emerald-800' },
  { value: 'CANCELLED', label: 'Dibatalkan', color: 'bg-red-100 text-red-800' },
] as const;

// Courier order flow: Menunggu → Diterima Driver → Diambil → Selesai / Batal
export const COURIER_ORDER_STATUSES = [
  { value: 'PENDING', label: 'Menunggu', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'ACCEPTED_MERCHANT', label: 'Diterima Driver', color: 'bg-orange-100 text-orange-800' },
  { value: 'PICKED_UP', label: 'Diambil', color: 'bg-indigo-100 text-indigo-800' },
  { value: 'DELIVERED', label: 'Selesai', color: 'bg-emerald-100 text-emerald-800' },
  { value: 'CANCELLED', label: 'Batal', color: 'bg-red-100 text-red-800' },
] as const;

export const DEFAULT_COORDS = {
  Samarinda: { lat: -0.4948, lng: 117.1436 },
  Balikpapan: { lat: -1.2379, lng: 116.8529 },
  Tenggarong: { lat: -0.3833, lng: 116.6667 },
  Bandung: { lat: -6.9175, lng: 107.6191 },
};

export const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';
