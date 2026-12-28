"""Read web pages cheaply: download each URL and print only the passages that match.

Usage: python find_in_pages.py -e PATTERN [-e PATTERN ...] URL [URL ...]
Each PATTERN is a regular expression, matched ignoring case. For every URL it prints one status
line (ok, with the page's size, or fetch failed / pdf), then each matching passage in full, exactly
as written on the page, so a passage can be copied into the evidence ledger as the quote. A passage
found under a heading is followed by that heading in square brackets (the version or section it belongs to).
Options: --max N passages per page (default 12), --width N characters per passage (default 400).
Standard library only. Pages are read as text; nothing is executed.
"""
import html
import re
import sys
import urllib.request

UA = 'Mozilla/5.0 (compatible; mistif-research-check)'
MAX_BYTES = 5_000_000
BLOCK = r'(?i)</?(p|div|li|tr|td|th|h[1-6]|br|section|article|pre|blockquote|dt|dd|table|ul|ol|title)\b[^>]*>'


class Passage(str):
    """A passage's text, with the heading it sits under in `.under`."""
    def __new__(cls, text, under=''):
        self = super().__new__(cls, text)
        self.under = under
        return self


def passages(raw):
    """The page's visible text as a list of passages (one per block element), case and punctuation kept."""
    raw = re.sub(r'(?is)<(script|style|noscript)\b.*?</\1>', ' ', raw)
    raw = re.sub(r'(?i)<h[1-6]\b[^>]*>', '\n\x01', raw)   # \x01 marks a heading
    raw = re.sub(BLOCK, '\n', raw)
    out, heading = [], ''
    for part in re.sub(r'(?s)<[^>]+>', '', raw).split('\n'):
        is_heading = part.lstrip().startswith('\x01')
        text = re.sub(r'\s+', ' ', html.unescape(part.replace('\x01', ''))).strip()
        if not text:
            continue
        if is_heading:
            heading = text
            out.append(Passage(text, ''))
        else:
            out.append(Passage(text, heading))
    return out


def matches(parts, patterns, limit=12, width=400):
    """Passages matching any pattern, in page order, each cut to `width` characters around the match."""
    found = []
    for part in parts:
        text, under = str(part), getattr(part, 'under', '')
        hit = next((m for m in (p.search(text) for p in patterns) if m), None)
        if not hit:
            continue
        if len(text) > width:
            start = max(0, min(hit.start() - width // 3, len(text) - width))
            text = ('…' if start else '') + text[start:start + width] + ('…' if start + width < len(text) else '')
        if under:
            text += f'  [{under[:80]}]'
        if text not in found:
            found.append(text)
        if len(found) >= limit:
            break
    return found


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'text/html,text/plain,*/*'})
    with urllib.request.urlopen(req, timeout=20) as r:
        kind = r.headers.get('Content-Type', '')
        body = r.read(MAX_BYTES)
        charset = r.headers.get_content_charset() or 'utf-8'
    if 'pdf' in kind or body[:5] == b'%PDF-':
        return None
    return body.decode(charset, errors='replace')


def report(url, patterns, limit, width):
    if not url.startswith(('http://', 'https://')):
        return [f'## {url}', 'fetch failed (not a web address)']
    try:
        raw = fetch(url)
    except Exception as e:  # any network or HTTP error: the caller falls back to another way of opening it
        return [f'## {url}', f'fetch failed ({type(e).__name__}: {str(e)[:80]})']
    if raw is None:
        return [f'## {url}', 'not read (pdf)']
    parts = passages(raw)
    found = matches(parts, patterns, limit, width)
    lines = [f'## {url}', f'ok, {sum(map(len, parts))} characters, {len(found)} matching passages']
    return lines + [f'- {t}' for t in found]


def main(argv):
    patterns, urls, limit, width = [], [], 12, 400
    it = iter(argv)
    for a in it:
        if a == '-e':
            patterns.append(re.compile(next(it), re.I))
        elif a == '--max':
            limit = int(next(it))
        elif a == '--width':
            width = int(next(it))
        else:
            urls.append(a)
    if not patterns or not urls:
        sys.exit(__doc__)
    for url in urls:
        print('\n'.join(report(url, patterns, limit, width)))


if __name__ == '__main__':
    main(sys.argv[1:])
