export type PageKey = 'dashboard' | 'inventory' | 'orders' | 'customers' | 'reports' | 'settings';

export interface AdminMenuItem {
  page: PageKey;
  label: string;
  icon: string;
  /** Sumber angka badge di sisi kanan item (jika ada). */
  badge?: 'inventory';
}

export interface AdminMenuGroup {
  label: string;
  items: AdminMenuItem[];
}

/**
 * Sumber tunggal untuk side menu admin. Menambah/mengubah menu cukup dilakukan di sini,
 * tampilan sidebar akan mengikuti secara otomatis.
 */
export const ADMIN_MENU: AdminMenuGroup[] = [
  {
    label: 'MAIN MENU',
    items: [
      { page: 'dashboard', label: 'Dashboard', icon: 'bi-grid-1x2-fill' },
      { page: 'inventory', label: 'Inventory', icon: 'bi-box-seam', badge: 'inventory' },
      { page: 'orders', label: 'Sales orders', icon: 'bi-receipt' },
      { page: 'customers', label: 'Customers', icon: 'bi-people' }
    ]
  },
  {
    label: 'MANAGEMENT',
    items: [
      { page: 'reports', label: 'Reports', icon: 'bi-bar-chart-line' },
      { page: 'settings', label: 'Settings', icon: 'bi-gear' }
    ]
  }
];
