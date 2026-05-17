'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { MaintenanceLog } from '@/types/database'

export function useRealtimeMaintenance() {
  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([])
  const [loading, setLoading] = useState(true)

  const fetchAll = async () => {
    const { data } = await supabase
      .from('maintenance_logs')
      .select('*')
      .order('log_date', { ascending: false })
    setMaintenanceLogs(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    fetchAll()

    const channel = supabase
      .channel('realtime-maintenance')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'maintenance_logs' },
        () => fetchAll()
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  return { maintenanceLogs, loading, refresh: fetchAll }
}
