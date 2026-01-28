# Retro-Ranker Data Pipeline

This repository contains all logic necessary to retrieve devices, parse them,
save them to JSON files, and upsert them into Pocketbase. This is a standalone
data pipeline project separate from the web application.

## Repository Purpose

This repository handles the complete data pipeline workflow for Retro-Ranker
device data:

- Downloading source HTML files from Google Sheets
- Parsing HTML to extract device information
- Generating structured JSON files
- Optimizing device images
- Upserting data into Pocketbase database
- Analyzing and managing duplicate devices

## Prerequisites

Before running the data pipeline, ensure you have:

- **Deno runtime** - Install from [deno.land](https://deno.land)
- **optimizt tool** - For image optimization (install via:
  `npm install -g optimizt` or `cargo install optimizt`)
- **Pocketbase instance** - A running Pocketbase instance with proper
  credentials
- **Environment variables** - Configured in `.env` file (see `.env.example`)

## Environment Setup

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Update `.env` with your Pocketbase credentials:
   ```
   POCKETBASE_URL=https://your-pocketbase-url.com
   POCKETBASE_SUPERUSER_EMAIL=your-email@example.com
   POCKETBASE_SUPERUSER_PASSWORD=your-secure-password-here
   ```

## Order of Operations

The data pipeline follows a specific sequence of steps. Here's the complete
workflow:

### Step 1: Download Sources (`scripts/get-new-sources.ts`)

**Purpose**: Downloads the latest source HTML files from Google Sheets.

**What it does**:

- Downloads a ZIP file from Google Sheets containing device data
- Extracts `Handhelds.html` and `OEM.html` files
- Extracts image resources from the `resources/` folder
- Saves everything to `scripts/data/files/` directory

**When to run**: Run this when you want to get the latest source data from
Google Sheets.

**Command**:

```bash
deno task sources
# or
cd scripts && deno run -A get-new-sources.ts
```

**Output**:

- `scripts/data/files/Handhelds.html`
- `scripts/data/files/OEM.html`
- `scripts/data/files/resources/` (image files)

---

### Step 2: Parse Devices (`scripts/generate-devices-core.ts`)

**Purpose**: Parses HTML files and generates structured JSON device data.

**What it does**:

- Reads `Handhelds.html` and `OEM.html` from `scripts/data/files/`
- Uses `DeviceParser` to extract device information from HTML tables
- Maps column data to device properties (specs, ratings, pricing, etc.)
- Calculates device scores and ratings using `ScoreCalculatorService`
- Generates tags for devices (OS, brand, price category, etc.)
- Copies device images from resources to `scripts/data/images/` as JPG files
- Generates `scripts/data/results/handhelds.json` with all parsed devices

**When to run**: Run this after downloading new sources or when you need to
regenerate device data.

**Command**:

```bash
deno task generate-devices
# or
cd scripts && deno run -A generate-devices.ts
```

**Output**:

- `scripts/data/results/handhelds.json` (complete device data in JSON format)
- `scripts/data/images/*.jpg` (device images copied from resources)

---

### Step 3: Optimize Images (via optimizt tool)

**Purpose**: Converts JPG images to WebP format for better performance.

**What it does**:

- Converts all JPG files in `scripts/data/images/` to WebP format
- Removes original JPG files after conversion
- Optimizes file sizes while maintaining quality

**When to run**: Automatically runs as part of `refresh-all`, or manually after
Step 2.

**Command**: This step is integrated into `refresh-all.ts`, but can be run
manually:

```bash
optimizt --webp scripts/data/images
```

**Output**:

- `scripts/data/images/*.webp` (optimized WebP images)
- Original `.jpg` files are removed

---

### Step 4: Upsert to Pocketbase (`scripts/sync-pocketbase.ts`)

**Purpose**: Syncs device data from JSON to Pocketbase database.

**What it does**:

- Reads `scripts/data/results/handhelds.json`
- Creates or updates tags in Pocketbase (OS tags, brand tags, price tags, etc.)
- Creates or updates system ratings in Pocketbase
- Creates new devices or updates existing ones in Pocketbase
- Creates/updates associated pricing and performance records
- Uploads device images to Pocketbase (if not already present)
- Skips devices without changes (compares JSON to detect updates)

**When to run**: Run this after generating device JSON to sync data to the
database.

**Command**:

```bash
deno task sync-pocketbase
# or
cd scripts && deno run -A sync-pocketbase.ts
```

**Output**:

- Devices, tags, system ratings, pricings, and performances in Pocketbase
- Device images uploaded to Pocketbase

---

### Step 5: Analyze Duplicates (`scripts/duplicates/analyze-duplicates.ts`)

**Purpose**: Analyzes the database for potential duplicate devices.

**What it does**:

- Scans all devices in Pocketbase
- Identifies potential duplicates using fuzzy string matching
- Calculates similarity scores using Levenshtein distance
- Reports similarity percentages and reasoning
- Shows user data counts (likes, favorites, comments, reviews) for each
  duplicate pair
- Suggests which device should be kept as primary (based on user data)

**When to run**: Run this periodically to identify duplicate devices that need
merging.

**Command**:

```bash
deno task analyze-duplicates
# or
cd scripts/duplicates && deno run -A analyze-duplicates.ts
```

**Output**: Console report showing potential duplicate pairs with similarity
scores and recommendations.

---

## Scripts Documentation

### Main Pipeline Scripts

#### `scripts/refresh-all.ts` - Full Pipeline

Runs the complete data pipeline workflow (Steps 1-5):

1. Downloads sources (if not already present)
2. Parses devices
3. Optimizes images
4. Upserts to Pocketbase
5. Analyzes duplicates

**Usage**:

```bash
deno task refresh-all
# or
cd scripts && deno run -A refresh-all.ts
```

#### `scripts/get-new-sources.ts` - Step 1 Only

Downloads source HTML files from Google Sheets.

**Usage**:

```bash
deno task sources
# or
cd scripts && deno run -A get-new-sources.ts
```

#### `scripts/generate-devices.ts` - Step 2 Only

Parses HTML files and generates device JSON.

**Usage**:

```bash
deno task generate-devices
# or
cd scripts && deno run -A generate-devices.ts
```

#### `scripts/patch-devices.ts` - Manual Device Patching

Applies manual patches to device data in `scripts/data/results/handhelds.json`.

**Usage**:

1. Edit `scripts/patcher/device.patcher.ts` to add your patches
2. Run:

```bash
deno task patch-devices
# or
cd scripts && deno run -A patch-devices.ts
```

### Duplicate Management Scripts

#### `scripts/duplicates/analyze-duplicates.ts` - Analysis Only

Analyzes database for potential duplicate devices without making changes.

**Usage**:

```bash
deno task analyze-duplicates
# or
cd scripts/duplicates && deno run -A analyze-duplicates.ts
```

#### `scripts/duplicates/merge-duplicate-devices.ts` - Merge Duplicates

Merges duplicate devices while preserving all user data.

**Usage**:

1. Edit the `MERGE_PAIRS` array in the script with device IDs to merge
2. Test with dry run:

```bash
cd scripts/duplicates && deno run -A merge-duplicate-devices.ts
```

3. Execute the merge:

```bash
cd scripts/duplicates && deno run -A merge-duplicate-devices.ts --execute
```

See
[scripts/duplicates/DUPLICATE_MANAGEMENT.md](scripts/duplicates/DUPLICATE_MANAGEMENT.md)
for detailed information about duplicate management.

## Project Structure

```
retro-ranker-data/
├── models/              # Device models and interfaces
├── enums/               # Enumerations (emulation systems, tiers, etc.)
├── services/            # Business logic (score calculator, ratings)
├── entities/            # Database entity definitions
├── pocketbase/          # Pocketbase service wrapper
├── scripts/             # All scripts and data pipeline logic
│   ├── parser/          # HTML parsing logic
│   ├── patcher/         # Manual device patching
│   ├── duplicates/      # Duplicate device management
│   ├── data/            # Data files
│   │   ├── files/       # Source HTML files (downloaded)
│   │   ├── results/     # Generated JSON files
│   │   └── images/      # Device images (JPG/WebP)
│   ├── refresh-all.ts   # Full pipeline entry point
│   ├── get-new-sources.ts
│   ├── generate-devices.ts
│   ├── generate-devices-core.ts
│   ├── sync-pocketbase.ts
│   └── patch-devices.ts
├── tracing/             # Logging/tracing utilities
├── deno.json            # Deno configuration
├── .env.example         # Environment variable template
└── README.md            # This file
```

## Usage Examples

### Running the Full Pipeline

To refresh all data from scratch:

```bash
deno task refresh-all
```

This will:

1. Download latest sources (if needed)
2. Parse devices
3. Optimize images
4. Sync to Pocketbase
5. Analyze for duplicates

### Running Individual Steps

If you only need to update specific parts:

**Download new sources**:

```bash
deno task sources
```

**Regenerate device JSON** (after editing source HTML or patching):

```bash
deno task generate-devices
```

**Sync to Pocketbase** (after generating JSON):

```bash
deno task sync-pocketbase
# or
cd scripts && deno run -A sync-pocketbase.ts
```

### Manual Device Patching Workflow

1. Generate device JSON:
   ```bash
   deno task generate-devices
   ```

2. Edit `scripts/patcher/device.patcher.ts` to add your patches:
   ```typescript
   const devicesToUpdate: Partial<Device>[] = [
     {
       id: "device-id",
       // your changes here
     },
   ];
   ```

3. Apply patches:
   ```bash
   deno task patch-devices
   ```

4. Sync to Pocketbase:
   ```bash
   deno task sync-pocketbase
   ```

## Directory Structure Details

- **`scripts/data/files/`**: Contains downloaded HTML source files
  (`Handhelds.html`, `OEM.html`) and resources folder
- **`scripts/data/results/`**: Contains generated JSON files (`handhelds.json`)
- **`scripts/data/images/`**: Contains device images in WebP format (optimized
  from JPG)
- **`scripts/parser/`**: HTML parsing logic (device parser, column mappings,
  helpers)
- **`scripts/patcher/`**: Device data patching logic
- **`scripts/duplicates/`**: Duplicate device analysis and merging tools

## Troubleshooting

### Script fails to connect to PocketBase

- Verify your `.env` file has correct credentials
- Ensure PocketBase is running and accessible
- Check network connectivity

### Image optimization fails

- Verify `optimizt` is installed: `optimizt --version`
- Check that `scripts/data/images/` directory exists
- Ensure you have write permissions

### Parsing errors

- Verify source HTML files exist in `scripts/data/files/`
- Check that HTML structure matches expected format
- Review console output for specific column mapping errors

### Duplicate analysis shows no results

- This is normal if your database is clean
- The script will show "✅ No potential duplicates found!"

## Development

### Code Organization

- **Models**: TypeScript interfaces for device data structures
- **Services**: Business logic for calculations and ratings
- **Scripts**: All data pipeline logic organized by functionality:
  - Entry point scripts at root level
  - `parser/` - HTML parsing logic
  - `patcher/` - Device patching logic
  - `duplicates/` - Duplicate management
  - `data/` - Source files and generated results

### Adding New Device Fields

1. Update the `Device` interface in `models/device.model.ts`
2. Update column mapping in `scripts/parser/device.parser.map.*.columns.ts`
3. Regenerate device JSON
4. Update Pocketbase schema if needed

## License

See LICENSE file in the parent retro-ranker repository.
