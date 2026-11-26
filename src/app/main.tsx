import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import '@/i18n'
import '@/index.css'

import { PlaceholderPage } from './placeholder-page'

const root = document.getElementById('root')
if (!root) throw new Error('Root element #root not found')

createRoot(root).render(
  <StrictMode>
    <PlaceholderPage />
  </StrictMode>,
)
