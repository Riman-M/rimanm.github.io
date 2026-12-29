#!/usr/bin/env python3
"""
Sync YouTube playlists into data/playlists/<course-id>.json.

A course opts in by adding this to its data/courses/<id>.json:

    "playlist": { "id": "PLxxxxxxxxxxxxxxxx", "title": "Optional heading" }

Sources
-------
  YOUTUBE_API_KEY set : YouTube Data API v3. Returns EVERY video, in playlist
                        order. Recommended.
  no key              : (1) the public playlist page, which lists up to 100
                        videos in playlist order; if that fails, (2) the RSS
                        feed, where YouTube only returns the newest 15. RSS
                        results are merged into what is already saved.

Fails safe: on any error the previous file is left untouched.
"""
import json
import os
import re
import pathlib
import socket
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import re as _re

socket.setdefaulttimeout(25)
ROOT = pathlib.Path(__file__).resolve().parents[1]
COURSES = ROOT / "data" / "courses"
OUT = ROOT / "data" / "playlists"
KEY = os.environ.get("YOUTUBE_API_KEY", "").strip()
SKIP_TITLES = {"private video", "deleted video"}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "rimanm.com playlist sync"})
    with urllib.request.urlopen(req) as r:
        return r.read()


def via_api(pid):
    out, token = [], ""
    while True:
        q = {"part": "snippet,status", "maxResults": 50, "playlistId": pid, "key": KEY}
        if token:
            q["pageToken"] = token
        data = json.loads(get("https://www.googleapis.com/youtube/v3/playlistItems?" + urllib.parse.urlencode(q)))
        for it in data.get("items", []):
            sn = it["snippet"]
            if sn["title"].strip().lower() in SKIP_TITLES:
                continue
            if it.get("status", {}).get("privacyStatus") == "private":
                continue
            out.append({
                "id": sn["resourceId"]["videoId"],
                "title": sn["title"].strip(),
                "published": (sn.get("publishedAt") or "")[:10],
            })
        token = data.get("nextPageToken", "")
        if not token:
            return out


def _duration(iso):
    m = _re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    if not m:
        return ""
    h, mi, se = (int(x or 0) for x in m.groups())
    return ("%d:%02d:%02d" % (h, mi, se)) if h else ("%d:%02d" % (mi, se))


def add_stats(videos):
    """Views, likes, comment count and length for each video (needs API key)."""
    for i in range(0, len(videos), 50):
        chunk = videos[i:i + 50]
        q = {"part": "statistics,contentDetails", "id": ",".join(v["id"] for v in chunk), "key": KEY}
        data = json.loads(get("https://www.googleapis.com/youtube/v3/videos?" + urllib.parse.urlencode(q)))
        by_id = {it["id"]: it for it in data.get("items", [])}
        for v in chunk:
            it = by_id.get(v["id"])
            if not it:
                continue
            st = it.get("statistics", {})
            for k, src in (("views", "viewCount"), ("likes", "likeCount"), ("comments", "commentCount")):
                if src in st:
                    v[k] = int(st[src])
            d = _duration(it.get("contentDetails", {}).get("duration"))
            if d:
                v["duration"] = d


def _find_all(node, key, found):
    if isinstance(node, dict):
        if key in node:
            found.append(node[key])
        for v in node.values():
            _find_all(v, key, found)
    elif isinstance(node, list):
        for v in node:
            _find_all(v, key, found)


def via_page(pid):
    """Read the public playlist page (no key). Returns up to 100 videos in order."""
    html = get("https://www.youtube.com/playlist?hl=en&list=" + urllib.parse.quote(pid)).decode("utf-8", "replace")
    m = re.search(r"var ytInitialData\s*=\s*(\{.*?\});\s*</script>", html, re.S)
    if not m:
        raise RuntimeError("playlist page layout not recognised")
    found = []
    _find_all(json.loads(m.group(1)), "playlistVideoRenderer", found)
    out, seen = [], set()
    for r in found:
        vid = r.get("videoId")
        runs = (r.get("title") or {}).get("runs") or []
        title = "".join(x.get("text", "") for x in runs).strip()
        if not vid or vid in seen or not title:
            continue
        if title.strip("[]").strip().lower() in SKIP_TITLES:
            continue
        seen.add(vid)
        out.append({"id": vid, "title": title, "published": ""})
    return out


def via_rss(pid, previous):
    xml = get("https://www.youtube.com/feeds/videos.xml?playlist_id=" + urllib.parse.quote(pid))
    ns = {"a": "http://www.w3.org/2005/Atom", "y": "http://www.youtube.com/xml/schemas/2015"}
    fresh = []
    for e in ET.fromstring(xml).findall("a:entry", ns):
        fresh.append({
            "id": e.find("y:videoId", ns).text,
            "title": e.find("a:title", ns).text.strip(),
            "published": (e.find("a:published", ns).text or "")[:10],
        })
    seen = {v["id"] for v in fresh}
    merged = fresh + [v for v in previous if v["id"] not in seen]
    # oldest first, so lectures read in the order they were released
    merged.sort(key=lambda v: v["published"])
    return merged


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    changed = 0
    for f in sorted(COURSES.glob("*.json")):
        course = json.loads(f.read_text(encoding="utf-8"))
        pl = course.get("playlist") or {}
        pid = (pl.get("id") or "").strip()
        if not pid:
            continue
        dest = OUT / (course["id"] + ".json")
        previous = []
        if dest.exists():
            try:
                previous = json.loads(dest.read_text(encoding="utf-8")).get("videos", [])
            except Exception:
                pass
        try:
            if KEY:
                videos, how = via_api(pid), "api"
            else:
                videos, how = [], "page"
                try:
                    videos = via_page(pid)
                except Exception as ex:
                    print("[%s] page method failed (%s), trying RSS" % (course["id"], ex), file=sys.stderr)
                if not videos:
                    videos, how = via_rss(pid, previous), "rss"
        except Exception as ex:
            print("[%s] sync failed, keeping previous list: %s" % (course["id"], ex), file=sys.stderr)
            continue
        if not videos:
            print("[%s] playlist returned no videos, keeping previous list" % course["id"])
            continue
        old = {v["id"]: v for v in previous}
        for v in videos:  # keep earlier stats/dates for videos the chosen method knows less about
            for k, val in old.get(v["id"], {}).items():
                if k not in v or v[k] in ("", None):
                    v[k] = val
        if KEY:
            try:
                add_stats(videos)
            except Exception as ex:
                print("[%s] stats lookup failed: %s" % (course["id"], ex), file=sys.stderr)
        doc = {"playlist": pid, "videos": videos}
        text = json.dumps(doc, indent=2, ensure_ascii=False) + "\n"
        if not dest.exists() or dest.read_text(encoding="utf-8") != text:
            dest.write_text(text, encoding="utf-8")
            changed += 1
        print("[%s] %d videos (%s)" % (course["id"], len(videos), "api" if KEY else "rss"))
    print("files changed:", changed)


if __name__ == "__main__":
    main()
