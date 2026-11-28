'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { CirclePause, Play } from 'lucide-react'
import { useResume } from '@/core/layout/pause-all-button'
import { Button } from '@/components/ui/button'
import { useStatus } from '@/core/hooks/use-belopets'

export function PauseBanner() {
  const { data: status } = useStatus()
  const resume = useResume()

  return (
    <AnimatePresence initial={false}>
      {status?.paused ? (
        <motion.div
          key="paused"
          role="status"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="sticky top-0 z-30 overflow-hidden bg-danger text-white"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 md:px-8">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <CirclePause className="size-4" aria-hidden />
              Pets en pausa · Nada se moverá
            </p>
            <Button
              size="sm"
              onClick={resume}
              className="bg-white text-black hover:bg-white/90 focus-visible:ring-white/60"
            >
              <Play aria-hidden />
              Reactivar
            </Button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
