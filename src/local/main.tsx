import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/i18n'
import '@/fonts/alibaba-puhuiti.css'
import '@/index.css'
import LocalWorkbench from './LocalWorkbench'

const container = document.getElementById('root')
if (!container) throw new Error('Local workbench root element #root was not found')

createRoot(container).render(
  <StrictMode>
    <LocalWorkbench />
  </StrictMode>,
)
