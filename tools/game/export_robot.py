import importlib.util
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent
source = root.parent / "blender" / "preview.py"
spec = importlib.util.spec_from_file_location("packed_preview", source)
animation = importlib.util.module_from_spec(spec)
spec.loader.exec_module(animation)

def encode(image, rise=0):
    center = animation.size // 2
    ground = int(animation.camera_top - rise + .5)
    return image.crop((center - 80, ground - 145, center + 80, ground + 15)).resize((64, 64), Image.Resampling.NEAREST)

def height_at(frame):
    # These are the jump's existing root-Y key poses, with its original easing.
    keys = [(1, 0), (7, 0), (9, 9), (14, 28), (18, 36), (22, 29), (26, 13), (29, 0), (34, 0)]
    for (a, low), (b, high) in zip(keys, keys[1:]):
        if a <= frame <= b:
            w = (frame - a) / (b - a)
            return low + (high - low) * w * w * (3 - 2 * w)
    return 0

clips = {c["key"]: c for c in animation.motion["clips"]}
atlas = Image.new("RGBA", (64 * 8, 64 * 4))
atlas.paste(encode(animation.render_frame(animation.motion["rest"])), (0, 0))
choices = {
    "run": list(range(1, 17, 2)),
    "jump": [9, 12, 15, 18, 21, 24, 27, 29],
    "hit": [2, 4, 6, 8],
    "crouch": [13],
    "raise_hands": [10, 14],
    "crouch_walk": list(range(1, 25, 3)),
}
slot = 1
for key, frames in choices.items():
    for frame in frames:
        sample = clips[key]["frames"][frame - 1]
        image = animation.render_frame(sample["world"], sample["flash"])
        atlas.paste(encode(image, height_at(frame) if key == "jump" else 0), ((slot % 8) * 64, (slot // 8) * 64))
        slot += 1
assert slot == 32
atlas.save(root.parents[1] / "level" / "assets" / "robot.png", optimize=True)
