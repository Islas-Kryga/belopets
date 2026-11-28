'use client'

import { useEffect, useState } from 'react'

/** Current time, refreshed every second (drives the 30s "Deshacer" countdown). */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
