'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRealtimeTransactions } from '@/hooks/useRealtimeTransactions'
import {
  calculateNetProfit, getExpiringLeases, isRentPaid, formatINR, totalIncome,
} from '@/lib/calculations'
import type { Property, Tenant, MaintenanceLog } from '@/types/database'

export default function DashboardPage() {
  const { transactions, loading: txLoading } = useRealtimeTransactions()
  const [properties, setProperties] = useState<Property[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [propRes, tenRes, maintRes] = await Promise.all([
        supabase.from('properties').select('*').order('name'),
        supabase.from('tenants').select('*').eq('is_active', true).order('full_name'),
        supabase.from('maintenance_logs').select('*').order('log_date', { ascending: false }),
      ])
      setProperties(propRes.data ?? [])
      setTenants(tenRes.data ?? [])
      setMaintenanceLogs(maintRes.data ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const now = new Date()
  const thisMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  const thisMonthTx = transactions.filter(t => t.month === thisMonthStr)
  const expiringLeases = getExpiringLeases(tenants, 30)
  const today = now.getDate()
  const overdueTeants = tenants.filter(t => !isRentPaid(t.id, transactions) && today > 5)
  const netProfit = calculateNetProfit(thisMonthTx, maintenanceLogs)
  const totalRevenue = totalIncome(thisMonthTx)

  if (loading || txLoading) {
    return <div className="page-container page-loader"><div className="spinner" /></div>
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">🏠 Dashboard</h1>
        <p className="page-subtitle">
          {now.toLocaleString('en-IN', { month: 'long', year: 'numeric' })} overview
        </p>
      </div>

      {(expiringLeases.length > 0 || overdueTeants.length > 0) && (
        <div className="d-flex flex-col gap-10 mb-24">
          {expiringLeases.map(tenant => (
            <div key={tenant.id} className="alert-warning">
              <span className="text-xl">⚠️</span>
              <div>
                <strong className="alert-title-amber">Lease Expiring Soon</strong>
                <div className="text-muted text-13 mt-2">
                  {tenant.full_name}&apos;s lease ends on{' '}
                  <strong>{new Date(tenant.lease_end).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>
                </div>
              </div>
            </div>
          ))}
          {overdueTeants.map(tenant => (
            <div key={tenant.id} className="alert-danger">
              <span className="text-xl">🔴</span>
              <div>
                <strong className="alert-title-rose">Rent Overdue</strong>
                <div className="text-muted text-13 mt-2">
                  {tenant.full_name} has not paid rent for this month
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid-4 mb-24">
        <div className="stat-card">
          <div className="stat-value gradient-text">{formatINR(totalRevenue)}</div>
          <div className="stat-label">💰 Monthly Revenue</div>
        </div>
        <div className="stat-card">
          <div className={`stat-value ${netProfit >= 0 ? 'text-emerald' : 'text-rose'}`}>
            {formatINR(netProfit)}
          </div>
          <div className="stat-label">📈 Net Profit</div>
        </div>
        <div className="stat-card">
          <div className="stat-value-cyan">{tenants.length}</div>
          <div className="stat-label">👥 Active Tenants</div>
        </div>
        <div className="stat-card">
          <div className="stat-value-violet">{properties.length}</div>
          <div className="stat-label">🏘️ Properties</div>
        </div>
      </div>

      <h2 className="section-heading">📊 Property Breakdown — This Month</h2>
      <div className="d-flex flex-col gap-16 mb-32">
        {properties.map(prop => {
          const propTx = thisMonthTx.filter(t => t.property_id === prop.id)
          const propTenants = tenants.filter(t => t.property_id === prop.id)
          const propIncome = totalIncome(propTx)
          const paidCount = propTenants.filter(t => isRentPaid(t.id, propTx)).length
          const allPaid = paidCount === propTenants.length && propTenants.length > 0

          return (
            <div key={prop.id} className="glass-card p-20">
              <div className="prop-card-row">
                <div>
                  <div className="font-semibold text-lg">{prop.name}</div>
                  {prop.address && <div className="text-muted text-13 mt-2">{prop.address}</div>}
                </div>
                <div className="prop-stats-group">
                  <div className="text-right">
                    <div className="font-bold text-2xl text-emerald">{formatINR(propIncome)}</div>
                    <div className="text-xs text-muted text-upper">Collected</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-2xl">{paidCount}/{propTenants.length}</div>
                    <div className="text-xs text-muted text-upper">Paid</div>
                  </div>
                  <span className={`badge ${allPaid ? 'badge-green' : 'badge-amber'}`}>
                    {allPaid ? '✓ All Paid' : '⏳ Pending'}
                  </span>
                </div>
              </div>
            </div>
          )
        })}
        {properties.length === 0 && (
          <div className="glass-card p-40 text-center text-muted">
            No properties found. Add them in Supabase → Table Editor.
          </div>
        )}
      </div>

      <h2 className="section-heading">👥 Tenant Status</h2>
      <div className="glass-card overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tenant</th>
              <th>Property</th>
              <th>Monthly Rent</th>
              <th>Lease Ends</th>
              <th>This Month</th>
            </tr>
          </thead>
          <tbody>
            {tenants.map(tenant => {
              const prop = properties.find(p => p.id === tenant.property_id)
              const paid = isRentPaid(tenant.id, transactions)
              const leaseEnd = new Date(tenant.lease_end)
              const daysLeft = Math.ceil((leaseEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
              return (
                <tr key={tenant.id}>
                  <td>
                    <div className="font-semibold">{tenant.full_name}</div>
                    {tenant.phone && <div className="text-muted text-sm">{tenant.phone}</div>}
                  </td>
                  <td className="text-muted">{prop?.name ?? '—'}</td>
                  <td className="font-semibold">{formatINR(tenant.monthly_rent)}</td>
                  <td>
                    <div className="text-13">{new Date(tenant.lease_end).toLocaleDateString('en-IN')}</div>
                    {daysLeft <= 30 && daysLeft >= 0 && (
                      <div className="text-xs text-amber mt-2">{daysLeft}d left</div>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${paid ? 'badge-green' : today > 5 ? 'badge-red' : 'badge-gray'}`}>
                      {paid ? '✓ Paid' : today > 5 ? '✗ Overdue' : '⏳ Pending'}
                    </span>
                  </td>
                </tr>
              )
            })}
            {tenants.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center text-muted p-40">No active tenants found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
