import React from 'react'
import ReactDOM from 'react-dom/client'
import { Workbench } from './ide/Workbench'
import { AuthGate } from './ide/auth'
import './ide/workbench.css'

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><AuthGate><Workbench /></AuthGate></React.StrictMode>)
