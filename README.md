# arm-oci.github.io

GitHub Pages website for the [ARM-oci](https://github.com/ARM-oci) organization.

- **Live site:** https://arm-oci.github.io
- **Image monorepo:** https://github.com/ARM-oci/arm-oci

## Automatic Catalog Sync

The image index is driven by [`images.json`](images.json), which is kept in sync with [`ARM-oci/arm-oci`](https://github.com/ARM-oci/arm-oci) via [`.github/workflows/sync-catalog.yml`](.github/workflows/sync-catalog.yml):

1. **Instant trigger:** When `projects/**` or `README.md` changes on `ARM-oci/arm-oci:main`, `sync-website.yml` dispatches a `monorepo-updated` event to this repository (requires org/repo secret `WEBSITE_DISPATCH_TOKEN` with `Contents: Read & Write` on `ARM-oci/arm-oci.github.io`).
2. **Scheduled fallback:** Even without `WEBSITE_DISPATCH_TOKEN`, `sync-catalog.yml` runs every 6 hours (and supports manual `workflow_dispatch`) using the built-in `GITHUB_TOKEN`.
3. **Version accuracy:** [`scripts/sync_images.py`](scripts/sync_images.py) reads live versions directly from `projects/<name>/Dockerfile` (`ARG VERSION=`) or `config.yaml`, merges upstream metadata from `ARM-oci/arm-oci/README.md`, and preserves curated descriptions/categories in `images.json`.

## Local Preview & Sync Testing

```bash
# Re-sync images.json from a local checkout of ARM-oci/arm-oci
python3 scripts/sync_images.py --monorepo ../arm-oci --output images.json

# Serve the site locally (required for fetch("images.json"))
python3 -m http.server 8080
```
