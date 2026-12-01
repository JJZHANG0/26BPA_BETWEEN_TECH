"""Check the static release, including links at the GitHub Pages project subpath."""
import json
import re
import struct
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

SITE = Path(__file__).resolve().parents[1] / "dist"


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.links = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if "id" in values:
            self.ids.add(values["id"])
        for key in ("href", "src"):
            if key in values:
                self.links.append(values[key])


def verify_resource(url, parent):
    parts = urlsplit(url)
    if parts.scheme or parts.netloc:
        return
    if parts.path.startswith("/"):
        raise ValueError(f"Root-relative URL would leave the Pages project: {url}")
    path = (parent / unquote(parts.path)).resolve()
    if not path.is_relative_to(SITE) or not path.is_file():
        raise ValueError(f"Missing project asset: {path}")


page = Page()
page.feed((SITE / "index.html").read_text())
for url in page.links:
    if url.startswith("#"):
        if url[1:] not in page.ids:
            raise ValueError(f"Missing anchor: {url}")
    else:
        verify_resource(url, SITE)

for url in re.findall(r"url\(['\"]?([^'\")]+)", (SITE / "styles.css").read_text()):
    verify_resource(url, SITE)
for edition in ("black", "white"):
    for shot in ("band", "detail", "partner-band", "partner-detail"):
        verify_resource(f"assets/{shot}-{edition}.webp", SITE)

model = (SITE / "assets/BETWEEN.glb").read_bytes()
if struct.unpack_from("<4sII", model) != (b"glTF", 2, len(model)):
    raise ValueError("Invalid or incomplete glTF 2.0 binary")
size, chunk = struct.unpack_from("<I4s", model, 12)
if chunk != b"JSON":
    raise ValueError("Missing glTF JSON chunk")
document = json.loads(model[20:20+size])
materials = {material["name"] for material in document["materials"]}
if not {"Emitter", "PartnerEmitter", "Strap"} <= materials or not document["meshes"]:
    raise ValueError("The model is missing its geometry or interactive materials")

def diffuser_center_z(name):
    material_index = next(i for i, m in enumerate(document["materials"]) if m["name"] == name)
    primitives = [p for mesh in document["meshes"] for p in mesh["primitives"]
                  if p.get("material") == material_index]
    if len(primitives) != 1:
        raise ValueError(f"Expected one dedicated diffuser mesh for {name}")
    position = document["accessors"][primitives[0]["attributes"]["POSITION"]]
    return (position["min"][2] + position["max"][2]) / 2

if not diffuser_center_z("Emitter") > 0 > diffuser_center_z("PartnerEmitter"):
    raise ValueError("The two dial diffusers must be on opposite sides of the band")
print(f"Static resource checks passed. Verified {len(document['meshes'])} model meshes.")
