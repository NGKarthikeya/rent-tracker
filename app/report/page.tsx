'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { calculateNetProfit, percentageChange, formatINR, totalIncome } from '@/lib/calculations'
import type { Property, Transaction, MaintenanceLog } from '@/types/database'

const MONTHS = Array.from({ length: 12 }, (_, i) => {
  const d = new Date()
  d.setMonth(d.getMonth() - i)
  return {
    label: d.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
    value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`,
  }
})

const BILL_FIELDS: { key: keyof Transaction; label: string }[] = [
  { key: 'rent_amount', label: 'Rent' },
  { key: 'electricity', label: 'Electricity' },
  { key: 'water', label: 'Water' },
  { key: 'garbage', label: 'Garbage' },
  { key: 'lpg', label: 'LPG' },
  { key: 'parking_fee', label: 'Parking Fee' },
  { key: 'maintenance_fee', label: 'Maintenance Fee' },
  { key: 'late_fee', label: 'Late Fee' },
]

function PctChange({ current, previous }: { current: number; previous: number }) {
  const pct = percentageChange(current, previous)
  if (pct === 0 || previous === 0) return <span className="text-muted text-sm">—</span>
  if (pct > 0) return <span className="pct-up">▲ {pct}%</span>
  return <span className="pct-down">▼ {Math.abs(pct)}%</span>
}

export default function ReportPage() {
  const [selectedMonth, setSelectedMonth] = useState(MONTHS[0].value)
  const [properties, setProperties] = useState<Property[]>([])
  const [currentTx, setCurrentTx] = useState<Transaction[]>([])
  const [previousTx, setPreviousTx] = useState<Transaction[]>([])
  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const prevDate = new Date(selectedMonth)
      prevDate.setMonth(prevDate.getMonth() - 1)
      const previousMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-01`
      const [propRes, currRes, prevRes, maintRes] = await Promise.all([
        supabase.from('properties').select('*').order('name'),
        supabase.from('transactions').select('*').eq('month', selectedMonth),
        supabase.from('transactions').select('*').eq('month', previousMonth),
        supabase.from('maintenance_logs').select('*').gte('log_date', selectedMonth).lt('log_date', previousMonth > selectedMonth ? previousMonth : selectedMonth),
      ])
      setProperties(propRes.data ?? [])
      setCurrentTx(currRes.data ?? [])
      setPreviousTx(prevRes.data ?? [])
      setMaintenanceLogs(maintRes.data ?? [])
      setLoading(false)
    }
    load()
  }, [selectedMonth])

  const totalCurrentIncome = totalIncome(currentTx)
  const totalPreviousIncome = totalIncome(previousTx)
  const netProfit = calculateNetProfit(currentTx, maintenanceLogs)

  return (
    <div className="page-container">
      <div className="report-header">
        <div>
          <h1 className="page-title">📊 Monthly Report</h1>
          <p className="page-subtitle">Comparative analytics across all properties</p>
        </div>
        <div>
          <label className="form-label" htmlFor="month-select">Select Month</label>
          <select
            id="month-select"
            className="form-input min-w-200"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            title="Select reporting month"
            aria-label="Select reporting month"
          >
            {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </div>
      </div>

      <div className="grid-3 mb-28">
        <div className="stat-card">
          <div className="d-flex items-center gap-8">
            <div className="stat-value gradient-text">{formatINR(totalCurrentIncome)}</div>
            <PctChange current={totalCurrentIncome} previous={totalPreviousIncome} />
          </div>
          <div className="stat-label">💰 Total Revenue</div>
        </div>
        <div className="stat-card">
          <div className={`stat-value ${netProfit >= 0 ? 'text-emerald' : 'text-rose'}`}>
            {formatINR(netProfit)}
          </div>
          <div className="stat-label">📈 Net Profit</div>
        </div>
        <div className="stat-card">
          <div className="stat-value-cyan">{currentTx.length}</div>
          <div className="stat-label">🧾 Transactions</div>
        </div>
      </div>

      {loading ? (
        <div className="page-loader"><div className="spinner" /></div>
      ) : (
        <>
          {properties.map(prop => {
            const propCurr = currentTx.filter(t => t.property_id === prop.id)
            const propPrev = previousTx.filter(t => t.property_id === prop.id)
            const propIncome = totalIncome(propCurr)
            if (propCurr.length === 0 && propPrev.length === 0) return null
            return (
              <div key={prop.id} className="glass-card p-24 mb-20">
                <div className="d-flex items-center justify-between mb-20">
                  <h2 className="text-lg font-bold">{prop.name}</h2>
                  <div className="font-bold text-3xl text-emerald">{formatINR(propIncome)}</div>
                </div>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>This Month</th>
                      <th>Last Month</th>
                      <th>Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {BILL_FIELDS.map(({ key, label }) => {
                      const curr = propCurr.reduce((s, t) => s + (t[key] as number || 0), 0)
                      const prev = propPrev.reduce((s, t) => s + (t[key] as number || 0), 0)
                      if (curr === 0 && prev === 0) return null
                      return (
                        <tr key={key}>
                          <td className="text-muted">{label}</td>
                          <td className="font-semibold">{formatINR(curr)}</td>
                          <td className="text-muted">{formatINR(prev)}</td>
                          <td><PctChange current={curr} previous={prev} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )
          })}
          {currentTx.length === 0 && (
            <div className="glass-card p-60 text-center text-muted">
              <div className="text-5xl mb-12">📭</div>
              No transactions found for this month.
            </div>
          )}
        </>
      )}
    </div>
  )
}
