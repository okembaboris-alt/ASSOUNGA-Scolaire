import { useEffect, useState, useCallback } from 'react'

type OnlineState = {
  isOnline: boolean
  wasOffline: boolean
}

export function useOnlineStatus(): OnlineState {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [wasOffline, setWasOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const goOnline = () => { setIsOnline(true); setWasOffline(false) }
    const goOffline = () => { setIsOnline(false); setWasOffline(true) }
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  return { isOnline, wasOffline }
}

type PendingMutation = {
  id: string
  table: string
  operation: 'insert' | 'update' | 'delete'
  payload: Record<string, unknown>
  matchKey?: string
  matchValue?: string
  createdAt: number
}

const QUEUE_KEY = 'assounga-mutation-queue'

export function useOfflineMutations() {
  const [queue, setQueue] = useState<PendingMutation[]>([])

  useEffect(() => {
    try {
      const stored = localStorage.getItem(QUEUE_KEY)
      if (stored) setQueue(JSON.parse(stored))
    } catch {}
  }, [])

  const enqueue = useCallback((mutation: Omit<PendingMutation, 'id' | 'createdAt'>) => {
    const item: PendingMutation = { ...mutation, id: crypto.randomUUID(), createdAt: Date.now() }
    setQueue(prev => {
      const next = [...prev, item]
      localStorage.setItem(QUEUE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const dequeue = useCallback((id: string) => {
    setQueue(prev => {
      const next = prev.filter(m => m.id !== id)
      localStorage.setItem(QUEUE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const flush = useCallback(async (execute: (m: PendingMutation) => Promise<boolean>) => {
    for (const item of queue) {
      const ok = await execute(item)
      if (ok) dequeue(item.id)
    }
  }, [queue, dequeue])

  return { queue, enqueue, dequeue, flush }
}

export { type PendingMutation }
