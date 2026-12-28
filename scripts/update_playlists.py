#!/usr/bin/env python3
"""
Sync YouTube playlists into data/playlists/<course-id>.json.

A course opts in by adding this to its data/courses/<id>.json:

    "playlist": { "id": "PLxxxxxxxxxxxxxxxx", "title": "Optional heading" }

Sources
-------
  YOUTUBE_API_KEY set : YouTube Data API v3. Returns EVERY video, in playlist
                        order. Recommended.
  no key              : the public playlist RSS feed. No signup, but YouTube
                        only returns the newest 15. New videos are merged
                        into what is already saved, so nothing is lost.

Fails safe: on any error the previous file is left untouched.
"""
import json
import os
import pathlib
import socket
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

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
            videos = via_api(pid) if KEY else via_rss(pid, previous)
        except Exception as ex:
            print("[%s] sync failed, keeping previous list: %s" % (course["id"], ex), file=sys.stderr)
            continue
        if not videos:
            print("[%s] playlist returned no videos, keeping previous list" % course["id"])
            continue
        doc = {"playlist": pid, "videos": videos}
        text = json.dumps(doc, indent=2, ensure_ascii=False) + "\n"
        if not dest.exists() or dest.read_text(encoding="utf-8") != text:
            dest.write_text(text, encoding="utf-8")
            changed += 1
        print("[%s] %d videos (%s)" % (course["id"], len(videos), "api" if KEY else "rss"))
    print("files changed:", changed)


if __name__ == "__main__":
    main()
