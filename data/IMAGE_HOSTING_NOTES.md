# Image Hosting Notes

These notes are for deciding which cached evaluation images should be public on
the GitHub Pages site. They are not legal advice.

Public availability, download access, or a Hugging Face account requirement is
not the same as permission to redistribute images. For the site, keep dataset
citations and license links visible, and avoid implying ownership of the source
images.

## Current Datasets

- VG150: derived from Visual Genome. The Visual Genome download page links to
  CC BY 4.0, and the VG150 Hugging Face card says Visual Genome images and
  annotations are CC BY 4.0. Public hosting looks acceptable with attribution,
  license link, and change notices.
- IndoorVG: a curated Visual Genome split. The IndoorVG Hugging Face card marks
  the dataset as CC BY 4.0 and says the images and annotations are Visual
  Genome-derived. Public hosting looks acceptable with the same attribution
  policy as VG150.
- PSG: the reformatted PSG card says the benchmark inherits MIT, but PSG is
  based on COCO and Visual Genome images. Treat MIT as covering benchmark code
  or annotation packaging unless the source image license is verified for each
  image. COCO-sourced images can carry Flickr/source-image terms.
- Pascal-Part: the PASCAL-Part page provides annotations and points users to
  PASCAL VOC 2010 for the original images. Treat image redistribution as
  unconfirmed unless the VOC image terms are checked.
- HOIverse: the paper describes a synthetic dataset, but no local license file
  is present in this repo. Treat image redistribution as unconfirmed until the
  dataset card, repository, or paper license is checked.

## Practical Site Policy

Host cached example images only for datasets whose image redistribution terms are
confirmed. When in doubt, keep the metrics and graph data public but disable or
remove the cached images for that dataset until the license is clear.
