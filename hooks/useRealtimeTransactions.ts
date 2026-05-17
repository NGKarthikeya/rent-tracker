'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Transaction } from '@/types/database'

export function useRealtimeTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  const fetchAll = async () => {
    const { data } = await supabase
      .from('transactions')
      .select('*')
      .order('month', { ascending: false })
    setTransactions(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    fetchAll()

    const channel = supabase
      .channel('realtime-transactions')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'transactions' },
        () => fetchAll()
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  return { transactions, loading, refresh: fetchAll }
}
