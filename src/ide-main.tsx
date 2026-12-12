import './vitals'
import { loader } from '@monaco-editor/react'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { Workbench } from './ide/Workbench'
import { AuthGate } from './ide/auth'
import './ide/workbench.css'

loader.config({ paths: { vs: import.meta.env.MONACO_VS_PATH } })

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><AuthGate><Workbench /></AuthGate></React.StrictMode>)
