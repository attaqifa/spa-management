import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { App } from './App'
import { PenyediaAuth } from './auth'
import { JamKosong } from './JamKosong'
import { Rusak } from './Rusak'
import './gaya.css'

// Router ini (bukan BrowserRouter) diperlukan oleh useBlocker dan ScrollRestoration.
const router = createBrowserRouter([
  // Untuk pelanggan, tanpa login.
  { path: '/jam-kosong', errorElement: <Rusak />, element: <JamKosong /> },
  {
    path: '*',
    errorElement: <Rusak />,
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
