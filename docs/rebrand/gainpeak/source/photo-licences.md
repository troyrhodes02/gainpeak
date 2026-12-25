# GainPeak — Photo Asset Provenance

Asset record: LIC-001  
Recorded: December 16, 2026

## Source photographs

| Filename | Subject | Origin | Generation tool | Approximate generation date |
|---|---|---|---|---|
| `photo-boundary-master.jpg` | Quiet strength-training floor | AI-generated | OpenAI image generation in ChatGPT | December 2026 |
| `photo-effort-master.jpg` | Lifter exerting effort with a loaded barbell | AI-generated | OpenAI image generation in ChatGPT | December 2026 |
| `photo-closing-master.jpg` | Quiet end-of-session training-floor detail | AI-generated | OpenAI image generation in ChatGPT | December 2026 |

## Delivered files and measured properties

Recorded by Claude Code on 2026-12-16, when the masters were renamed and committed (GainPeak 2.0 E0). The renames changed no bytes (SHA-256 prefixes below were taken before and after).

| Canonical filename | Original download filename | Measured | SHA-256 (first 16) |
|---|---|---|---|
| `photo-boundary-master.jpg` | `Moody Industrial Strength Gym.jpeg` | JPEG (baseline, 4:4:4), **1672 × 941**, 3 channels, no alpha, no embedded ICC profile (untagged; treated as sRGB), no EXIF/XMP/C2PA | `b76cfdc5540bd986` |
| `photo-effort-master.jpg` | `Powerful Back Squat in Dramatic Gym Lighting.jpeg` | JPEG (baseline, 4:4:4), **1672 × 941**, as above | `7a2d11f02845ad93` |
| `photo-closing-master.jpg` | `Moody Gym Gear in Dramatic Light.jpeg` | JPEG (baseline, 4:4:4), **1672 × 941**, as above | `5bd3d5945f8018ab` |

**Resolution finding.** The delivered files are 1672 × 941 (about 16:9), **not** the 3840 × 2160 the brief required. They are not 4K, and nothing here supports a claim of native 4K generation. Derived web images are therefore made at no more than the source resolution (never upscaled); see `docs/pitches/overload-2-0/o2-e-gainpeak/spec.md`. Higher-resolution masters can replace these files under the same names, and the derivation script reruns.

**Content check (by eye, at 100%).** No watermark, logo or readable brand name. The effort photo's lifting belt and the nearest plate carry faint embossed generated pseudo-lettering that is not legible as a word; under the band's dark scrim it is not readable. Equipment and anatomy are plausible.

## Derived web files and where they are used

Derived on 2026-12-16 (GainPeak 2.0 E7) by `npm run brand:photos` (`scripts/brand/derive-photos.mjs`), which reads only the three committed masters above and never writes them. `npm run brand:photos -- --check` re-derives in memory and verifies the committed files byte for byte. Every output is WebP at quality 82, sRGB, opaque, with no EXIF, XMP, ICC or C2PA chunk, and **never larger than its master** (no upscaling; spec RD-E-30). No darkening is baked in: the bands' scrims are CSS (`apps/web/src/lib/marketing/photo-bands.ts`).

| Master | Derived file (`apps/web/public/landing/`) | Size | Crop | Used on the landing (`/`) |
|---|---|---|---|---|
| `photo-effort-master.jpg` | `band-effort-wide.webp` | 1672 × 941 | whole frame | The effort band between "The call" and "Every set" ("The work is yours."), 768 px and up |
| | `band-effort-tall.webp` | 627 × 941 | x 870 to 1497: the lifter, head to shoes | The same band under 768 px |
| `photo-boundary-master.jpg` | `band-boundary-wide.webp` | 1672 × 941 | whole frame | Behind "What GainPeak won't do", 768 px and up |
| | `band-boundary-tall.webp` | 627 × 941 | x 1000 to 1627: the near rack, loaded bar, bench and platform | The same band under 768 px |
| `photo-closing-master.jpg` | `band-closing-wide.webp` | 1672 × 941 | whole frame | Behind the closing call to action ("Log the work. Get the call."), 768 px and up |
| | `band-closing-tall.webp` | 627 × 941 | x 935 to 1562: the belt, chalk bowl, plate and towel | The same band under 768 px |

The images are decorative (`alt=""`) and appear nowhere else: not in the hero, not beside a feature, not in the app, the progress cards or the social image. The effort photo's faint pseudo-lettering on the belt and plate sits under the band's scrim and is not legible at any width.

## Source and reference material

The photographs were generated for GainPeak using written creative briefs derived from the project's brand discussions and rebrand audit. No third-party source photographs were identified as inputs in those briefs. The intended compositions are right-weighted, with negative space for website copy. No identifiable real individuals, third-party trademarks, readable branding, or watermarks were intentionally requested. The final local files should be inspected to confirm their contents.

## Processing and technical requirements

The project owner reports that the final 4K JPEGs have been downloaded and placed in the project root. The exact conversion and enlargement workflow and native generation dimensions have not been independently verified. The delivered local files should not be described as natively generated in 4K without supporting evidence.

Claude Code should verify each local master is a valid JPEG, at least 3840 × 2160 pixels, 16:9, sRGB, and opaque before deriving responsive WebP assets. Preserve the source masters and apply website text overlays through CSS.

## Rights and limitations

These are AI-generated illustrations presented in a photographic style, not documentary photographs of actual GainPeak customers or facilities. No model releases, property releases, third-party licences, exclusive ownership guarantees, or legal clearance documents have been obtained or verified. No such permissions are implied by this record. Potential resemblance to existing people, brands, equipment designs, or other protected material has not been independently cleared. Applicable OpenAI terms and relevant law govern use; this provenance record is not a legal opinion or a licence grant.
