# XMUX — unofficial XMUM campus companion

A student-made web app for Xiamen University Malaysia: a 3D bird's-eye campus map with walking
directions, timetable import with class reminders, food, construction notices, news, lecturer
ratings, community boards and clubs. **Not affiliated with or endorsed by the university.**

## Run it

```powershell
npm install
npm run dev        # http://localhost:5173 (also on your LAN, so you can open it on your phone)
npm run build      # type-check + production build into dist/
```

## What's real and what's sample

| Area | Source | Where to change it |
| --- | --- | --- |
| Buildings, footpaths, roads, lake, trees | OpenStreetMap (ODbL), `data/osm/campus.osm` | `npm run campus:build` regenerates `src/data/campus.json` |
| Building names, codes, floors, facilities | Hand-curated on top of OSM | `src/data/places.ts` (`META`) |
| 3D styling (roofs, A3 courtyard, Red Tower Hill, track) | Modelled from satellite imagery | `src/three/geometry.ts`, `src/data/campus.ts` |
| Weather | Open-Meteo, campus coordinates only | `src/lib/location.ts` |
| Food stalls, menus, prices, crowd levels | **Sample** | `src/data/food.ts` |
| Construction & maintenance notices | **Sample** | `src/data/alerts.ts` — `zone` polygons with `blocksPaths: true` are avoided by routing |
| News | **Sample** | `src/data/news.ts` |
| Lecturers and reviews | **Fictional** | `src/data/lecturers.ts` |
| Boards, posts, clubs, events | **Sample** | `src/data/community.ts` |
| Shuttle timetable | **Sample** | `src/data/shuttle.ts` |
| Campus security / clinic phone numbers | Not included — verify and add | `src/screens/more/Tools.tsx` (`EmergencyPage`) |

Everything a user adds (timetable, posts, reviews, ratings, settings) is stored in the browser's
localStorage under `xmux-v1`. Posts and reviews are **not shared between users** until you add a backend.

## Refreshing the map data

1. Download a fresh extract for the campus bounding box:
   `https://api.openstreetmap.org/api/0.6/map?bbox=101.695,2.822,101.718,2.842` → save as `data/osm/campus.osm`.
2. `npm run campus:build`
3. If building ids changed, update the `osm` ids in `src/data/places.ts`.

## Timetable import

Accepts `.ics` calendar files, CSV with a header row naming the columns
`code,title,type,day,start,end,location,lecturer` (any order), or pasted text from the student
portal, one day heading followed by its classes:

```
Monday
CDS201 Data Structures Lecture 09:00-10:50 A3#305
```

Room codes such as `A3#305`, `B1-201` and `LY3` are matched to buildings for directions and
reminders. Classes can be exported back to `.ics` with alarms for your phone's calendar.

## Project layout

```
scripts/build-campus.mjs   OSM → campus.json converter (projection, walking graph)
src/three/                 3D scene: world, buildings, overlays, camera rig
src/lib/                   routing (A*), timetable parsing, store, reminders, theme
src/data/                  campus data + sample content
src/screens/               map sheet, classes, food, community, more
```

## Before sharing it publicly

- Replace or clearly label every sample dataset above.
- Lecturer reviews need moderation and a takedown process before real names are used.
- Keep the "unofficial" disclaimer and the OpenStreetMap attribution visible.
