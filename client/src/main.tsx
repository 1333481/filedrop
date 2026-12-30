import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LinkProvider, Theme } from '@astryxdesign/core'
import { BrowserRouter, Link as RouterLink } from 'react-router'
import './index.css'
import { App } from './App.tsx'
import { themes, defaultThemeSlug } from './astryx-themes'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <LinkProvider component={RouterLink}>
        <Theme theme={themes[defaultThemeSlug]}>
          <App />
        </Theme>
      </LinkProvider>
    </BrowserRouter>
  </StrictMode>,
)
