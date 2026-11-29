#!/usr/bin/env python3
"""Bump the cache-busting version across every asset reference at once.

Why this exists: the stylesheets carry `?v=` in their <link> tags, but the ES
modules are fetched through bare relative specifiers inside main.js. Those had
no version at all, so browsers served them from cache indefinitely and JS
changes looked like they had not applied. Both now use the same number, and
missing one of the two is exactly the bug this script prevents.

    python bump-version.py          # current -> current + 1
    python bump-version.py 150      # set explicitly
"""
import glob
import io
import re
import sys

FILES = ['index.html', 'privacy.html', 'terms.html'] + sorted(glob.glob('assets/js/*.js'))
PAT = re.compile(r'\?v=(\d+)')


def current():
    s = io.open('index.html', encoding='utf-8').read()
    found = PAT.findall(s)
    return max(int(v) for v in found) if found else 0


def main():
    nxt = int(sys.argv[1]) if len(sys.argv) > 1 else current() + 1
    total = 0
    for f in FILES:
        s = io.open(f, encoding='utf-8').read()
        s2, n = PAT.subn(f'?v={nxt}', s)
        if n:
            io.open(f, 'w', encoding='utf-8', newline='').write(s2)
            total += n
    print(f'bumped {total} reference(s) across {len(FILES)} file(s) -> ?v={nxt}')


if __name__ == '__main__':
    main()
