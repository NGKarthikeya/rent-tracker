'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { formatINR, suggestNewRent } from '@/lib/calculations'
import type { Property, Tenant, InventoryItem } from '@/types/database'

const CONDITION_CONFIG = {
  good:    { label: 'Good',    class: 'badge-green', icon: '✅' },
  fair:    { label: 'Fair',    class: 'badge-amber', icon: '⚠️' },
  damaged: { label: 'Damaged', class: 'badge-red',   icon: '🔴' },
  missing: { label: 'Missing', class: 'badge-red',   icon: '❌' },
}

export default function TenantsPage() {
  const [properties, setProperties] = useState<Property[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showInactive, setShowInactive] = useState(false)
  const [showAddItem, setShowAddItem] = useState(false)
  const [newItem, setNewItem] = useState({ property_id: '', item_name: '', condition: 'good', notes: '', last_checked: new Date().toISOString().split('T')[0] })
  const [addingItem, setAddingItem] = useState(false)

  useEffect(() => {
    async function load() {
      const [propRes, tenRes, invRes] = await Promise.all([
        supabase.from('properties').select('*').order('name'),
        supabase.from('tenants').select('*').order('full_name'),
        supabase.from('inventory_items').select('*').order('item_name'),
      ])
      setProperties(propRes.data ?? [])
      setTenants(tenRes.data ?? [])
      setInventory(invRes.data ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const filteredTenants = showInactive ? tenants : tenants.filter(t => t.is_active)

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddingItem(true)
    const { data } = await supabase.from('inventory_items').insert({
      ...newItem, last_checked: newItem.last_checked || null,
    }).select().single()
    if (data) {
      setInventory(prev => [...prev, data as InventoryItem])
      setNewItem({ property_id: '', item_name: '', condition: 'good', notes: '', last_checked: new Date().toISOString().split('T')[0] })
      setShowAddItem(false)
    }
    setAddingItem(false)
  }

  const now = new Date()

  if (loading) return <div className="page-container page-loader"><div className="spinner" /></div>

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">👥 Tenants &amp; Inventory</h1>
        <p className="page-subtitle">Manage tenant information, leases, and property inventory</p>
      </div>

      <div className="section-header-row">
        <h2 className="section-heading mb-0">🏠 Active Tenants</h2>
        <label className="d-flex items-center gap-8 text-13 text-muted cursor-pointer">
          <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)} aria-label="Show inactive tenants" />
          Show inactive tenants
        </label>
      </div>

      <div className="glass-card overflow-hidden mb-36">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tenant</th><th>Property</th><th>Lease Period</th>
              <th>Monthly Rent</th><th>Security Deposit</th><th>Suggested Renewal</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredTenants.map(tenant => {
              const prop = properties.find(p => p.id === tenant.property_id)
              const leaseEnd = new Date(tenant.lease_end)
              const daysLeft = Math.ceil((leaseEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
              const suggested = suggestNewRent(tenant.monthly_rent)
              return (
                <tr key={tenant.id}>
                  <td>
                    <div className="font-semibold">{tenant.full_name}</div>
                    {tenant.phone && <div className="text-sm text-muted mt-2">{tenant.phone}</div>}
                  </td>
                  <td className="text-muted">{prop?.name ?? '—'}</td>
                  <td>
                    <div className="text-13">
                      {new Date(tenant.lease_start).toLocaleDateString('en-IN')} → {new Date(tenant.lease_end).toLocaleDateString('en-IN')}
                    </div>
                    {tenant.is_active && daysLeft <= 60 && daysLeft >= 0 && (
                      <div className={`text-xs font-semibold mt-2 ${daysLeft <= 30 ? 'text-rose' : 'text-amber'}`}>
                        {daysLeft}d remaining
                      </div>
                    )}
                  </td>
                  <td className="font-semibold">{formatINR(tenant.monthly_rent)}</td>
                  <td>{formatINR(tenant.security_deposit)}</td>
                  <td>
                    <div className="text-cyan text-13 font-semibold">{formatINR(suggested)}</div>
                    <div className="text-xs text-muted">+7% renewal</div>
                  </td>
                  <td>
                    <span className={`badge ${tenant.is_active ? 'badge-green' : 'badge-gray'}`}>
                      {tenant.is_active ? '● Active' : '○ Inactive'}
                    </span>
                  </td>
                </tr>
              )
            })}
            {filteredTenants.length === 0 && (
              <tr><td colSpan={7} className="text-center text-muted p-40">No tenants found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="section-header-row">
        <h2 className="section-heading mb-0">📦 Inventory</h2>
        <button className="btn-secondary btn-sm-text" onClick={() => setShowAddItem(!showAddItem)}>
          {showAddItem ? '✕ Cancel' : '+ Add Item'}
        </button>
      </div>

      {showAddItem && (
        <div className="glass-card p-24 mb-20 inv-add-card">
          <form onSubmit={handleAddItem}>
            <div className="grid-4 mb-16">
              <div>
                <label className="form-label" htmlFor="inv-property">Property</label>
                <select id="inv-property" className="form-input" value={newItem.property_id}
                  onChange={e => setNewItem(f => ({ ...f, property_id: e.target.value }))}
                  required title="Select property" aria-label="Select property">
                  <option value="">Select…</option>
                  {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label" htmlFor="inv-name">Item Name</label>
                <input id="inv-name" type="text" className="form-input" placeholder="e.g. AC Unit"
                  value={newItem.item_name} onChange={e => setNewItem(f => ({ ...f, item_name: e.target.value }))}
                  required title="Item name" />
              </div>
              <div>
                <label className="form-label" htmlFor="inv-condition">Condition</label>
                <select id="inv-condition" className="form-input" value={newItem.condition}
                  onChange={e => setNewItem(f => ({ ...f, condition: e.target.value }))}
                  title="Select condition" aria-label="Select condition">
                  <option value="good">✅ Good</option>
                  <option value="fair">⚠️ Fair</option>
                  <option value="damaged">🔴 Damaged</option>
                  <option value="missing">❌ Missing</option>
                </select>
              </div>
              <div>
                <label className="form-label" htmlFor="inv-checked">Last Checked</label>
                <input id="inv-checked" type="date" className="form-input" value={newItem.last_checked}
                  onChange={e => setNewItem(f => ({ ...f, last_checked: e.target.value }))}
                  title="Last checked date" />
              </div>
              <div className="col-span-full">
                <label className="form-label" htmlFor="inv-notes">Notes</label>
                <input id="inv-notes" type="text" className="form-input" placeholder="Optional notes…"
                  value={newItem.notes} onChange={e => setNewItem(f => ({ ...f, notes: e.target.value }))}
                  title="Notes" />
              </div>
            </div>
            <button type="submit" className="btn-primary" disabled={addingItem}>
              {addingItem ? 'Saving…' : '💾 Add Item'}
            </button>
          </form>
        </div>
      )}

      {properties.map(prop => {
        const items = inventory.filter(i => i.property_id === prop.id)
        if (items.length === 0) return null
        return (
          <div key={prop.id} className="glass-card overflow-hidden mb-20">
            <div className="inv-section-head">🏘️ {prop.name}</div>
            <table className="data-table">
              <thead>
                <tr><th>Item</th><th>Condition</th><th>Last Checked</th><th>Notes</th></tr>
              </thead>
              <tbody>
                {items.map(item => {
                  const cond = CONDITION_CONFIG[item.condition] ?? CONDITION_CONFIG.fair
                  return (
                    <tr key={item.id}>
                      <td className="font-medium">{item.item_name}</td>
                      <td><span className={`badge ${cond.class}`}>{cond.icon} {cond.label}</span></td>
                      <td className="text-muted text-13">{item.last_checked ? new Date(item.last_checked).toLocaleDateString('en-IN') : '—'}</td>
                      <td className="text-muted text-13">{item.notes ?? '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      })}

      {inventory.length === 0 && !showAddItem && (
        <div className="glass-card p-60 text-center text-muted">
          <div className="text-5xl mb-12">📦</div>
          No inventory items yet. Click &quot;Add Item&quot; to get started.
        </div>
      )}
    </div>
  )
}
