# Gear Explorer renders

Blender (Python module `bpy`) scripts that make `src/assets/gear/*.webp` and the clickable outlines.
Not part of the site build. Paths inside the scripts point at the machine they were written on.

- `reg.py hi` renders the tank valve and regulator view, `diver.py hi` renders the diver
- `export.py` writes the WebP files and the outline paths used in `gear-demo.njk`
- The body mesh is the MakeHuman base mesh (CC0). All gear is modelled from scratch in `parts.py` and `gear.py`
- `reef.py hi` renders the reef and its distance map for the Light and Color page; `export-reef.py` writes `src/assets/light/*.webp`
