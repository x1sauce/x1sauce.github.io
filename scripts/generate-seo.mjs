import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { portfolio } from '../data/portfolio.js';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const { metadata, profile } = portfolio;
const origin = new URL(metadata.siteUrl);
const homeUrl = origin.href;
const terminalUrl = new URL('terminal.html', origin).href;
const imageUrl = new URL(metadata.imagePath, origin).href;
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function updateTag(html, regex, content, attribute = 'content') {
  if (!regex.test(html)) throw new Error(`Missing SEO tag: ${regex}`);
  return html.replace(regex, tag => {
    const matcher = new RegExp(`${attribute}="[^"]*"`, 'i');
    const replacement = `${attribute}="${escape(content)}"`;
    return matcher.test(tag) ? tag.replace(matcher, replacement) : tag.replace(/\s*\/?>(?=$)/, ` ${replacement}>`);
  });
}

async function updatePage(file, title, description, url) {
  const path = resolve(root, file);
  let html = await readFile(path, 'utf8');
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escape(title)}</title>`);
  const tags = [
    [/\<meta\s+name="description"[^>]*>/i, description],
    [/\<meta\s+property="og:title"[^>]*>/i, title],
    [/\<meta\s+property="og:description"[^>]*>/i, description],
    [/\<meta\s+property="og:image"[^>]*>/i, imageUrl],
    [/\<meta\s+property="og:url"[^>]*>/i, url],
  ];
  for (const [regex, value] of tags) html = updateTag(html, regex, value);
  html = updateTag(html, /<link\s+rel="canonical"[^>]*>/i, url, 'href');
  if (html !== await readFile(path, 'utf8')) await writeFile(path, html);
}

await updatePage('index.html', metadata.title, metadata.description, homeUrl);
await updatePage('terminal.html', `Terminal Resume — ${profile.name}`, `Interactive resume of ${profile.name}, ${profile.title}.`, terminalUrl);
await writeFile(resolve(root, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${new URL('sitemap.xml', origin).href}\n`);
await writeFile(resolve(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${escape(homeUrl)}</loc></url>\n  <url><loc>${escape(terminalUrl)}</loc></url>\n</urlset>\n`);
console.log('Generated metadata, robots.txt, and sitemap.xml from data/portfolio.js');
