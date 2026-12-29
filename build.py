"""Build the site: home.html -> index.html, projects/<slug>/text.md -> projects/<slug>/index.html.

Run:  python3 build.py            rebuild every page
      python3 build.py preview X  one-file preview in folder X, with the project pages as hidden sections
"""
import hashlib, html, json, re, shutil, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).parent
BASE = 'https://matpaol.github.io'
esc = lambda s: html.escape(s, quote=True)

# Order of the "next project" links, and the section of the home page each one belongs to.
PROJECTS = [(s, 'projects') for s in ('tentacle', 'maoh', 'watch', 'vacuuum', 'bearing-diagnosis', 'smart-factories', 'wheelchair-routing', 'hr-fairness')]
# Old addresses that people may have saved.
REDIRECTS = {'work.html': './#projects', 'projects/robot-manipulation-rl/index.html': '../../#research', 'projects/dream/index.html': '../../#research',
             'projects/tiago/index.html': '../../#research',
             **{f'projects/{s}/index.html': '../../#projects' for s in ('adl', 'cubesat', 'metallography', 'plc-elevator', 'responsible-ml')}}
ANALYTICS = '''<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"4b2e7c8361d5458f8de2fc44bc58b2a4"}'></script><script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","z489tdghd6");</script>'''
home = (ROOT / 'home.html').read_text()
css_version = hashlib.sha256((ROOT / 'site.css').read_bytes()).hexdigest()[:10]
THEME = re.search(r'<script>try\{const t=localStorage.*?</script>', home).group(0)
ICON = re.search(r'<link rel="icon"[^>]*>', home).group(0)
HEADER = re.search(r'<header class="bar">.*?</header>', home, re.S).group(0)
FOOTER = re.search(r'<footer class="foot">.*?</footer>', home, re.S).group(0)


def social(title, text, path, image='assets/og-card.png'):
    return (f'<link rel="canonical" href="{BASE}/{path}"><meta property="og:type" content="website"><meta property="og:site_name" content="Matteo Paolini">'
            f'<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(text)}"><meta property="og:url" content="{BASE}/{path}">'
            f'<meta property="og:image" content="{BASE}/{image}"><meta name="twitter:card" content="summary_large_image">')


# ---------- the small text format of projects/<slug>/text.md ----------
def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    return re.sub(r'\[([^]]+)\]\(([^)]+)\)', r'<a href="\2">\1</a>', t)


def asset(slug, name):
    return next(p for p in (f'assets/{name}', f'projects/{slug}/media/{name}') if (ROOT / p).exists())


def chart(path, up, label=''):
    """An SVG placed inside the page, so that it follows the theme and the font. Its classes are in site.css."""
    svg = (ROOT / 'projects' / path).read_text().replace('{{up}}', up)
    svg = re.sub(r'<!--.*?-->\n?', '', svg, flags=re.S).replace(' xmlns="http://www.w3.org/2000/svg"', '').strip()
    how = f'role="img"><title>{esc(label)}</title>' if label else 'aria-hidden="true">'
    return svg.replace('<svg ', '<svg class="chart" ', 1).replace('>', ' ' + how, 1)


def media(line, slug, up, first=False):
    """@image file [plain|half] | alt | caption      @video file poster [controls] | alt | caption      @chart file.svg [half] | alt | caption"""
    head, alt, caption = (x.strip() for x in line.split('|'))
    kind, name, *more = head.split()
    if kind == '@chart':
        drawn = chart(f"{slug}/{name}", up, alt); box = re.search(r'viewBox="([^"]+)"', drawn)
        w, h = map(float, box[1].split()[2:]) if box else (3, 2)  # charts without a viewBox lay themselves out
        return f'<figure class="{" ".join(["drawn"] + more)}" style="--w:{w / h:.3f}">{drawn}<figcaption>{inline(caption)}</figcaption></figure>'
    src = asset(slug, name)
    if kind == '@image':
        w, h = Image.open(ROOT / src).size
        box = f'<img src="{up}{src}" width="{w}" height="{h}" alt="{esc(alt)}"' + ('' if first else ' loading="lazy"') + '>'
        cls = ' '.join(more) or 'wide'
    else:
        poster = asset(slug, more.pop(0))
        w, h = Image.open(ROOT / poster).size
        how = 'controls' if 'controls' in more else 'muted loop data-loop'
        box = f'<video src="{up}{src}" poster="{up}{poster}" width="{w}" height="{h}" {how} playsinline preload="none" aria-label="{esc(alt)}"></video>'
        cls = 'wide'
    return f'<figure class="{cls}" style="--w:{w / h:.3f}">{box}<figcaption>{inline(caption)}</figcaption></figure>'


def read(slug):
    top, body = (ROOT / 'projects' / slug / 'text.md').read_text().split('\n\n', 1)
    return dict(line.split(': ', 1) for line in top.splitlines()), body


def article(slug, up, href):
    """The page of one project. href(slug) gives the address of another project, href('') the home page."""
    meta, body = read(slug)
    out, row, text, first = [], None, [], True

    def flush():
        if text:
            out.append(f'<p>{inline(" ".join(text))}</p>'.replace('href="../../', f'href="{up}'))
            text.clear()

    for line in body.splitlines():
        if line == '@row':
            flush(); row = []
        elif line == '@end':
            out.append(f'<div class="row" style="--n:{len(row)};--s:{sum(float(re.search(r"--w:([0-9.]+)", f).group(1)) for f in row):.3f}">' + ''.join(row) + '</div>'); row = None
        elif line.startswith('@'):
            flush(); (out if row is None else row).append(media(line, slug, up, first)); first = False
        elif line.startswith('## '):
            flush(); out.append(f'<h2>{inline(line[3:])}</h2>')
        elif line.strip():
            text.append(line)
        else:
            flush()
    flush()
    links = ''
    for link in filter(None, meta.get('links', '').split('||')):
        name, url = (x.strip() for x in link.split('|'))
        links += f'<a href="{esc(url.replace("../../", up))}">{esc(name)}</a>'
    order = [s for s, _ in PROJECTS]
    after = order[(order.index(slug) + 1) % len(order)]
    group = dict(PROJECTS)[slug]
    back = f'{href("")}#{group}'
    return meta, (f'<a class="back" href="{back}">← {group.capitalize()}</a><h1 tabindex="-1">{inline(meta["title"])}</h1><p class="lead">{inline(meta["summary"])}</p>'
                  f'<p class="who">{inline(meta["people"])}<br><span class="soft">{inline(meta["context"])}</span></p>'
                  + (f'<p class="to">{links}</p>' if links else '') + '\n'.join(out)
                  + f'<p class="next"><a href="{back}">All {group}</a><a href="{href(after)}">Next: {inline(read(after)[0]["title"])} →</a></p>')


ABOUT = '<p class="me">I\'m Matteo Paolini, a mechatronics engineer. I graduate in February 2027 and I\'m looking for a PhD, an R&amp;D position or an internship. <a href="{up}#about">About me</a> · <a href="{up}assets/Matteo-Paolini-CV.pdf">CV</a></p>'

SCRIPT = '''<script>
{ const root=document.documentElement;
  document.getElementById('theme').addEventListener('click',()=>{const d=root.dataset.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'),n=d==='dark'?'light':'dark';root.dataset.theme=n;try{localStorage.setItem('theme',n)}catch(e){}});
  const vs=document.querySelectorAll('[data-loop]');
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)vs.forEach(v=>v.controls=true); else{const play=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?e.target.play().catch(()=>{}):e.target.pause()),{threshold:.4});vs.forEach(v=>play.observe(v))}
}
</script>'''


def shell(title, text, main, path, up='../../', extra='', group=''):
    def local(s):
        s = s.replace(f'href="#{group}"', f'href="#{group}" aria-current="true"') if group else s
        return s.replace('href="#home"', f'href="{up}"').replace('href="#', f'href="{up}#').replace('href="licenses.txt"', f'href="{up}licenses.txt"')
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{esc(title)}</title>
<meta name="description" content="{esc(text)}">
<meta name="viewport" content="width=device-width,initial-scale=1">{extra}
{THEME}
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#121416" media="(prefers-color-scheme:dark)">
{social(title, text, path)}
{ICON}
<link rel="stylesheet" href="{up}site.css?v={css_version}">
{ANALYTICS}
</head>
<body>
{local(HEADER)}
<main class="case">{main}{ABOUT.format(up=up) if group else ""}</main>
{local(FOOTER)}
{SCRIPT}
</body>
</html>
'''


def fill(page, analytics, head):
    page = re.sub(r'\{\{chart (\S+?)(?: \| (.*?))?\}\}', lambda m: chart(m[1], '', m[2] or ''), page)
    return page.replace('{{css}}', css_version).replace('{{analytics}}', analytics).replace('{{social}}', head)


def preview(folder):
    """The whole site as one page, for a private preview where sub-pages can't be opened."""
    out = Path(folder)
    out.mkdir(parents=True, exist_ok=True)
    page = fill(home, '', '<meta name="claude:search" content="Private preview of a personal site: home, research, projects and about, '
                          'with one page for each project and a hidden chess game against a robot arm.">')
    extra = ''
    for slug, group in PROJECTS:
        meta, main = article(slug, '', lambda s: f'#{s}-page' if s else '')
        extra += f'<section id="{slug}-page" class="case" data-title="{esc(meta["title"])}" data-nav="{group}" hidden>{main}</section>\n'
        page = page.replace(f'href="projects/{slug}/"', f'href="#{slug}-page"')
    (out / 'index.html').write_text(page.replace('</main>', extra + '</main>'))
    for d in ('assets', 'chess', 'fonts'):
        shutil.copytree(ROOT / d, out / d, dirs_exist_ok=True)
    for f in ('site.css', 'licenses.txt'):
        shutil.copy(ROOT / f, out / f)


if sys.argv[1:2] == ['preview']:
    preview(sys.argv[2])
    sys.exit()

TEXT = html.unescape(re.search(r'<meta name="description" content="([^"]*)"', home).group(1))
person = {'@context': 'https://schema.org', '@type': 'Person', 'name': 'Matteo Paolini', 'url': BASE + '/', 'jobTitle': 'Mechatronics engineer',
          'alumniOf': {'@type': 'CollegeOrUniversity', 'name': 'Università Politecnica delle Marche'},
          'sameAs': ['https://github.com/matpaol', 'https://www.linkedin.com/in/matpaolini/']}
(ROOT / 'index.html').write_text(fill(home, ANALYTICS, social('Matteo Paolini', TEXT, '')
                                      + '<script type="application/ld+json">' + json.dumps(person, ensure_ascii=False) + '</script>'))
for slug, group in PROJECTS:
    meta, main = article(slug, '../../', lambda s: f'../{s}/' if s else '../../')
    (ROOT / 'projects' / slug / 'index.html').write_text(shell(meta['title'] + ' · Matteo Paolini', meta['summary'], main, f'projects/{slug}/', group=group))
for old, new in REDIRECTS.items():
    p = ROOT / old
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex">'
                 f'<meta http-equiv="refresh" content="0; url={new}"><title>Moved</title></head><body><a href="{new}">This page has moved</a></body></html>\n')
# GitHub Pages shows 404.html at any address, so its links start from the root.
(ROOT / '404.html').write_text(shell('Page not found · Matteo Paolini', 'Page not found.',
    '<h1 tabindex="-1">This page isn\'t here</h1><p class="lead">The link may be old. <a href="/#projects">All the projects are here</a>.</p>',
    '404.html', up='/', extra='<meta name="robots" content="noindex">'))
(ROOT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                 + ''.join(f'  <url><loc>{BASE}/{u}</loc></url>\n' for u in [''] + [f'projects/{s}/' for s, _ in PROJECTS]) + '</urlset>\n')
(ROOT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n')
print(f'Built the home page, {len(PROJECTS)} project pages and {len(REDIRECTS)} redirects.')
