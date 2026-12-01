export type UserRole = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN';

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
  date_joined: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  loaded_by_username: string | null;
  loaded_at: string;
  updated_at: string;
}

export type CellStatus = 'TRANSFER_POINT' | 'OCCUPIED' | 'FREE';

export interface LocationCell {
  code: string;
  column: string;
  row: number;
  is_transfer_point: boolean;
  status: CellStatus;
  pallet: Pallet | null;
}

export interface WarehouseMapSummary {
  total_locations: number;
  storage_capacity: number;
  occupied_count: number;
  free_count: number;
}

export interface WarehouseMapResponse {
  summary: WarehouseMapSummary;
  locations: LocationCell[];
}

export interface ShuttleStatus {
  identifier: string;
  status: string;
  battery_percentage: number;
  updated_at: string;
}

export interface StockMovement {
  id: number;
  movement_type: 'LOAD' | 'UNLOAD';
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  performed_by_username: string | null;
  created_at: string;
}

export interface DailyOccupancySnapshot {
  date: string;
  occupied_count: number;
  free_count: number;
  total_storage_capacity: number;
  is_synthetic: boolean;
}

export interface AuditorDashboardResponse {
  summary: {
    total_storage_capacity: number;
    occupied_count: number;
    free_count: number;
    occupancy_rate: number;
  };
  history: DailyOccupancySnapshot[];
  pallets: Pallet[];
  recent_movements: StockMovement[];
}

export interface LoadPalletPayload {
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  destination_location: string;
}

export interface UnloadPalletPayload {
  location_code: string;
}

export interface CreateUserPayload {
  username: string;
  password: string;
  role: UserRole;
  email?: string;
  first_name?: string;
  last_name?: string;
  is_active?: boolean;
}

export interface UpdateUserPayload {
  role?: UserRole;
  is_active?: boolean;
  email?: string;
  first_name?: string;
  last_name?: string;
}
