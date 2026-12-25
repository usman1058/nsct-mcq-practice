const fs = require('node:fs');
const path = require('node:path');

const site = new URL(process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL
  : 'http://localhost:8765')).origin;
const publishedRoutes = [];
const escapeHtml = value => value.replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
})[char]);
const htmlText = value => value.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, (entity, name) => {
  if (name[0] === '#') {
    const code = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return String.fromCodePoint(code);
  }
  return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[name.toLowerCase()] || entity;
});
const ld = value => `<script type="application/ld+json">${JSON.stringify(value).replace(/</g, '\\u003c')}</script>`;
const legacyHeader = '<header><a href="/">NSCT Practice</a> <a href="/practice/">Quiz</a> <a href="/nsct-2027/">2027 pattern</a></header>';
const nav = (page) => {
  const links = [
    ['/', 'Home'], ['/practice/?mode=mcq', 'MCQs'], ['/practice/?mode=voice', 'Voice Coach', 'Voice'],
    ['/prompt-lab/', 'Prompt Lab', 'Prompts'], ['/nsct-2027/', 'Exam Guide', 'Guide'],
  ];
  return `<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header"><div class="site-header-inner">
  <a class="brand" href="/"><span class="brand-mark" aria-hidden="true">N</span> NSCT Practice</a>
  <nav aria-label="Main navigation">${links.map(([url, label, short]) =>
    `<a href="${url}" aria-label="${label}"${page === url || (page === '/practice/' && label === 'MCQs') ? ' aria-current="page"' : ''}>${short ? `<span class="nav-long">${label}</span><span class="nav-short">${short}</span>` : label}</a>`
  ).join('')}</nav>
</div></header>`;
};

function metadata(content, route) {
  const title = htmlText(content.match(/<title>([^<]+)<\/title>/i)?.[1] || '');
  const description = htmlText(content.match(/<meta name="description" content="([^"]+)">/i)?.[1] || '');
  if (!title || !description) throw new Error('Missing page title or description for ' + route);
  const url = new URL(route, site).href;
  const image = new URL('/og.png', site).href;
  const siteId = site + '/#website';
  const page = {
    '@context': 'https://schema.org', '@type': 'WebPage', '@id': url + '#webpage',
    url, name: title, description, inLanguage: 'en-PK', isPartOf: {'@id': siteId},
  };
  const original = content.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  const structured = original ? JSON.parse(original[1]) : [];
  const existing = (Array.isArray(structured) ? structured : [structured])
    .filter(item => !(route === '/' && ['BreadcrumbList', 'WebSite'].includes(item['@type'])));
  if (route === '/') {
    existing.push({
      '@context': 'https://schema.org', '@type': 'WebSite', '@id': siteId,
      url, name: 'NSCT Practice', alternateName: 'NSCT Preparation Pakistan', inLanguage: 'en-PK',
    });
  } else {
    let breadcrumb = existing.find(item => item['@type'] === 'BreadcrumbList');
    if (!breadcrumb) {
      const label = {'/practice/':'MCQ practice','/prompt-lab/':'Prompt Lab','/voice-coach/':'Voice Coach'}[route] || title;
      breadcrumb = {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[
        {'@type':'ListItem',position:1,name:'Home',item:site+'/'},
        {'@type':'ListItem',position:2,name:label,item:url},
      ]};
      existing.push(breadcrumb);
    }
    breadcrumb['@id'] = url + '#breadcrumb';
    page.breadcrumb = {'@id': breadcrumb['@id']};
  }
  return content
    .replace(/<link rel="canonical"[^>]*>/gi, '')
    .replace(/<meta (?:name|property)="(?:og|twitter):[^"]+"[^>]*>/gi, '')
    .replace(original?.[0] || /$^/, '')
    .replace(/<\/head>/i, `<link rel="canonical" href="${escapeHtml(url)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="NSCT Practice">
<meta property="og:locale" content="en_PK">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(url)}">
<meta property="og:image" content="${escapeHtml(image)}">
<meta property="og:image:alt" content="NSCT Practice study site for computing students">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(title)}">
<meta name="twitter:description" content="${escapeHtml(description)}">
<meta name="twitter:image" content="${escapeHtml(image)}">
<meta name="twitter:image:alt" content="NSCT Practice study site for computing students">
${ld([...existing, page])}</head>`);
}

function copy(source, destination, route = '') {
  fs.mkdirSync(destination, {recursive: true});
  for (const file of fs.readdirSync(source, {withFileTypes: true})) {
    const from = path.join(source, file.name);
    const to = path.join(destination, file.name);
    if (file.isDirectory()) {
      copy(from, to, route + '/' + file.name);
    } else if (file.name !== 'sitemap.xml' && /\.(?:html|xml|txt)$/i.test(file.name)) {
      let content = fs.readFileSync(from, 'utf8').replaceAll('__SITE__', site);
      if (file.name.endsWith('.html')) {
        const canonicalRoute = route + '/';
        if (file.name === 'index.html') publishedRoutes.push(canonicalRoute);
        content = content.replace(/<head>/i, '<head><meta name="theme-color" content="#f8f3e9">')
          .replace(legacyHeader, '<!-- site-nav -->')
          .replace('<!-- site-nav -->', nav(canonicalRoute))
          .replace('<main>', '<main id="main">');
        if (file.name === 'index.html') content = metadata(content, canonicalRoute);
      }
      fs.writeFileSync(to, content);
    } else if (/\.(?:css|js|svg|png|webp|jpg|jpeg|ico)$/i.test(file.name)) {
      fs.copyFileSync(from, to);
    }
  }
}

const output = process.argv[2] || 'public';
copy('src', output);
const urls = publishedRoutes.sort().map(route => `  <url><loc>${escapeHtml(new URL(route, site).href)}</loc></url>`);
fs.writeFileSync(path.join(output, 'sitemap.xml'), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls, '</urlset>', '',
].join('\n'));
