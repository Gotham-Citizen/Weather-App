import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/index.css'
import App from './App'

// remove the popup injected by the Immersive Translate browser extension;
// CSS alone cannot hide it when the extension sets an inline !important style
const popupSelector = 'immersive-translate-popup, #immersive-translate-popup, .immersive-translate-popup'
function removeImmersivePopup() {
  document.querySelectorAll(popupSelector).forEach((el) => el.remove())
}
new MutationObserver(removeImmersivePopup).observe(document.documentElement, {
  childList: true,
  subtree: true,
})
removeImmersivePopup()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
