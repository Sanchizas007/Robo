import json
from argparse import ArgumentParser
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

here = Path(__file__).resolve().parent
parser = ArgumentParser()
parser.add_argument("--export", type=Path)
args = parser.parse_args()
motion = json.loads((here / "motion.json").read_text())
tiles = sorted(json.loads((here / "tiles.json").read_text()), key=lambda tile: tile["z"])
size = motion["canvas"]
output_size = (size, size)
camera_left = -size / 2
camera_top = motion["camera_y"] + size / 2

images = {}
for tile in tiles:
    im = Image.open(here / "tiles" / f"{tile['name']}.png").convert("RGBA")
    im.putalpha(im.getchannel("A").point(lambda alpha: 255 if alpha >= 128 else 0))
    images[tile["name"]] = im


def render_frame(matrices, flash=0):
    output = Image.new("RGBA", output_size)
    for tile in tiles:
        name = tile["name"]
        a, b, tx, c, d, ty = matrices[name]
        source_x = tile["x"] - motion["center"]
        source_y = motion["ground"] - tile["y"]
        x = a * source_x + b * source_y + tx - camera_left
        y = camera_top - (c * source_x + d * source_y + ty)
        det = a * d - b * c
        inverse = (d / det, b / det, -(d * x + b * y) / det,
                   c / det, a / det, -(c * x + a * y) / det)
        image = images[name]
        if flash > 0:
            warm = Image.new("RGBA", image.size, (255, 184, 144, 255))
            color = Image.blend(image, warm, flash)
            color.putalpha(image.getchannel("A"))
            image = color
        transformed = image.transform(output_size, Image.Transform.AFFINE, inverse,
                                      resample=Image.Resampling.NEAREST)
        output.alpha_composite(transformed)
    if output.getbbox() is None:
        raise ValueError("Rendered an empty pose")
    return output


def with_grid(image, size, ground_y):
    preview = Image.new("RGBA", image.size, "#172335")
    draw = ImageDraw.Draw(preview)
    for x in range(0, size, 8):
        for y in range(0, size, 8):
            if (x // 8 + y // 8) % 2:
                draw.rectangle((x, y, x + 7, y + 7), fill="#1b293d")
    draw.line((0, ground_y, size, ground_y), fill="#395269")
    preview.alpha_composite(image)
    return preview.convert("RGB")


if args.export:
    args.export.mkdir(exist_ok=True, parents=True)
ground_y = int(camera_top)
all_frames = {}
for clip in motion["clips"]:
    key = clip["key"]
    frames = [render_frame(sample["world"], sample["flash"]) for sample in clip["frames"]]
    assert all(0 < f.getbbox()[0] and f.getbbox()[2] < size for f in frames)
    assert all(0 < f.getbbox()[1] and f.getbbox()[3] < size for f in frames)
    assert len(set(f.tobytes() for f in frames)) > len(frames) // 4
    all_frames[key] = frames
    if args.export:
        duration = [round((frame+1)*1000/motion["fps"]) - round(frame*1000/motion["fps"])
                    for frame in range(len(frames))]
        if clip["loop"]:
            frames = frames[:-1]
            duration = duration[:-1]
        else:
            duration[-1] += 600
        images_for_web = [with_grid(frame, size, ground_y) for frame in frames]
        images_for_web[0].save(args.export / f"{key}.webp", save_all=True,
                               append_images=images_for_web[1:], duration=duration,
                               lossless=True, method=3, loop=0)
        images_for_web[clip["poster"] - 1].save(args.export / f"{key}-still.webp", lossless=True)

rest = render_frame(motion["rest"])
rest.save(here / "qa_rest.png")
try:
    font = ImageFont.truetype("DejaVuSans.ttf", 15)
except OSError:
    font = ImageFont.load_default(size=15)
sample_frames = {
    "run": (1, 3, 5, 7, 9, 11, 13, 15),
    "crouch": (1, 5, 9, 13, 18, 23, 26),
    "crouch_walk": (1, 4, 7, 10, 13, 16, 19, 22),
    "jump": (1, 5, 9, 14, 18, 23, 29, 34),
    "raise_hands": (1, 5, 10, 14, 19, 24, 29),
    "turn": (1, 4, 6, 7, 8, 10, 13, 16),
    "hit": (1, 2, 4, 6, 8, 11, 15, 18),
}
qa = Image.new("RGB", (8 * 116, len(motion["clips"]) * 211), "#101a27")
draw = ImageDraw.Draw(qa)
for row, clip in enumerate(motion["clips"]):
    y = row * 211
    draw.text((8, y + 2), clip["label"], font=font, fill="white")
    for column, frame in enumerate(sample_frames[clip["key"]]):
        canvas = with_grid(all_frames[clip["key"]][frame - 1], size, ground_y)
        qa.paste(canvas.crop((38, 2, 154, 192)), (column * 116, y + 21))
qa.save(here / "qa_contact_sheet.png")
