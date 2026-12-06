from pathlib import Path
from math import hypot

from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent
SIZE = 56
ink = "#172032"
deep = "#232f42"
joint = "#35485a"
steel = "#4e6875"
cloth = "#70838a"
edge = "#a1afa4"
cream = "#c8cdb6"
rust = "#934e3c"
orange = "#dc9554"
lamp = "#f1c783"
skin_shadow = "#9d6352"
skin = "#cc9876"
skin_light = "#efbc91"
visor = "#e6d197"

walks = [
    (-9, 0, 9, 0, 0), (-4, 0, 6, 3, 1), (1, 0, 1, 5, 0),
    (9, 0, -9, 0, 0), (6, 3, -4, 0, 1), (1, 5, 1, 0, 0),
]


def frame(pose, step=None):
    art = Image.new("RGBA", (SIZE, SIZE))
    d = ImageDraw.Draw(art)
    far_x, far_up, near_x, near_up, bounce = step or (-6, 0, 5, 0, 0)
    aim = pose in {"aim", "fire", "recover"}
    stagger = pose == "hit"
    slide = -2 if stagger or pose == "fire" else 0
    if aim:
        far_x, near_x = -6, 7

    def rect(x, y, w, h, color):
        d.rectangle((x, y, x+w-1, y+h-1), fill=color)

    def poly(color, *points):
        d.polygon(points, fill=color)

    def segment(a, b, width, color):
        vx, vy = b[0]-a[0], b[1]-a[1]
        length = max(1, hypot(vx, vy))
        dx, dy = -vy/length*width/2, vx/length*width/2
        d.polygon([(round(a[0]+dx), round(a[1]+dy)), (round(b[0]+dx), round(b[1]+dy)),
                   (round(b[0]-dx), round(b[1]-dy)), (round(a[0]-dx), round(a[1]-dy))], fill=color)

    def leg(hip, stride, lift, near):
        end = (22 + stride, 46 - lift)
        knee = (round((hip[0]+end[0])*.5+2+lift*.6), 39-lift//2)
        segment(hip, knee, 8, ink)
        segment(knee, end, 7, ink)
        segment(hip, knee, 6, cloth if near else joint)
        segment(knee, end, 5, steel if near else deep)
        rect(knee[0]-2, knee[1]-1, 4, 3, edge if near else steel)
        x, y = end[0], end[1]
        poly(ink, (x-4,y-2), (x+2,y-2), (x+2,y), (x+6,y+1), (x+6,y+3), (x-4,y+3))
        poly(joint if near else deep, (x-3,y-1), (x+1,y-1), (x+2,y+1), (x+5,y+1), (x+5,y+2), (x-3,y+2))
        rect(x+2,y+1,3,1,steel if near else joint)

    leg((18+slide,31+bounce), far_x, far_up, False)
    # Back shoulder and forearm visible on the far side of the weapon.
    elbow_x, elbow_y = ((25, 22) if aim else (22, 30))
    wrist_x, wrist_y = ((34, 14) if aim else (32, 31))
    segment((18,20+bounce), (elbow_x,elbow_y+bounce), 8, ink)
    segment((elbow_x,elbow_y+bounce), (wrist_x,wrist_y+bounce), 6, ink)
    segment((18,20+bounce), (elbow_x,elbow_y+bounce), 6, joint)
    segment((elbow_x,elbow_y+bounce), (wrist_x,wrist_y+bounce), 4, steel)
    leg((23+slide,31+bounce), near_x, near_up, True)

    def shape(shade, *pairs):
        poly(shade, *((x+slide,y+bounce) for x,y in pairs))

    # The coat has a high collar, a warm shoulder plate, and a patched belt.
    shape(ink,(14,21),(17,17),(24,18),(28,21),(30,25),(29,29),(26,34),(17,35),(13,32),(13,25))
    shape(joint,(14,23),(18,19),(24,19),(28,23),(28,28),(25,33),(16,33),(14,31))
    shape(steel,(16,22),(20,20),(25,21),(27,23),(27,29),(24,31),(16,30))
    shape(cloth,(18,21),(24,21),(26,23),(26,27),(22,28),(17,27),(16,24))
    shape(edge,(19,21),(23,21),(25,23),(21,23),(18,22))
    shape(deep,(15,29),(21,30),(26,29),(25,32),(17,32))
    rect(19+slide,30+bounce,4,2,rust)
    rect(20+slide,30+bounce,2,1,lamp)
    rect(15+slide,25+bounce,2,3,orange)
    rect(14+slide,25+bounce,1,2,rust)

    # Open helmet, a human nose and jaw, and raised industrial goggles.
    shape(ink,(16,7),(24,6),(27,8),(28,10),(30,11),(30,14),(31,16),(29,17),
          (29,20),(26,21),(21,21),(18,19),(16,16),(14,15),(14,10))
    shape(skin_shadow,(19,11),(25,10),(28,12),(28,15),(30,16),(28,17),(28,19),(23,20),(20,18),(18,15))
    shape(skin,(20,12),(26,11),(28,13),(28,15),(29,16),(27,17),(27,18),(23,18),(21,16))
    rect(26+slide,15+bounce,3,1,skin_light)
    rect(24+slide,17+bounce,4,1,deep)
    rect(24+slide,18+bounce,2,1,skin)
    shape(deep,(16,9),(19,7),(25,7),(27,9),(28,11),(26,12),(21,12),(19,15),(16,15),(15,13))
    shape(edge,(18,8),(24,8),(26,9),(27,10),(23,11),(18,11),(16,12),(17,10))
    shape(cloth,(17,11),(22,10),(28,10),(29,11),(27,12),(22,12),(20,14),(17,14))
    rect(19+slide,10+bounce,3,2,rust)
    rect(19+slide,10+bounce,2,1,orange)
    rect(23+slide,12+bounce,6,2,deep)
    rect(24+slide,12+bounce,4,1,visor)
    rect(26+slide,13+bounce,2,1,ink)
    rect(18+slide,14+bounce,2,4,deep)
    rect(18+slide,15+bounce,1,2,steel)

    # Chunky long gun silhouette, with a warm stock and a cool metal barrel.
    weapon_x = slide if aim else 1
    weapon_y = bounce + (-6 if aim else 6)
    def gun(shade, *pairs):
        poly(shade, *((x+weapon_x,y+weapon_y) for x,y in pairs))

    gun(ink,(16,19),(20,17),(23,17),(24,16),(45,16),(47,17),(47,21),(43,21),(42,22),
        (29,22),(27,24),(23,24),(22,22),(17,24),(15,23))
    gun(rust,(17,20),(21,18),(24,18),(24,21),(21,21),(17,23),(16,22))
    gun(orange,(17,20),(21,18),(23,18),(22,19),(19,20),(17,21))
    gun(joint,(24,17),(46,17),(46,20),(41,20),(40,21),(28,21),(27,22),(24,22))
    gun(steel,(25,17),(45,17),(45,18),(26,18))
    gun(edge,(29,17),(43,17),(43,17),(29,17))
    gun(rust,(31,19),(38,19),(38,20),(32,20))
    rect(44+weapon_x,18+weapon_y,2,2,deep)

    # Near arm partially overlaps the stock, with visible cuff and fingers.
    elbow = (20+slide,26+bounce)
    hand = ((28+slide,14+bounce) if aim else (27+slide,27+bounce))
    segment((17+slide,21+bounce), elbow, 8, ink)
    segment(elbow, hand, 7, ink)
    segment((17+slide,21+bounce), elbow, 6, cloth)
    segment(elbow, hand, 5, steel)
    rect(15+slide,20+bounce,5,3,rust)
    rect(16+slide,20+bounce,4,1,lamp)
    rect(hand[0]-1,hand[1]-1,4,3,skin_shadow)
    rect(hand[0],hand[1]-1,3,1,skin_light)

    if pose == "fire":
        gun("#ac5e44",(46,17),(51,15),(55,18),(52,21),(48,20))
        gun(orange,(46,17),(50,16),(54,18),(51,19),(46,20))
        gun("#ffe7a9",(46,18),(51,17),(52,18),(50,19),(46,19))
    if stagger:
        pixels = art.load()
        for y in range(SIZE):
            for x in range(SIZE):
                red, green, blue, alpha = pixels[x,y]
                if alpha:
                    pixels[x,y] = (round(red*.48+255*.52), round(green*.53+196*.47),
                                   round(blue*.67+122*.33), alpha)
    return art


frames = [frame("walk", pose) for pose in walks]
frames.extend(frame(name) for name in ("aim", "fire", "recover", "hit"))
fallen = frame("recover")
cropped = fallen.crop(fallen.getbbox())
flattened = cropped.transpose(Image.Transpose.ROTATE_90)
down = Image.new("RGBA", (SIZE,SIZE))
down.alpha_composite(flattened, (3, 49-flattened.height))
frames.append(down)
atlas = Image.new("RGBA", (6*SIZE,2*SIZE))
for index, art in enumerate(frames):
    atlas.paste(art, (index%6*SIZE, index//6*SIZE))
atlas.save(root.parents[1]/"level"/"assets"/"guard.png", optimize=True)
atlas.resize((atlas.width*2,atlas.height*2), Image.Resampling.NEAREST).save(root/"qa-guard.png")
