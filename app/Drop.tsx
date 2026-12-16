'use client'

import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'

type Panel = {
  children: ReactNode
  menu?: boolean
  drawer?: () => void
}

// The closing subtree stays painted but immediately leaves keyboard navigation.
function Body({ children, menu, drawer }: Panel) {
  const present = useIsPresent()
  const reduced = useReducedMotion()
  const transition = {
    duration: reduced ? 0 : present ? 0.34 : 0.24,
    ease: [0.22, 0.75, 0.24, 1] as const,
  }
  if (drawer) {
    const folded = { opacity: 0, y: -22 }
    return (
      <motion.div className="live-drawer-backdrop" inert={!present}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={transition} style={{ animation: 'none' }}
        onClick={e => { if (e.target === e.currentTarget) drawer() }}>
        <motion.div className="live-drawer" style={{ animation: 'none' }}
          initial={folded} animate={{ opacity: 1, y: 0 }} exit={folded}
          transition={transition}>
          {children}
        </motion.div>
      </motion.div>
    )
  }
  if (menu) {
    const folded = { opacity: 0, y: -8, scaleY: 0.94 }
    return (
      <motion.div className="cs-menu" inert={!present}
        initial={folded} animate={{ opacity: 1, y: 0, scaleY: 1 }} exit={folded}
        style={{ animation: 'none', transformOrigin: 'top' }} transition={transition}>
        {children}
      </motion.div>
    )
  }
  const folded = { height: 0, opacity: 0 }
  return (
    <motion.div className="rc-disclosure" inert={!present}
      initial={folded} animate={{ height: 'auto', opacity: 1 }} exit={folded}
      transition={transition} style={{ overflow: 'clip', display: 'flow-root', minWidth: 0 }}>
      {children}
    </motion.div>
  )
}

export default function Drop({ children, ...props }: Panel) {
  return (
    <AnimatePresence initial={false}>
      {children != null && typeof children !== 'boolean' && (
        <Body key="panel" {...props}>{children}</Body>
      )}
    </AnimatePresence>
  )
}
