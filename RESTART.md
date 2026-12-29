# rimanm.com restart notes (29 Dec 2026)

Repo: Riman-M/rimanm.github.io, live at https://rimanm.com. Static site, content from JSON. Cache version on all pages: v=14
(bump the ?v= number in every html file whenever site.js or style.css change).

## Pages
- Class page: course.html?c=operating-systems (shows university, term, class-only sections).
- Public page: rimanm.com/csunboxed/ (csunboxed/index.html). Same data, no university name. Sections marked "public": false are hidden there.
- Player: video.html?c=<course>&v=<11-char id>&t=<title>[&p=csunboxed]. No autoplay (so views count). Previous/Next, playlist panel, counts, key points.

## YouTube playlist sync
- data/courses/operating-systems.json -> "playlist": id, channelUrl, audioNote, parts (lecture-number ranges for each Part).
- scripts/update_playlists.py + .github/workflows/playlists.yml write data/playlists/<course>.json every 6 hours.
- Secret YOUTUBE_API_KEY is set (gives every video plus views, likes, comments, length).
- Lecture number comes from "OS Lecture N" in the YouTube title. Titles on the site are shortened to "N. Topic".

## Per-lecture notes
- data/lectures/operating-systems.json, keyed by lecture number: "notes" (list), "question", "answer", optional "pdf" (path).
- Written for lectures 1 to 19. Add an entry for each new lecture. Check them against the videos.

## Hidden until files exist
- OS lecture notes, assignments and PYQ items are parked under "_pending" in operating-systems.json. Move them back to "items"
  once the PDFs are uploaded to assets/course-materials/operating-systems/.

## Open items
- Formspree id, Scholar/Scopus secrets not set. Confirm any Hindi/Bengali audio note wording.
- Ask the university for written permission before earning from the videos.
