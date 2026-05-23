# Dashboard Data Caching

The public site should load current W&B-derived training metrics, evaluation
metrics, and evaluation image/result views without requiring visitors to access
W&B.

## Files

- `current.json` is the only volatile entry point. The browser fetches it with
  `cache: "no-store"` and a cache-busting query string.
- `snapshots/YYYY-MM-DD/evaluations.json` stores the leaderboard, evaluation
  metrics, training metrics, and run metadata for one dashboard export day.
- `snapshots/YYYY-MM-DD/datasets/<dataset>/evaluation_examples.json` stores the
  per-image evaluation browser data for one dataset on that same day.
- `../eval-images/snapshots/YYYY-MM-DD/<dataset>/...` stores the images
  referenced by that dataset's evaluation snapshot.

## Policy

Old snapshots are treated as immutable. Once a day is no longer the current
dashboard day, its JSON and images may be cached by browsers, GitHub Pages, and
CDNs.

The current day may be regenerated more than once. `current.json` points to the
active date and dataset-specific files, and includes `generated_at`; the
frontend appends that value to current JSON requests so a new dashboard export
gets a new URL. Images are cached by stable date-and-dataset paths because
dataset images are assumed not to change.

Keep heavy image/result example data split by dataset. Adding or removing
datasets should update the current daily manifest without requiring one large
cross-dataset example file.

If image redistribution is not allowed for a dataset, set
`evaluation_images.copy_source_images: false` in `site/data/site.yaml` before
running `python3 main.py dashboard`. The exported examples will keep the W&B
evaluation metrics, nodes, boxes, and relation overlays, but `image_url` will be
empty and the frontend will show a neutral placeholder under the unchanged
overlay.

## Provenance

Do not hand-write benchmark, training, evaluation, or image/result example data.
`python3 main.py dashboard` should produce snapshots from the local
`results/wandb_evaluations` bundles created by W&B evaluations, including their
verified metrics, verified predictions, source images, and training histories.
If a file is not derived from W&B evaluation output or curated site metadata, it
should not appear as benchmark data on the site.
