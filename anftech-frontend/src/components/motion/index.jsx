import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useReducedMotion } from 'motion/react'
import { duration, ease, fadeUp } from '../../utils/motion'

/** Page entrance: fade in + rise 8px. */
export function PageTransition({ children, className }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration.slow, ease: ease.out }}>
      {children}
    </motion.div>
  )
}

/** Reveal once when scrolled into view. */
export function Reveal({ children, className, delay = 0 }) {
  return (
    <motion.section className={className} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }} transition={{ duration: duration.reveal, ease: ease.out, delay }}>
      {children}
    </motion.section>
  )
}

/** Staggered grid item (max 8 animated, see motion tokens). */
export function StaggerItem({ index = 0, children, className, ...rest }) {
  return (
    <motion.div className={className} variants={fadeUp} initial="hidden" animate="show" custom={index} {...rest}>
      {children}
    </motion.div>
  )
}

export function AnimatedNumber({ value, format = (n) => Math.round(n).toLocaleString('en-LK') }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(reduce ? value : 0)
  useEffect(() => {
    if (!inView) return
    if (reduce) { setDisplay(value); return }
    const c = animate(0, value, { duration: 0.6, ease: ease.out, onUpdate: setDisplay })
    return () => c.stop()
  }, [inView, value, reduce])
  return <span ref={ref} className="tabular">{format(display)}</span>
}

export function CheckmarkDraw({ className = 'size-20' }) {
  return (
    <svg viewBox="0 0 52 52" className={className} aria-hidden>
      <defs>
        <linearGradient id="ckg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#15803D" /><stop offset="1" stopColor="#1749E8" /></linearGradient>
      </defs>
      <motion.circle cx="26" cy="26" r="24" fill="none" stroke="url(#ckg)" strokeWidth="3"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, ease: ease.out }} />
      <motion.path d="M15 27 l7 7 l15 -16" fill="none" stroke="url(#ckg)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 0.35, ease: ease.out }} />
    </svg>
  )
}
