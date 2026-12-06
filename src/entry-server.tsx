import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { App } from './App';
import { HeadContext, type HeadData } from './utils/seo';

export { routes } from './routes';

export function render(url: string): { html: string; head?: HeadData } {
  const ctx: { head?: HeadData } = {};
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
  const html = renderToString(
    <StrictMode>
      <HeadContext.Provider value={ctx}>
        <StaticRouter location={basename + url} basename={basename}>
          <App />
        </StaticRouter>
      </HeadContext.Provider>
    </StrictMode>,
  );
  return { html, head: ctx.head };
}
