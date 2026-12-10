import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { duration, ease, fadeUp } from '../../utils/motion'
import { cx } from '../../utils'

/** Page entrance: fade in + rise 8px. */
export function PageTransition({ children, className }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: ease.out }}>
      {children}
    </motion.div>
  )
}

/** Reveal once when scrolled into view. `as` picks the element (section by default). */
export function Reveal({ children, className, delay = 0, as = 'section', y = 20, ...rest }) {
  const M = motion[as] || motion.section
  return (
    <M className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.6, ease: ease.out, delay }} {...rest}>
      {children}
    </M>
  )
}

/** Scroll-triggered staggered group: wrap children in <RevealGroup> and each item in <RevealItem>. */
const groupVariants = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } }
const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: ease.out } },
}
export function RevealGroup({ children, className, as = 'div', ...rest }) {
  const M = motion[as] || motion.div
  return (
    <M className={className} variants={groupVariants} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-40px' }} {...rest}>
      {children}
    </M>
  )
}
export function RevealItem({ children, className, as = 'div', ...rest }) {
  const M = motion[as] || motion.div
  return <M className={className} variants={itemVariants} {...rest}>{children}</M>
}

/**
 * Magnetic hover: the child drifts a few pixels toward the pointer and springs back.
 * Pointer-only (no effect on touch) and switched off for prefers-reduced-motion.
 */
export function Magnetic({ children, strength = 0.25, className }) {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 })
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 })
  if (reduce) return <span className={cx('inline-flex', className)}>{children}</span>
  return (
    <motion.span className={cx('inline-flex', className)} style={{ x: sx, y: sy }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return
        const r = e.currentTarget.getBoundingClientRect()
        x.set((e.clientX - (r.left + r.width / 2)) * strength)
        y.set((e.clientY - (r.top + r.height / 2)) * strength)
      }}
      onPointerLeave={() => { x.set(0); y.set(0) }}>
      {children}
    </motion.span>
  )
}

/** Subtle 3D tilt toward the pointer (book covers). Mouse-only, off for reduced motion. */
export function Tilt({ children, className, max = 6 }) {
  const reduce = useReducedMotion()
  const rx = useSpring(0, { stiffness: 160, damping: 18 })
  const ry = useSpring(0, { stiffness: 160, damping: 18 })
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div className={className} style={{ rotateX: rx, rotateY: ry, transformPerspective: 1000 }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return
        const r = e.currentTarget.getBoundingClientRect()
        ry.set(((e.clientX - r.left) / r.width - 0.5) * max * 2)
        rx.set(-((e.clientY - r.top) / r.height - 0.5) * max * 2)
      }}
      onPointerLeave={() => { rx.set(0); ry.set(0) }}>
      {children}
    </motion.div>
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
