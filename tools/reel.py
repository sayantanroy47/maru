"""Turn recorded frames into one of the README's animations.

    python tools/reel.py <frames-dir> <out> [--still N] [--quality Q]
                         [--width W] [--frames N] [--frame-ms MS]

    python tools/reel.py .frames/banner media/banner --still 60
    python tools/reel.py .frames/feelings media/feelings --still 110 --width 1280 --quality 60 --frames 210

Frames come from tools/reel.mjs. Writes <out>.webp (the loop, animated) and
<out>.png (one frame, still, shown when motion is reduced). --width scales the
frames down (a busy reel is much smaller at 1280 than at 1600); --frames uses
only the first N. Needs Pillow with WebP support.
"""

import argparse
from pathlib import Path

from PIL import Image


def main() -> None:
    parser = argparse.ArgumentParser(description="Encode recorded frames as an animated WebP and a still PNG.")
    parser.add_argument("frames_dir", type=Path)
    parser.add_argument("out", type=Path, help="output path without extension, e.g. media/perch")
    parser.add_argument("--still", type=int, default=0, help="frame number for the still")
    parser.add_argument("--quality", type=int, default=75)
    parser.add_argument("--width", type=int, default=0, help="scale frames down to this width")
    parser.add_argument("--frames", type=int, default=0, help="use only the first N frames")
    parser.add_argument("--frame-ms", type=int, default=40)
    args = parser.parse_args()

    paths = sorted(args.frames_dir.glob("frame-*.png"))
    if args.frames:
        paths = paths[: args.frames]
    if not paths:
        raise SystemExit(f"No frames in {args.frames_dir}")
    frames = [Image.open(path).convert("RGB") for path in paths]
    if args.width and frames[0].width > args.width:
        height = round(frames[0].height * args.width / frames[0].width)
        frames = [frame.resize((args.width, height), Image.LANCZOS) for frame in frames]
    args.out.parent.mkdir(parents=True, exist_ok=True)

    webp = args.out.with_suffix(".webp")
    frames[0].save(
        webp,
        save_all=True,
        append_images=frames[1:],
        duration=args.frame_ms,
        loop=0,
        quality=args.quality,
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
    still = args.out.with_suffix(".png")
    frames[min(args.still, len(frames) - 1)].save(still, optimize=True)
    for path in (webp, still):
        print(f"{path}  {path.stat().st_size / 1_000_000:.2f} MB")


if __name__ == "__main__":
    main()
