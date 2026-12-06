import json
from io import BytesIO
from pathlib import Path
from xml.etree.ElementTree import fromstring
from zipfile import ZipFile

from PIL import Image, ImageChops, ImageDraw

work = Path(__file__).resolve().parent
tiles = work / "tiles"
tiles.mkdir(exist_ok=True)
project = work.parents[1] / "robot-concept-layers.ora"
parts = [
    "antenna", "head", "hand_near", "forearm_near", "arm_near", "pack", "neck", "torso",
    "arm_far", "hand_far", "forearm_far", "pelvis", "thigh_near", "thigh_far",
    "foot_near", "foot_far", "shin_near", "shin_far",
]
archive_layers = []
with ZipFile(project) as archive:
    stack = fromstring(archive.read("stack.xml")).find("stack")
    visible = [layer for layer in stack if layer.get("visibility") == "visible"]
    assert len(visible) == len(parts)
    sprite = Image.open(BytesIO(archive.read("mergedimage.png"))).convert("RGBA")
    for order, (part, layer) in enumerate(zip(parts, visible)):
        x, y = int(layer.get("x")), int(layer.get("y"))
        tile = Image.open(BytesIO(archive.read(layer.get("src")))).convert("RGBA")
        tile.save(tiles / f"{part}.png")
        archive_layers.append({"name": part, "bone": part, "x": x, "y": y, "z": (len(parts) - order) * 0.2,
                               "width": tile.width, "height": tile.height})

# These backing plates and joint collars fill the occluded areas as parts separate.
# Every pixel is hidden under the approved sprite in the resting pose.
opaque = sprite.getchannel("A").point(lambda value: 255 if value >= 128 else 0)
ink = "#11192c"
shadow = "#2c3a51"
steel = "#4b5f7b"
base = "#899fb8"
shell = "#d5c7ac"
light = "#eee1c8"

backing = {
    "torso": (7, [
        (ink, [(42, 48), (52, 46), (66, 50), (66, 57), (63, 65), (58, 69), (44, 67), (37, 61), (37, 53)]),
        (shadow, [(43, 50), (54, 48), (63, 51), (64, 57), (60, 63), (54, 67), (46, 65), (39, 60), (39, 54)]),
        (base, [(43, 50), (55, 50), (63, 52), (62, 57), (58, 61), (48, 62), (41, 59), (41, 54)]),
        (light, [(44, 51), (55, 51), (62, 53), (61, 57), (58, 60), (51, 60), (45, 58), (42, 55)]),
        (steel, [(40, 55), (43, 54), (47, 56), (47, 61), (44, 63), (40, 60)]),
    ]),
    "pelvis": (11, [
        (ink, [(43, 71), (55, 71), (62, 74), (62, 81), (58, 84), (48, 84), (42, 80)]),
        (shadow, [(45, 73), (55, 72), (60, 75), (60, 80), (55, 83), (46, 81), (43, 78)]),
        (base, [(48, 75), (58, 75), (58, 79), (55, 81), (49, 80)]),
    ]),
    "arm_near": (4, [(ink, [(37, 47), (42, 47), (47, 50), (47, 55), (44, 59), (38, 59), (34, 55), (34, 50)]),
                      (steel, [(37, 49), (43, 49), (45, 51), (45, 55), (42, 57), (38, 57), (36, 55), (36, 51)]),
                      (base, [(38, 50), (42, 50), (44, 52), (43, 54), (40, 55), (37, 53)])]),
    "arm_far": (8, [(ink, [(62, 51), (67, 51), (69, 55), (68, 65), (64, 69), (60, 65), (59, 56)]),
                     (steel, [(63, 53), (66, 53), (67, 56), (66, 64), (64, 66), (62, 63), (62, 55)])]),
    "neck": (6, [(ink, [(44, 44), (55, 43), (59, 47), (57, 52), (47, 51), (44, 49)]),
                  (steel, [(48, 45), (55, 45), (57, 47), (55, 50), (48, 48)])]),
}

collars = [
    ("forearm_near", 3, 30, 66.5, 4, 4), ("hand_near", 2, 28, 81, 3, 3),
    ("forearm_far", 10, 62, 68, 3.5, 4), ("hand_far", 9, 68, 80.5, 3.5, 3),
    ("thigh_near", 12, 44, 78.5, 5, 4), ("shin_near", 16, 42, 95, 4.5, 4),
    ("foot_near", 14, 35, 113, 4, 4), ("thigh_far", 13, 58, 80, 4, 4),
    ("shin_far", 17, 63, 95, 4.5, 4), ("foot_far", 15, 61, 113.5, 4, 4),
]


def add_backing(bone, order, canvas):
    canvas.putalpha(ImageChops.multiply(canvas.getchannel("A"), opaque))
    bounds = canvas.getbbox()
    if bounds is None:
        return
    name = bone + "_mechanism"
    cropped = canvas.crop(bounds)
    cropped.save(tiles / f"{name}.png")
    archive_layers.append({"name": name, "bone": bone, "x": bounds[0], "y": bounds[1],
                           "z": (len(parts) - order) * .2 - .055,
                           "width": cropped.width, "height": cropped.height})


for bone, (order, polygons) in backing.items():
    art = Image.new("RGBA", sprite.size)
    draw = ImageDraw.Draw(art)
    for shade, points in polygons:
        draw.polygon(points, fill=shade)
    add_backing(bone, order, art)

for bone, order, x, y, radius_x, radius_y in collars:
    art = Image.new("RGBA", sprite.size)
    draw = ImageDraw.Draw(art)
    draw.ellipse((x-radius_x, y-radius_y, x+radius_x, y+radius_y), fill=ink)
    draw.ellipse((x-radius_x+1, y-radius_y+1, x+radius_x-1, y+radius_y-1), fill=shadow)
    draw.line((x-radius_x+2, y-1, x+radius_x-2, y-1), fill=steel)
    add_backing(bone, order, art)

(work / "tiles.json").write_text(json.dumps(archive_layers, indent=2))
