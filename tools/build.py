"""Builds site/index.html from src/content.py. Plain static output: deploy the site/ folder as-is."""
import html, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'src'))
import content as C
e = html.escape
# Icons: lucide (ISC license, https://lucide.dev)
def lucide(body, size=16, cls=""):
    return (f'<svg class="lucide {cls}" xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" '
            f'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{body}</svg>')
ICONS = {
    "linkedin": '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/>',
    "mail": '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    "arrow": '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
    "chev": '<path d="m9 18 6-6-6-6"/>',
}
ic = lambda n, s=16: lucide(ICONS[n], s)
arrow = lambda s=13: lucide(ICONS["arrow"], s, "arr")

def links(ls, i=4):
    out = []
    for label, href, primary in ls:
        ext = ' target="_blank" rel="noopener"' if href.startswith("http") else ""
        out.append(f'<a class="link{" primary" if primary else ""}" href="{e(href)}"{ext}>{e(label)}{arrow() if primary else ""}</a>')
    return f'<p class="links" style="--i: {i}">' + "".join(out) + '</p>'

def work_panel(n, p):
    figs = "".join(f'<div><dt class="mono-label">{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in p["figures"])
    specs = "".join(f'<div><dt class="mono-label">{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in p["specs"])
    pitch = "".join(f'<span class="ln">{e(l)}</span>' for l in p["pitch"])
    return f'''<article class="panel" data-panel="{n}" aria-labelledby="work-{n}" style="--accent: {p["accent"]}">
<header class="head" style="--i: 0"><img class="logo" src="{p["logo"]}" width="56" height="56" alt=""><div>
<h3 id="work-{n}" class="display name">{e(p["name"])}</h3><p class="url mono-label">{e(p["url"][0])}</p></div></header>
<p class="pitch" style="--i: 1">{pitch}</p>
<dl class="figures" style="--i: 2">{figs}</dl>
<div class="rest"><dl class="specs" style="--i: 3">{specs}</dl>{links(p["links"])}</div></article>'''

def skill_panel(n, p):
    rows = []
    for k, (label, short, long) in enumerate(p["specs"]):
        did = f"skills-{n}-{k}"
        rows.append(f'''<div><dt class="mono-label">{e(label)}</dt><dd><button class="more" type="button" aria-expanded="false" aria-controls="{did}"><span class="plus" aria-hidden="true"></span>{e(short)}</button>
<div class="detail" id="{did}"><p><span class="say mono-label">{e(label)}</span><span class="what">{e(short)}</span> {e(long)}</p></div></dd></div>''')
    q = C.QUOTE
    return f'''<article class="panel" data-panel="{n}" aria-labelledby="skills-{n}" style="--accent: {p["accent"]}">
<header class="head" style="--i: 0"><div><h3 id="skills-{n}" class="display name">{e(p["name"])}</h3><p class="url mono-label">{e(p["sub"])}</p></div></header>
<p class="pitch half" style="--i: 1" aria-hidden="true"><span class="ln">{e(q[0][n].strip())}</span><span class="src mono-label">{e(q[2][n])}</span></p>
<div class="rest"><dl class="specs" style="--i: 3">{"".join(rows)}</dl>{links(p["links"])}</div></article>'''

def back():
    return ('<button class="flip back" type="button" data-to="hero" data-quiet><span class="marks round">'
            '<picture><source type="image/webp" srcset="img/miggy-coin-64.webp"><img src="img/miggy-coin-64.png" width="64" height="64" alt=""></picture><img src="img/miguel-64.webp" width="26" height="26" alt=""></span>Back</button>')

def spread(scene, title, panels, extra=""):
    pager = "".join(f'<button type="button" data-page="{i}" aria-label="{e(p["name"])}"></button>' for i, p in enumerate(panels))
    return f'''<section class="spread" id="{scene}" data-scene="{scene}" aria-labelledby="{scene}-title" inert>
<div class="frame"><h2 id="{scene}-title" class="title pill mono-label" tabindex="-1" data-quiet><span class="dot"></span>{e(title)}</h2>{extra}
{"".join(work_panel(i, p) if scene == "work" else skill_panel(i, p) for i, p in enumerate(panels))}
<div class="pager">{pager}</div>{back()}</div><div class="runway" aria-hidden="true"><span></span><span></span></div></section>'''

S, A, P = C.SITE, C.ALIAS, C.PERSON
def icon_item(label, href, icon):
    ext = ' target="_blank" rel="noopener me"' if href.startswith("http") else ""
    return f'<li><a href="{e(href)}" aria-label="{e(label)}" title="{e(label)}"{ext}>{ic(icon)}</a></li>'
whole = (f'<figure class="whole" data-quiet><blockquote>' + "".join(f"<span>{e(l)}</span>" for l in C.QUOTE[0]) +
         f'</blockquote><figcaption class="mono-label">{e(C.QUOTE[1])}</figcaption></figure>')

page = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(S["title"])}</title>
<meta name="description" content="{e(S["description"])}">
<meta name="theme-color" content="#09090b">
<link rel="icon" href="favicon.png">
<link rel="preload" href="assets/fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/geist-mono-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/denora.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/style.css">
<link rel="canonical" href="{S["url"]}">
<meta property="og:title" content="{e(S["title"])}">
<meta property="og:description" content="{e(S["description"])}">
<meta property="og:image" content="{S["url"]}og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="{S["url"]}">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
<div class="stage" id="top" data-view="hero">
<canvas class="field" aria-hidden="true"></canvas>
<header class="top">
<a class="brand" href="/" aria-label="{e(S["brand"])} home"><picture><source type="image/webp" srcset="img/miggy-coin-64.webp"><img src="img/miggy-coin-64.png" width="64" height="64" alt=""></picture><span>{e(S["brand"])}</span></a>
<nav class="nav" aria-label="Site"><a class="ext" href="{C.LINKEDIN}" aria-label="Miguel on LinkedIn" target="_blank" rel="noopener me">{ic("linkedin", 14)}{arrow(11)}</a><a class="ext" href="mailto:{C.EMAIL}" aria-label="Email Miguel">{ic("mail", 15)}{arrow(11)}</a></nav>
</header>
<div class="views">
<section class="hero" data-scene="hero" data-active>
<h1 class="sr-only">{e(S["h1"])}</h1>
<img class="arms" src="img/emblem.svg" width="756" height="849" alt="" decoding="async" fetchpriority="low">
<button class="pill door mono-label" type="button" data-to="skills" aria-controls="skills" aria-expanded="false"><span class="dot"></span>See what I bring{lucide(ICONS["chev"], 12)}</button>
<div class="zone alias" data-zone="alias">
<span class="pic coin" data-coin><picture><source type="image/webp" srcset="img/miggy-coin.webp"><img src="img/miggy-coin.png" width="704" height="704" alt="Miggy avatar, a frosted glass M coin with a planet horizon" fetchpriority="high"></picture></span>
<h2 class="display name" data-quiet>{e(A["name"])}</h2>
<p class="meta mono-label" data-quiet>{e(A["meta"])}</p>
<p class="line" data-quiet>{e(A["line"])}</p>
<ul class="icons" data-quiet>{"".join(icon_item(*x) for x in A["icons"])}</ul>
</div>
<div class="zone person" data-zone="person" data-theme="studio">
<span class="pic face" data-face><img src="img/miguel.webp" width="352" height="352" alt="Miguel Ramirez" fetchpriority="high"></span>
<h2 class="display name">{e(P["name"])}</h2>
<p class="meta mono-label">{e(P["meta"])}</p>
<p class="line">{e(P["line"])}</p>
<ul class="named">{"".join(f'<li><a href="{e(h)}" target="_blank" rel="noopener me">{ic(i)}{e(l)}</a></li>' for l, h, i in P["named"])}</ul>
</div>
<ol class="rail mirror" aria-label="Miguel in numbers" data-quiet>{"".join(f'<li><span class="yr">{e(a)}</span><span class="what">{e(b)}</span></li>' for a, b in C.NUMBERS)}</ol>
<ol class="rail timeline" data-theme="studio" aria-label="Career">{"".join(f'<li><span class="yr">{e(a)}</span><span class="what">{e(b)}</span></li>' for a, b in C.CAREER)}</ol>
<button class="flip" type="button" data-to="work" aria-controls="work" aria-expanded="false" data-quiet><span class="marks">{"".join(f'<img src="{p["logo"]}" width="26" height="26" alt="">' for p in C.WORK)}</span>See what I've delivered</button>
</section>
{spread("work", C.WORK_TITLE, C.WORK)}
{spread("skills", C.SKILLS_TITLE, C.SKILLS, whole)}
</div>
</div>
<p class="toast mono-label" role="status" aria-live="polite"></p>
<script type="module" src="assets/field.js"></script>
<script type="module" src="assets/app.js"></script>
</body>
</html>
'''
(ROOT / 'site/index.html').write_text(page)
print('built site/index.html', len(page), 'bytes')
