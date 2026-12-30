import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/noto-sans-sc';
import '@fontsource-variable/space-grotesk';
import './styles/base.css';
import './styles/hero.css';
import './styles/overview.css';
import './styles/rhythm.css';
import './styles/people.css';
import './styles/words.css';
import './styles/moments.css';
import './styles/closing.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
