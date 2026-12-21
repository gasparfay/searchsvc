import * as cheerio from 'cheerio';
import vm from 'node:vm';

export interface SnippetRequestContext {
  url: string;
  baseUrl: string;
}

export interface SnippetResponseContext {
  body: cheerio.CheerioAPI;
  html: string;
  status: number;
}

export interface NormalizedExtractedItem {
  name: string;
  url: string;
  description: string;
  content: string;
  extra?: Record<string, unknown>;
}

const DEFAULT_SNIPPET_TIMEOUT_MS = 2000;
const MAX_CONTENT_LENGTH = 20_000;

function toSafeString(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return '';
}

export function extractFallbackText(html: string): string {
  const $ = cheerio.load(html);
  $('script, style, noscript, svg, template').remove();
  return $('body').text().replace(/\s+/g, ' ').trim().slice(0, MAX_CONTENT_LENGTH);
}

export function runExtractorSnippet(
  snippet: string,
  request: SnippetRequestContext,
  response: SnippetResponseContext,
  timeoutMs = DEFAULT_SNIPPET_TIMEOUT_MS,
): NormalizedExtractedItem[] {
  const sandbox = vm.createContext({
    request,
    response,
    $: response.body,
    cheerio,
    URL,
  });

  const wrappedCode = `
    (function (request, response) {
      ${snippet}
      if (typeof extract !== 'function') {
        throw new Error('Extractor snippet must define function extract(request, response)');
      }
      return extract(request, response);
    })(request, response);
  `;

  const rawResult: unknown = vm.runInContext(wrappedCode, sandbox, {
    timeout: timeoutMs,
  });

  const items = Array.isArray(rawResult)
    ? rawResult
    : rawResult && typeof rawResult === 'object'
      ? [rawResult]
      : [];

  const fallbackText = extractFallbackText(response.html);
  const fallbackTitle = response.body('title').text().trim() || request.url;

  return items
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === 'object',
    )
    .map((item) => {
      const name =
        toSafeString(item.name) ||
        toSafeString(item.title) ||
        fallbackTitle ||
        request.url;
      const url = toSafeString(item.url) || request.url;
      const description = toSafeString(item.description);
      const content =
        typeof item.content === 'string' && item.content.trim().length > 0
          ? item.content.trim().slice(0, MAX_CONTENT_LENGTH)
          : fallbackText;

      const extraEntries = Object.entries(item).filter(
        ([key]) =>
          key !== 'name' &&
          key !== 'title' &&
          key !== 'url' &&
          key !== 'description' &&
          key !== 'content',
      );
      const extra =
        extraEntries.length > 0 ? Object.fromEntries(extraEntries) : undefined;

      return { name, url, description, content, extra };
    });
}

export function runPageResolverSnippet(
  snippet: string,
  request: SnippetRequestContext,
  response: SnippetResponseContext,
  timeoutMs = DEFAULT_SNIPPET_TIMEOUT_MS,
): string[] {
  const sandbox = vm.createContext({
    request,
    response,
    $: response.body,
    cheerio,
    URL,
  });

  const wrappedCode = `
    (function (request, response) {
      ${snippet}
      if (typeof pageResolver !== 'function') {
        throw new Error('Page resolver snippet must define function pageResolver(request, response)');
      }
      return pageResolver(request, response);
    })(request, response);
  `;

  const rawResult: unknown = vm.runInContext(wrappedCode, sandbox, {
    timeout: timeoutMs,
  });

  if (!Array.isArray(rawResult)) {
    return [];
  }

  return rawResult
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function resolveDefaultSameOriginLinks(
  $: cheerio.CheerioAPI,
  pageUrl: string,
  baseOrigin: string,
): string[] {
  const links: string[] = [];
  $('a[href]').each((_index, element) => {
    const href = $(element).attr('href')?.trim();
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
      return;
    }
    try {
      const resolved = new URL(href, pageUrl);
      if (
        (resolved.protocol === 'http:' || resolved.protocol === 'https:') &&
        resolved.origin === baseOrigin
      ) {
        resolved.hash = '';
        links.push(resolved.toString());
      }
    } catch {
      // Ignore malformed hrefs
    }
  });
  return links;
}

export function normalizeLink(rawUrl: string, pageUrl: string): string | null {
  try {
    const resolved = new URL(rawUrl, pageUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return null;
    }
    resolved.hash = '';
    return resolved.toString();
  } catch {
    return null;
  }
}

export function parseFrequencyToMs(frequency?: string): number {
  const normalized = (frequency ?? 'daily').trim().toLowerCase();

  if (normalized.includes('5 min')) return 5 * 60 * 1000;
  if (normalized.includes('1 hora') || normalized === 'hourly') return 60 * 60 * 1000;
  if (normalized.includes('6 hora')) return 6 * 60 * 60 * 1000;
  if (normalized.includes('12 hora')) return 12 * 60 * 60 * 1000;
  if (normalized.includes('48 hora')) return 48 * 60 * 60 * 1000;
  if (normalized.includes('semanal') || normalized === 'weekly') {
    return 7 * 24 * 60 * 60 * 1000;
  }

  // Default: daily / Cada 24 horas
  return 24 * 60 * 60 * 1000;
}
