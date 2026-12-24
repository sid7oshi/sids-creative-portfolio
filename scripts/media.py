"""Turns the full films into what the site loads: a 5-second silent loop, one poster and three stills per film.

    python3 scripts/media.py <folder with the source videos> [film ids...]

Needs ffmpeg and cwebp. Sources are not in the repo (they are ~200 MB); each is named <youtube id>.mp4.
"""
import json, pathlib, subprocess, sys, tempfile
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1]).resolve()
ONLY = set(sys.argv[2:])
CUT = 1.7
SIZE = {"wide": (768, 432), "tall": (432, 768)}

def run(*a): subprocess.run([str(x) for x in a], check=True, stdin=subprocess.DEVNULL)
def ff(*a): run("ffmpeg", "-v", "error", "-y", *a)

for film in json.loads((ROOT / "src/data/films.json").read_text()):
    if ONLY and film["id"] not in ONLY: continue
    w, h = SIZE[film["shape"]]
    pre = []
    if film.get("rotate"): pre.append("transpose=%s" % film.get("transpose", 2))
    if film.get("crop"): pre.append("crop=" + film["crop"])
    fit = ",".join(pre + [f"scale={w}:{h}:force_original_aspect_ratio=increase:flags=lanczos", f"crop={w}:{h}", "setsar=1"])
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp); parts = []
        for i in range(3):
            part = tmp / f"{i}.mp4"
            if "photos" in film: inp = ["-loop", "1", "-t", CUT, "-i", SRC / film["photos"][i]]
            else: inp = ["-ss", film["cuts"][i], "-t", CUT, "-i", SRC / f"{film['yt']}.mp4"]
            ff(*inp, "-an", "-vf", fit + ",fps=24,format=yuv420p", "-c:v", "libx264", "-crf", "12", part)
            parts.append(part)
            png = tmp / f"{i}.png"
            ff("-ss", "0.7", "-i", part, "-frames:v", "1", png)
            sw = 320 if film["shape"] == "wide" else 200
            run("cwebp", "-quiet", "-q", "62", "-resize", sw, "0", png, "-o", ROOT / f"public/stills/{film['id']}-{i}.webp")
            if i == 0: run("cwebp", "-quiet", "-q", "74", png, "-o", ROOT / f"public/posters/{film['id']}.webp")
        (tmp / "l.txt").write_text("".join(f"file '{p}'\n" for p in parts))
        ff("-f", "concat", "-safe", "0", "-i", tmp / "l.txt", "-c:v", "libx264", "-preset", "veryslow", "-crf", "29",
           "-profile:v", "high", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", ROOT / f"public/clips/{film['id']}.mp4")
    print(film["id"], round((ROOT / f"public/clips/{film['id']}.mp4").stat().st_size / 1024), "KB")
