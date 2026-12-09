// Motion tokens (08 §10.2). Only components/motion and a few primitives import this.
export const duration = { instant: 0.1, fast: 0.15, base: 0.22, slow: 0.32, reveal: 0.4 }
export const ease = {
  out: [0.16, 1, 0.3, 1],
  in: [0.7, 0, 0.84, 0],
  inOut: [0.65, 0, 0.35, 1],
}
export const spring = { soft: { type: 'spring', stiffness: 260, damping: 26 } }
export const STAGGER = 0.04
export const MAX_STAGGER_ITEMS = 8

export const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: duration.slow, ease: ease.out, delay: Math.min(i, MAX_STAGGER_ITEMS) * STAGGER },
  }),
}
