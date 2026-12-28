# rimanm.com restart notes (26 Dec 2026)

Repo: Riman-M/rimanm.github.io, live at https://rimanm.com. Static site, content from JSON.

## State
- Cache version on all pages: v=11 (bump when site.js or style.css change).
- Course pages: course.html?c=<id> reads data/courses/<id>.json.
- Videos: video.html?c=<course>&v=<11-char id> plays YouTube in-page (youtube-nocookie).
- YouTube playlist auto-sync: a course JSON with "playlist": {"id": "PL..."} gets its videos from
  data/playlists/<id>.json, written by scripts/update_playlists.py via
  .github/workflows/playlists.yml (every 6 hours, or Actions > Run workflow).
- OS playlist id currently "PLQ6EpyxVxZvs" in data/courses/operating-systems.json (confirm full id).
- Optional secret YOUTUBE_API_KEY gives all videos; without it only the newest 15 are fetched (merged, never lost).

## Open items
- Confirm Notes feature files are live (notes.html, site.js, style.css).
- Formspree id, Scholar/Scopus secrets not yet set.
- OS PDFs (notes, assignments, PYQs) not uploaded yet.
