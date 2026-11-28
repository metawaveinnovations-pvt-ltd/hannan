import { useEffect } from 'react';

const PRODUCTION_SITE_URL = 'https://idh.metawaveinnovations.com';

interface PageMetaOptions {
  title: string;
  description: string;
}

function setMetaContent(selector: string, content: string) {
  const element = document.querySelector(selector);
  if (element) {
    element.setAttribute('content', content);
  }
}

export function usePageMeta({ title, description }: PageMetaOptions) {
  useEffect(() => {
    document.title = title;
    setMetaContent('meta[name="description"]', description);
    setMetaContent('meta[property="og:title"]', title);
    setMetaContent('meta[property="og:description"]', description);
    setMetaContent('meta[name="twitter:title"]', title);
    setMetaContent('meta[name="twitter:description"]', description);

    const isProductionDomain =
      window.location.hostname === 'idh.metawaveinnovations.com';
    const baseUrl = isProductionDomain
      ? PRODUCTION_SITE_URL
      : window.location.origin;
    const canonicalUrl = `${baseUrl}${window.location.pathname}`;

    setMetaContent('meta[property="og:url"]', canonicalUrl);
    const canonicalLink = document.querySelector('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.setAttribute('href', canonicalUrl);
    }
  }, [title, description]);
}
