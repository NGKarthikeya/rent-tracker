'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Property, Tenant } from '@/types/database'
import { formatINR } from '@/lib/calculations'

const MONTHS = Array.from({ length: 12 }, (_, i) => {
  const d = new Date()
  d.setMonth(d.getMonth() - i)
  return {
    label: d.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
    value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`,
  }
})

const PAYMENT_MODES = ['cash', 'upi', 'bank_transfer'] as const

export default function LogPaymentPage() {
  const [properties, setProperties] = useState<Property[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [filteredTenants, setFilteredTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    property_id: '',
    tenant_id: '',
    month: MONTHS[0].value,
    rent_amount: '',
    electricity: '',
    water: '',
    garbage: '',
    lpg: '',
    parking_fee: '',
    maintenance_fee: '',
    late_fee: '',
    payment_mode: 'cash' as typeof PAYMENT_MODES[number],
    payment_date: new Date().toISOString().split('T')[0],
    notes: '',
  })

  useEffect(() => {
    async function load() {
      const [propRes, tenRes] = await Promise.all([
        supabase.from('properties').select('*').order('name'),
        supabase.from('tenants').select('*').eq('is_active', true).order('full_name'),
      ])
      setProperties(propRes.data ?? [])
      setTenants(tenRes.data ?? [])
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    if (form.property_id) {
      setFilteredTenants(tenants.filter(t => t.property_id === form.property_id))
      setForm(f => ({ ...f, tenant_id: '' }))
    } else {
      setFilteredTenants(tenants)
    }
  }, [form.property_id, tenants])

  const set = (key: string, value: string) => setForm(f => ({ ...f, [key]: value }))

  const totalAmount = () => {
    const fields = ['rent_amount', 'electricity', 'water', 'garbage', 'lpg', 'parking_fee', 'maintenance_fee', 'late_fee']
    return fields.reduce((sum, k) => sum + (parseFloat((form as Record<string, string>)[k] || '0') || 0), 0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.property_id || !form.tenant_id) {
      setError('Please select a property and tenant.')
      return
    }
    setSubmitting(true)
    setError('')
    const payload = {
      property_id: form.property_id,
      tenant_id: form.tenant_id,
      month: form.month,
      rent_amount: parseFloat(form.rent_amount || '0'),
      electricity: parseFloat(form.electricity || '0'),
      water: parseFloat(form.water || '0'),
      garbage: parseFloat(form.garbage || '0'),
      lpg: parseFloat(form.lpg || '0'),
      parking_fee: parseFloat(form.parking_fee || '0'),
      maintenance_fee: parseFloat(form.maintenance_fee || '0'),
      late_fee: parseFloat(form.late_fee || '0'),
      payment_mode: form.payment_mode,
      payment_date: form.payment_date || null,
      notes: form.notes || null,
    }
    const { error: insertError } = await supabase.from('transactions').insert(payload)
    if (insertError) {
      setError(insertError.message)
    } else {
      setSuccess(true)
      setForm(f => ({ ...f, tenant_id: '', rent_amount: '', electricity: '', water: '', garbage: '', lpg: '', parking_fee: '', maintenance_fee: '', late_fee: '', notes: '' }))
      setTimeout(() => setSuccess(false), 4000)
    }
    setSubmitting(false)
  }

  const numField = (key: string, label: string, placeholder = '0') => {
    const inputId = `field-${key}`
    return (
      <div>
        <label className="form-label" htmlFor={inputId}>{label}</label>
        <input
          id={inputId}
          type="number"
          className="form-input"
          placeholder={placeholder}
          min="0"
          step="0.01"
          value={(form as Record<string, string>)[key]}
          onChange={e => set(key, e.target.value)}
          title={label}
        />
      </div>
    )
  }

  if (loading) return <div className="page-container page-loader"><div className="spinner" /></div>

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">💳 Log Payment</h1>
        <p className="page-subtitle">Record a rent &amp; utility payment for a tenant</p>
      </div>

      {success && <div className="alert-success mb-24">✅ Payment logged successfully! The dashboard will update in real-time.</div>}
      {error && <div className="alert-danger mb-24">⚠️ {error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="two-col-form">
          <div className="glass-card p-24 d-flex flex-col gap-16">
            <h2 className="section-heading">🏠 Property &amp; Tenant</h2>

            <div>
              <label className="form-label" htmlFor="prop-select">Property</label>
              <select id="prop-select" className="form-input" value={form.property_id} onChange={e => set('property_id', e.target.value)} required title="Select property" aria-label="Select property">
                <option value="">Select property…</option>
                {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>

            <div>
              <label className="form-label" htmlFor="tenant-select">Tenant</label>
              <select id="tenant-select" className="form-input" value={form.tenant_id} onChange={e => set('tenant_id', e.target.value)} required disabled={!form.property_id} title="Select tenant" aria-label="Select tenant">
                <option value="">Select tenant…</option>
                {filteredTenants.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
              </select>
            </div>

            <div>
              <label className="form-label" htmlFor="month-select">Month</label>
              <select id="month-select" className="form-input" value={form.month} onChange={e => set('month', e.target.value)} title="Select month" aria-label="Select month">
                {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>

            <div>
              <label className="form-label" htmlFor="payment-mode">Payment Mode</label>
              <select id="payment-mode" className="form-input" value={form.payment_mode} onChange={e => set('payment_mode', e.target.value)} title="Select payment mode" aria-label="Select payment mode">
                <option value="cash">💵 Cash</option>
                <option value="upi">📱 UPI</option>
                <option value="bank_transfer">🏦 Bank Transfer</option>
              </select>
            </div>

            <div>
              <label className="form-label" htmlFor="payment-date">Payment Date</label>
              <input id="payment-date" type="date" className="form-input" value={form.payment_date} onChange={e => set('payment_date', e.target.value)} title="Payment date" />
            </div>

            <div>
              <label className="form-label" htmlFor="notes">Notes (optional)</label>
              <textarea
                id="notes"
                className="form-input resize-vertical"
                rows={3}
                placeholder="Any remarks…"
                value={form.notes}
                onChange={e => set('notes', e.target.value)}
                title="Notes"
              />
            </div>
          </div>

          <div className="d-flex flex-col gap-24">
            <div className="glass-card p-24 d-flex flex-col gap-16">
              <h2 className="section-heading">💰 Payment Breakdown</h2>
              {numField('rent_amount', 'Rent (₹)', 'Monthly rent')}
              {numField('electricity', 'Electricity (₹)')}
              {numField('water', 'Water (₹)')}
              {numField('garbage', 'Garbage (₹)')}
              {numField('lpg', 'LPG (₹)')}
              {numField('parking_fee', 'Parking Fee (₹)')}
              {numField('maintenance_fee', 'Maintenance Fee (₹)')}
              {numField('late_fee', 'Late Fee (₹)')}
            </div>

            <div className="glass-card total-card">
              <div className="total-label">Total Collection</div>
              <div className="stat-value gradient-text text-6xl font-extrabold">
                {formatINR(totalAmount())}
              </div>
            </div>

            <button type="submit" className="btn-primary btn-submit-lg" disabled={submitting}>
              {submitting ? '⏳ Saving…' : '💾 Save Payment'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
