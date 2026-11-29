"""Blender helper: export exact hotspot tracks for the turntable viewer.

1. In the turntable scene, add an Empty at each spot that should get a dot.
   Name it  HS_<still id>   e.g.  HS_01  (the id must match a "stills" id in turntable.json).
2. Set the scene frame range to the 360 animation and make the turntable camera active.
3. Run this script (Scripting tab > Run). It writes hotspots.json next to the .blend.
4. Paste its "hotspots" array into turntable.json.

A dot is hidden on frames where geometry blocks the line from the camera to the empty.
"""
import bpy, json, os
from bpy_extras.object_utils import world_to_camera_view

scene = bpy.context.scene
cam = scene.camera
f0, f1 = scene.frame_start, scene.frame_end
empties = sorted([o for o in scene.objects if o.name.startswith("HS_")], key=lambda o: o.name)
tracks = {o.name: [] for o in empties}

for f in range(f0, f1 + 1):
    scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    cam_loc = cam.matrix_world.translation
    for o in empties:
        p = o.matrix_world.translation
        v = world_to_camera_view(scene, cam, p)
        visible = 0 <= v.x <= 1 and 0 <= v.y <= 1 and v.z > 0
        if visible:
            d = p - cam_loc
            dist = d.length
            hit, loc, *_ = scene.ray_cast(dg, cam_loc, d.normalized(), distance=dist - 0.02)
            visible = not hit
        tracks[o.name].append([round(v.x, 4), round(1 - v.y, 4)] if visible else None)

out = [{"still": name[3:], "track": tr} for name, tr in tracks.items()]
path = os.path.join(os.path.dirname(bpy.data.filepath) or os.path.expanduser("~"), "hotspots.json")
with open(path, "w") as fh:
    json.dump({"hotspots": out}, fh)
print("Wrote", path, "frames:", f1 - f0 + 1, "hotspots:", len(out))
