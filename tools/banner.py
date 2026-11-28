"""Turn the frames tools/banner.mjs recorded into the README banner.

    python tools/banner.py <frames-dir> [out-dir] [still-frame] [quality]

Writes banner.webp (the loop, animated) and banner.png (one frame, still)
into out-dir, media/ by default. Needs Pillow with WebP support.
"""

import sys
from pathlib import Path

from PIL import Image

FRAME_MS = 40


def main() -> None:
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    frames_dir = Path(sys.argv[1])
    out_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("media")
    still_at = int(sys.argv[3]) if len(sys.argv) > 3 else 45
    quality = int(sys.argv[4]) if len(sys.argv) > 4 else 75
    paths = sorted(frames_dir.glob("frame-*.png"))
    if not paths:
        print(f"No frames in {frames_dir}")
        sys.exit(1)
    out_dir.mkdir(parents=True, exist_ok=True)
    frames = [Image.open(path).convert("RGB") for path in paths]

    webp = out_dir / "banner.webp"
    frames[0].save(
        webp,
        save_all=True,
        append_images=frames[1:],
        duration=FRAME_MS,
        loop=0,
        quality=quality,
        method=4,
        allow_mixed=True,
        # Pillow puts a whole key frame at least every five frames unless told
        # otherwise. Little changes from one frame to the next here, so one
        # key frame for the whole loop keeps the file about a third smaller.
        kmin=len(frames) + 1,
        kmax=len(frames) + 2,
    )
    still = out_dir / "banner.png"
    frames[min(still_at, len(frames) - 1)].save(still, optimize=True)
    for path in (webp, still):
        print(f"{path}  {path.stat().st_size / 1_000_000:.2f} MB")


if __name__ == "__main__":
    main()
