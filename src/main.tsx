import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { App } from './App'
import { PenyediaAuth } from './auth'
import './gaya.css'

// Router ini (bukan BrowserRouter) diperlukan oleh useBlocker dan ScrollRestoration.
const router = createBrowserRouter([
  {
    path: '*',
    element: (
      <PenyediaAuth>
        <App />
      </PenyediaAuth>
    ),
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
