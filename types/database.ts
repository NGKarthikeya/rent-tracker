export interface Property {
  id: string
  name: string
  address: string | null
  ghmc_property_tax: number
  created_at: string
}

export interface Tenant {
  id: string
  property_id: string
  full_name: string
  phone: string | null
  lease_start: string   // ISO date string "2026-01-15"
  lease_end: string
  security_deposit: number
  monthly_rent: number
  is_active: boolean
}

export interface Transaction {
  id: string
  property_id: string
  tenant_id: string
  month: string         // Always first of month: "2026-05-01"
  rent_amount: number
  electricity: number
  water: number
  garbage: number
  lpg: number
  parking_fee: number
  maintenance_fee: number
  late_fee: number
  payment_mode: 'cash' | 'upi' | 'bank_transfer' | null
  payment_date: string | null
  notes: string | null
}

export interface MaintenanceLog {
  id: string
  property_id: string
  tenant_id: string | null
  performed_by: 'owner' | 'tenant'
  description: string
  cost: number
  receipt_url: string | null
  log_date: string
}

export interface InventoryItem {
  id: string
  property_id: string
  item_name: string
  condition: 'good' | 'fair' | 'damaged' | 'missing'
  notes: string | null
  last_checked: string | null
}
