'use client'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { useRealtimeMaintenance } from '@/hooks/useRealtimeMaintenance'
import { formatINR } from '@/lib/calculations'
import type { Property, Tenant } from '@/types/database'

export default function MaintenancePage() {
  const { maintenanceLogs, loading: logsLoading, refresh } = useRealtimeMaintenance()
  const [properties, setProperties] = useState<Property[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState({
    property_id: '',
    tenant_id: '',
    performed_by: 'owner' as 'owner' | 'tenant',
    description: '',
    cost: '',
    log_date: new Date().toISOString().split('T')[0],
    receipt_file: null as File | null,
  })

  const filteredTenants = tenants.filter(t => !form.property_id || t.property_id === form.property_id)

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

  const set = (key: string, value: string | File | null) => setForm(f => ({ ...f, [key]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.property_id || !form.description) {
      setError('Property and description are required.')
      return
    }
    setSubmitting(true)
    setError('')

    let receipt_url: string | null = null
    if (form.receipt_file) {
      const ext = form.receipt_file.name.split('.').pop()
      const filename = `receipt-${Date.now()}.${ext}`
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('receipts').upload(filename, form.receipt_file)
      if (!uploadError && uploadData) {
        const { data: urlData } = supabase.storage.from('receipts').getPublicUrl(uploadData.path)
        receipt_url = urlData.publicUrl
      }
    }

    const { error: insertError } = await supabase.from('maintenance_logs').insert({
      property_id: form.property_id,
      tenant_id: form.tenant_id || null,
      performed_by: form.performed_by,
      description: form.description,
      cost: parseFloat(form.cost || '0'),
      log_date: form.log_date,
      receipt_url,
    })

    if (insertError) {
      setError(insertError.message)
    } else {
      setSuccess(true)
      setForm({ property_id: '', tenant_id: '', performed_by: 'owner', description: '', cost: '', log_date: new Date().toISOString().split('T')[0], receipt_file: null })
      if (fileInputRef.current) fileInputRef.current.value = ''
      refresh()
      setTimeout(() => setSuccess(false), 4000)
    }
    setSubmitting(false)
  }

  if (loading || logsLoading) return <div className="page-container page-loader"><div className="spinner" /></div>

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">🔧 Maintenance Log</h1>
        <p className="page-subtitle">Record repairs, bills, and upkeep for your properties</p>
      </div>

      {success && <div className="alert-success mb-24">✅ Maintenance entry logged successfully!</div>}
      {error && <div className="alert-danger mb-24">⚠️ {error}</div>}

      <div className="maintenance-layout">
        <div className="glass-card p-24 d-flex flex-col gap-16">
          <h2 className="section-heading">📝 New Entry</h2>
          <form onSubmit={handleSubmit} className="d-flex flex-col gap-16">
            <div>
              <label className="form-label" htmlFor="maint-property">Property *</label>
              <select id="maint-property" className="form-input" value={form.property_id}
                onChange={e => set('property_id', e.target.value)} required
                title="Select property" aria-label="Select property">
                <option value="">Select property…</option>
                {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>

            <div>
              <label className="form-label" htmlFor="maint-tenant">Related Tenant (optional)</label>
              <select id="maint-tenant" className="form-input" value={form.tenant_id}
                onChange={e => set('tenant_id', e.target.value)}
                title="Select tenant" aria-label="Select related tenant">
                <option value="">None / General</option>
                {filteredTenants.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
              </select>
            </div>

            <div>
              <label className="form-label">Performed By</label>
              <div className="d-flex gap-8">
                {(['owner', 'tenant'] as const).map(opt => (
                  <button key={opt} type="button" onClick={() => set('performed_by', opt)}
                    className={`${opt === form.performed_by ? 'btn-primary' : 'btn-secondary'} btn-sm-text flex-1 justify-center`}>
                    {opt === 'owner' ? '🏠 Owner' : '👤 Tenant'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="form-label" htmlFor="maint-desc">Description *</label>
              <textarea id="maint-desc" className="form-input resize-vertical" rows={3}
                placeholder="e.g. Replaced kitchen tap, fixed leaky pipe…"
                value={form.description} onChange={e => set('description', e.target.value)}
                required title="Description" />
            </div>

            <div>
              <label className="form-label" htmlFor="maint-cost">Cost (₹)</label>
              <input id="maint-cost" type="number" className="form-input" placeholder="0"
                min="0" step="0.01" value={form.cost} onChange={e => set('cost', e.target.value)}
                title="Cost in rupees" />
            </div>

            <div>
              <label className="form-label" htmlFor="maint-date">Date</label>
              <input id="maint-date" type="date" className="form-input" value={form.log_date}
                onChange={e => set('log_date', e.target.value)} title="Log date" />
            </div>

            <div>
              <label className="form-label" htmlFor="maint-receipt">Receipt / Photo (optional)</label>
              <input ref={fileInputRef} id="maint-receipt" type="file"
                accept="image/*,application/pdf" className="form-input pt-8"
                onChange={e => set('receipt_file', e.target.files?.[0] ?? null)}
                title="Upload receipt or photo" aria-label="Upload receipt or photo" />
              <div className="text-xs text-muted mt-4">Requires &quot;receipts&quot; storage bucket in Supabase</div>
            </div>

            <button type="submit" className="btn-primary btn-submit-md" disabled={submitting}>
              {submitting ? 'Saving…' : '💾 Log Entry'}
            </button>
          </form>
        </div>

        <div>
          <h2 className="section-heading">🕒 Recent Entries</h2>
          <div className="d-flex flex-col gap-12">
            {maintenanceLogs.map(log => {
              const prop = properties.find(p => p.id === log.property_id)
              const tenant = tenants.find(t => t.id === log.tenant_id)
              return (
                <div key={log.id} className="glass-card p-20">
                  <div className="maint-entry-row">
                    <div className="maint-entry-body">
                      <div className="font-semibold mb-4">{log.description}</div>
                      <div className="maint-entry-meta">
                        <span>🏘️ {prop?.name ?? 'Unknown'}</span>
                        {tenant && <span>👤 {tenant.full_name}</span>}
                        <span>📅 {new Date(log.log_date).toLocaleDateString('en-IN')}</span>
                      </div>
                    </div>
                    <div className="maint-entry-right">
                      <div className={`font-bold text-lg ${log.performed_by === 'owner' ? 'text-rose' : 'text-amber'}`}>
                        {log.cost > 0 ? formatINR(log.cost) : '—'}
                      </div>
                      <span className={`badge mt-4 ${log.performed_by === 'owner' ? 'badge-red' : 'badge-amber'}`}>
                        {log.performed_by === 'owner' ? '🏠 Owner' : '👤 Tenant'}
                      </span>
                    </div>
                  </div>
                  {log.receipt_url && (
                    <div className="mt-10">
                      <a href={log.receipt_url} target="_blank" rel="noreferrer" className="text-13 text-cyan link-plain">
                        📎 View Receipt
                      </a>
                    </div>
                  )}
                </div>
              )
            })}
            {maintenanceLogs.length === 0 && (
              <div className="glass-card p-60 text-center text-muted">
                <div className="text-5xl mb-12">🔧</div>
                No maintenance entries yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
