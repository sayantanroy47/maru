"""Turn recorded frames into one of the README's animations.

    python tools/reel.py <frames-dir> <out> [still-frame] [quality] [frame-ms]

    python tools/reel.py .frames/banner media/banner 45
    python tools/reel.py .frames/perch media/perch 120

Frames come from tools/banner.mjs or tools/reel.mjs. Writes <out>.webp (the
loop, animated) and <out>.png (one frame, still, shown when motion is
reduced). Needs Pillow with WebP support.
"""

import sys
from pathlib import Path

from PIL import Image

FRAME_MS = 40


def main() -> None:
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(2)
    frames_dir = Path(sys.argv[1])
    out = Path(sys.argv[2])
    still_at = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    quality = int(sys.argv[4]) if len(sys.argv) > 4 else 75
    frame_ms = int(sys.argv[5]) if len(sys.argv) > 5 else FRAME_MS
    paths = sorted(frames_dir.glob("frame-*.png"))
    if not paths:
        print(f"No frames in {frames_dir}")
        sys.exit(1)
    out.parent.mkdir(parents=True, exist_ok=True)
    frames = [Image.open(path).convert("RGB") for path in paths]

    webp = out.with_suffix(".webp")
    frames[0].save(
        webp,
        save_all=True,
        append_images=frames[1:],
        duration=frame_ms,
        loop=0,
        quality=quality,
        method=4,
        allow_mixed=True,
        # Pillow puts a whole key frame at least every five frames unless told
        # otherwise. Little changes from one frame to the next here, so key
        # frames far apart keep the file much smaller; but with none at all
        # the small errors of each lossy frame pile up into ghosts of earlier
        # frames over a long loop. One about every two seconds holds them off.
        kmin=40,
        kmax=50,
    )
    still = out.with_suffix(".png")
    frames[min(still_at, len(frames) - 1)].save(still, optimize=True)
    for path in (webp, still):
        print(f"{path}  {path.stat().st_size / 1_000_000:.2f} MB")


if __name__ == "__main__":
    main()
