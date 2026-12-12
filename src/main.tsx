import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AuthService } from './services/auth.service'

// Read a Google sign-in result from the URL before the router can move away from it.
void AuthService.finishGoogleRedirect()

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// The landing page arrives as prerendered HTML (scripts/prerender.mjs): attach to it
// instead of rebuilding it. Every other address starts from an empty root.
if (root.hasAttribute('data-prerendered') && window.location.pathname === '/') {
  hydrateRoot(root, app)
} else {
  root.removeAttribute('data-prerendered')
  root.replaceChildren()
  createRoot(root).render(app)
}
