"""Copies/crops only the Minifantasy art the game needs into ../assets.
Source: /home/divraj/itch-assets/Krishna Palacio (originals are never modified).
Art by Krishna Palacio (Minifantasy), used under the packs' commercial licence."""
import glob, os
from PIL import Image
SRC = "/home/divraj/itch-assets/Krishna Palacio/"
OUT = os.path.join(os.path.dirname(__file__), "..", "assets")
def G(p):
    m = glob.glob(SRC + p)
    assert m, p
    return Image.open(m[0]).convert("RGBA")

# Character #9: brown skin, long black hair, magenta blouse, black trousers, brown shoes
NPC = "Characters/Minifantasy - A Myriad Of NPCs/Minifantasy_NPCs_Assets/Generic_NPCs/"
def girl(anim):
    layers = [f"_Characters/Human/*{anim}_Human_brownskin.png",
              f"Body/Trousers/*{anim}_Trousers_black.png",
              f"Body/Shoes/*{anim}_Shoes_brownleather.png",
              f"Body/Blouses/*{anim}_Blouse_magenta.png",
              f"Head/Hairstyles/Long/*{anim}_HumanHair_Long_black.png"]
    base = None
    for l in layers:
        im = G(NPC + anim + "/" + l)
        base = base or Image.new("RGBA", im.size)
        base.alpha_composite(im)
    return base
girl("Walk").save(f"{OUT}/girl_walk.png")
girl("Idle").save(f"{OUT}/girl_idle.png")

# Cottage (Towns II stucco sample, the tall one with a centred door)
st = "Towns and Buildings/Minifantasy - Towns II/Minifantasy_Towns2_Assets/Buildings/Stucco_Building/Outdoor/"
G(st + "Minifantasy_TownsIIStuccoBuildingSamples.png").crop((241, 16, 311, 105)).save(f"{OUT}/cottage.png")

# Foliage (Plants & Foliage, Forgotten Plains sheet)
pf = G("Environments - Nature/Minifantasy🌿Plants & Foliage/Minifantasy_Plants_&_Foliage_Assets/Plains_And_Forests/Forgotten_Plains.png")
for name, box in {"grass": (400, 176, 424, 200),
                  "bush_blue": (147, 48, 173, 64), "bush_purple": (250, 48, 278, 64),
                  "bush_pink": (355, 48, 381, 64), "bush_yellow": (459, 47, 485, 64),
                  "bush_green": (43, 49, 69, 64),
                  "tree_s": (306, 152, 340, 186), "tree_m": (243, 144, 297, 190)}.items():
    pf.crop(box).save(f"{OUT}/{name}.png")

# Heart emote + speech bubble (UI Overhaul)
em = "UI/Minifantasy 📲 UI Overhaul/_Minifantasy_UI_Overhaul_Assets/_General_UI_Resources/Character_Emotions/"
G(em + "_Emotions.png").crop((100, 84, 116, 100)).save(f"{OUT}/heart.png")
G(em + "_Bubble.png").crop((30, 6, 42, 21)).save(f"{OUT}/bubble.png")
print("ok")
