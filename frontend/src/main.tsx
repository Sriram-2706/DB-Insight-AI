import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import './profile.css'
import './mobile-sidebar.css'

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
