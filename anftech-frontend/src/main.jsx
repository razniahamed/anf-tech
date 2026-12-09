import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import AppProviders from './context/AppProviders'
import AppRouter from './routes/AppRouter'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <AppProviders>
        <AppRouter />
      </AppProviders>
    </MotionConfig>
  </StrictMode>,
)
