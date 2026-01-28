# Scripts

Utility scripts used to manage data and housekeeping tasks. Each file can be
executed with `deno run -A` or through the tasks defined in `deno.json`.

## Entry Point Scripts

- `refresh-all.ts` – run the full refresh pipeline (download, parse, optimize,
  sync)
- `get-new-sources.ts` – download new source datasets from Google Sheets
- `generate-devices.ts` – build device data from the source files (wrapper)
- `patch-devices.ts` – apply patches to existing device data (wrapper)
- `sync-pocketbase.ts` – sync device data to Pocketbase database

## Core Implementation

- `generate-devices-core.ts` – main device generation logic
- `parser/` – HTML parsing logic (device.parser.ts, column mappings, helpers)
- `patcher/` – device data patching logic
- `duplicates/` – duplicate device analysis and merging

## Data Directories

- `data/files/` – source HTML files (Handhelds.html, OEM.html, resources/)
- `data/results/` – generated JSON files (handhelds.json)
- `data/images/` – device images (JPG/WebP format)

## Duplicate Management

See [duplicates/DUPLICATE_MANAGEMENT.md](duplicates/DUPLICATE_MANAGEMENT.md) for
detailed information about managing duplicate devices in the database.
