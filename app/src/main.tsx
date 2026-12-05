import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { loadEditorial } from './editorial'
import { loadCollections } from './cms'

void loadEditorial().then(loadCollections).finally(() => createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
))
