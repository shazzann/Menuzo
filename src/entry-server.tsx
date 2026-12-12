import { StrictMode, type ReactNode } from 'react';
import { prerender } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import App from './App';

/**
 * Renders a page to HTML at build time (see scripts/prerender.mjs). Only the landing
 * page is prerendered: visitors see its text as soon as the HTML arrives, and the
 * browser bundle then hydrates it instead of building the page from scratch.
 * LandingPage leaves the sections below the hero out of this pass (see isPrerenderPass).
 */
export async function render(url: string): Promise<string> {
  const Router = ({ children }: { children: ReactNode }) => <StaticRouter location={url}>{children}</StaticRouter>;
  const { prelude } = await prerender(
    <StrictMode>
      <App Router={Router} />
    </StrictMode>,
  );
  return new Response(prelude).text();
}
