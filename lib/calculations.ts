import type { Transaction, MaintenanceLog, Tenant } from '@/types/database'

// Net profit for one property in one month
// = all money collected − all owner-paid maintenance costs
export function calculateNetProfit(
  transactions: Transaction[],
  maintenanceLogs: MaintenanceLog[]
): number {
  const totalCollected = transactions.reduce((sum, t) =>
    sum + t.rent_amount + t.electricity + t.water +
    t.garbage + t.lpg + t.parking_fee + t.maintenance_fee + t.late_fee, 0)

  const ownerMaintenance = maintenanceLogs
    .filter(log => log.performed_by === 'owner')
    .reduce((sum, log) => sum + log.cost, 0)

  return totalCollected - ownerMaintenance
}

// Percentage change between two months for a specific bill
export function percentageChange(current: number, previous: number): number {
  if (previous === 0) return 0
  return Math.round(((current - previous) / previous) * 100)
}

// Tenants whose lease ends within `days` days from today
export function getExpiringLeases(tenants: Tenant[], days = 30): Tenant[] {
  const today = new Date()
  return tenants.filter(t => {
    const leaseEnd = new Date(t.lease_end)
    const diffMs = leaseEnd.getTime() - today.getTime()
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
    return diffDays >= 0 && diffDays <= days
  })
}

// Check if a tenant has a transaction logged for the current month
export function isRentPaid(tenantId: string, transactions: Transaction[]): boolean {
  const now = new Date()
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  return transactions.some(t => t.tenant_id === tenantId && t.month === thisMonth)
}

// Suggest a rent increase when creating a renewal lease term
export function suggestNewRent(currentRent: number, increasePercent = 7): number {
  return Math.round(currentRent * (1 + increasePercent / 100))
}

// Total income for a set of transactions
export function totalIncome(transactions: Transaction[]): number {
  return transactions.reduce((sum, t) =>
    sum + t.rent_amount + t.electricity + t.water +
    t.garbage + t.lpg + t.parking_fee + t.maintenance_fee + t.late_fee, 0)
}

// Format currency in INR
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}
