# AI Events Australia — AI/ML, Data Science, Generative AI, and CS Events

[![Updated 2026](https://img.shields.io/badge/updated-2026-blue)](./docs/data/meta.json)
[![GitHub Pages Ready](https://img.shields.io/badge/GitHub%20Pages-ready-black)](./docs/)
[![Launch dataset](https://img.shields.io/badge/dataset-launch--seed-orange)](./docs/data/events.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](./LICENSE)

Curated directory of **AI, machine learning, data science, generative AI, and adjacent computer science events happening across Australia**.

Created by **[Diego Marinho](https://dmoliveira.github.io/my-cv-public/cv/human/)**.

## What this includes

- curated launch dataset of Australia-relevant AI/data/ML events
- event discovery across Australia, including capitals and nearby major hubs
- city, topic, and upcoming-event views
- A month grid with local event dates, per-day counts, city and saved filters, and shareable date links
- Jump between event days with the arrow keys, export the selected month or open its filtered table. The table shows the newest dates first when the whole directory is archival.
- Download one event, a day, all filtered table results, saved events or the full directory as `.ics`. Unknown end times are left unspecified.
- Open Details to copy a link directly to an event. Saved lists stay in sync across tabs.
- Browse all matching events beside the map, save them and move through Details with the arrow keys. Pages and filters survive reloads, even if the map library is unavailable.
- Details show venue time, the end time when provided, and your local time when it differs. Filtered calendar downloads follow the table’s sort order.
- In the table, open a result and use ← or → to browse the filtered events across pages. Escape returns to the current row. If automatic copying is blocked, the link appears selected for manual copying.
- static site ready for **GitHub Pages** from `/docs`

## Open the site locally

Serve `/docs` locally because the site loads JSON with `fetch()`:

```bash
python3 -m http.server 8000 -d docs
```

## Rebuild derived data

```bash
python3 scripts/build_site.py
```
