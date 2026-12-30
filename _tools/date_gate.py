#!/usr/bin/env python3
"""Hide blog posts whose publish date has not arrived yet (India time).

Runs on the assembled site folder during deploy. A post's date is the
"datePublished" in its page's JSON-LD, which publish_post.py sets. Posts can
therefore be merged days ahead: each one appears on its own date, when the
daily 00:10 IST deploy runs, with nobody needing to merge it that day.

For each future post it removes the page, its sitemap and llms.txt lines, its
entry in the home page's list of live posts, and the link to it from the
previous post (the "Next" line stays as plain text). If the home page's
"Latest" card points to a future post, the card is rewritten to the newest
live post.

Usage: python3 _tools/date_gate.py SITE_DIR   (BUILD_DATE=YYYY-MM-DD to preview)
"""
import datetime as dt
import glob
import html
import os
import re
import shutil
import sys

site = sys.argv[1] if len(sys.argv) > 1 else "_site"
ist = dt.timezone(dt.timedelta(hours=5, minutes=30))
today = os.environ.get("BUILD_DATE") or dt.datetime.now(ist).date().isoformat()


def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def write(p, s):
    with open(p, "w", encoding="utf-8") as f:
        f.write(s)


posts = {}  # slug -> date
for page in glob.glob(os.path.join(site, "blog", "*", "index.html")):
    m = re.search(r'"datePublished": "(\d{4}-\d{2}-\d{2})"', read(page))
    if m:
        posts[os.path.basename(os.path.dirname(page))] = m.group(1)

future = sorted(s for s, d in posts.items() if d > today)
if not future:
    print(f"date_gate: {today}: nothing to hide")
    sys.exit(0)

for slug in future:
    shutil.rmtree(os.path.join(site, "blog", slug))

# sitemap.xml and llms.txt: drop the lines that point at hidden posts
for name in ("sitemap.xml", "llms.txt"):
    p = os.path.join(site, name)
    if os.path.exists(p):
        lines = read(p).splitlines(keepends=True)
        write(p, "".join(l for l in lines if not any(f"/blog/{s}/" in l for s in future)))

# previous posts: unlink "Next" lines that point at hidden posts
for page in glob.glob(os.path.join(site, "blog", "*", "index.html")):
    s = read(page)
    t = s
    for slug in future:
        t = re.sub(rf'<a href="/blog/{re.escape(slug)}/">(.*?)</a>', r"\1", t)
    if t != s:
        write(page, t)

# home page: live-post list and the "Latest" card
p = os.path.join(site, "index.html")
s = read(p)
for slug in future:
    s = re.sub(rf',\s*\d+: "blog/{re.escape(slug)}/"', "", s)
card = re.search(r'id="latest-post">.*?<a href="blog/([^/"]+)/">Read the post', s, re.S)
if card and card.group(1) in future:
    live = dict((int(n), v) for n, v in re.findall(r'(\d+): "blog/([^/"]+)/"', s))
    num = max(live)
    slug = live[num]
    page = read(os.path.join(site, "blog", slug, "index.html"))
    label = re.search(r'<article class="post">\s*<span class="label">(.*?)</span>', page, re.S).group(1)
    label = "Latest · " + label.split(" · ", 1)[1]  # drop "The Implant Story"
    title = re.search(r"<h1>(.*?)</h1>", page, re.S).group(1)
    desc = re.search(r'<meta name="description" content="([^"]*)">', page).group(1)
    s = re.sub(
        r'(<article class="featured" id="latest-post">\s*<span class="label">)[^<]*(</span>\s*<h3>)[^<]*(</h3>\s*<div class="body">\s*<p>)[^<]*(</p>\s*<p><a href=")[^"]*(">Read the post)',
        lambda m: f"{m.group(1)}{label}{m.group(2)}{title}{m.group(3)}{desc}{m.group(4)}blog/{slug}/{m.group(5)}",
        s,
        count=1,
    )
write(p, s)
print(f"date_gate: {today}: hid {', '.join(future)}")
