import { motion } from 'motion/react'
import { StatusBadge } from '../ui'
import { formatDateTime } from '../../utils'

/** Vertical status history (newest last). */
export function OrderTimeline({ history }) {
  return (
    <ol className="relative space-y-5 border-l-2 border-line pl-5">
      {history.map((h, i) => (
        <motion.li key={`${h.toStatus}-${h.changedAt}`} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
          transition={{ delay: Math.min(i, 8) * 0.04 }} className="relative">
          <span className="absolute -left-[27px] top-1 size-3 rounded-full bg-brand ring-4 ring-white" />
          <StatusBadge status={h.toStatus} />
          <p className="mt-1 text-xs text-muted">{formatDateTime(h.changedAt)}{h.changedBy ? ` · ${h.changedBy}` : ''}</p>
          {h.note && <p className="mt-1 text-sm text-body">{h.note}</p>}
        </motion.li>
      ))}
    </ol>
  )
}
