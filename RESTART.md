# rimanm.com restart notes (29 Dec 2026)

Repo: Riman-M/rimanm.github.io, live at https://rimanm.com. Static site, content from JSON. Cache version on all pages: v=16
(bump the ?v= number in every html file whenever site.js or style.css change).

## Decisions (29 Dec 2026)
- All course pages live under CSUnboxed (csunboxed/course.html?c=<id>), generic, no university name. course.html only forwards old links.
- Main menu on every page has a CSUnboxed link. Teaching page Students Corner links into CSUnboxed.
- Data Structures university slides removed for now (items parked under "_pending" in data-structures.json; files deleted from repo).
- Machine Learning page deleted. Bring it back under CSUnboxed when recording starts.
- Standard lecture slides, question bank and solutions to be added later (per-lecture "pdf" path in data/lectures/<course>.json).

## Pages
- CSUnboxed channel page: rimanm.com/csunboxed/ (csunboxed/index.html), subject cards from data/csunboxed.json.
- CSUnboxed subject page: csunboxed/course.html?c=<id>. Same data as the class page, no university name.
  Sections marked "public": false are hidden there.

## Add a new subject (DCN, Compiler Design, C, C++)
1. Create data/courses/<id>.json (copy operating-systems.json): id, title, "public" block, "playlist" {id, channelUrl, audioNote, parts}.
2. In data/csunboxed.json change that subject's "status" from "soon" to "live" (and set "planned").
3. Optional: data/lectures/<id>.json for key points and practice questions.
The playlist sync workflow picks up the new course by itself.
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

## CV sync (29 Dec 2026)
- Site data matches the Dec 2026 CV: 8 y 10 m total, 7 y 5 m teaching, 256 citations, h 9, i10 8, max 78, 20 publications, 9 patents.
- Added the 2026 Simulation Modelling Practice and Theory paper (DOI 10.1016/j.simpat.2026.103393).
- Alexandria Engineering Journal paper still "Under review" on the site. The CV lists it as published but with another paper's volume, pages and DOI. Needs the real details.
