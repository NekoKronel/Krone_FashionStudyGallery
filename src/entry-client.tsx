import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import './styles/global.css';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
const el = document.getElementById('root')!;
const app = (
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>
);
// 事前レンダリング済みHTMLが「このURL用」なら hydrate、そうでなければ（開発時・別URLのHTMLが返された場合）描画し直す
const norm = (p: string) => p.replace(/\/+$/, '') || '/';
const rendered = el.getAttribute('data-route');
const current = norm(decodeURI(window.location.pathname).slice(basename.length) || '/');
if (el.hasChildNodes() && rendered !== null && norm(rendered) === current) {
  hydrateRoot(el, app);
} else {
  el.innerHTML = '';
  createRoot(el).render(app);
}
