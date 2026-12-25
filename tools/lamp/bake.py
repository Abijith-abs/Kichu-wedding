"""Measures shading on the nilavilakku for the live 3D scene (components/three/LampScene.tsx).

For every point of the turned outline it ray-traces how much open air it sees (ambient occlusion)
and how much of the five flames reaches it. Needs Blender's Python module: pip install bpy==4.5.18
    python bake.py ../../components/three/lampProfile.json
"""
import json, math, random, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
R = random.Random(3); SP = 5

def bez(points, steps):
    """Catmull-Rom through soft points; a third value 1 marks a crisp turned edge."""
    P = [p if len(p) == 3 else (*p, 0) for p in points]; o = []
    for i in range(len(P) - 1):
        p1, p2 = P[i], P[i + 1]
        p0 = p1 if p1[2] or i == 0 else P[i - 1]
        p3 = p2 if p2[2] or i + 2 >= len(P) else P[i + 2]
        n = max(2, min(steps, math.ceil(math.dist(p1[:2], p2[:2]) / .012)))
        for s in range(n):
            t = s / n
            f = lambda c: .5 * (2*p1[c] + (p2[c]-p0[c])*t + (2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t*t + (3*p1[c]-p0[c]-3*p2[c]+p3[c])*t**3)
            o.append((max(.0005, f(0)), f(1)))
    return o + [P[-1][:2]]

def bulb(z, r, h, neck):
    return [(neck, z-h, 1), (r*.62, z-h*.86, 1), (r*.62, z-h*.70, 1), (r*.97, z-h*.22), (r, z), (r*.97, z+h*.22), (r*.62, z+h*.70, 1), (r*.62, z+h*.86, 1), (neck, z+h, 1)]

PARTS = {
 "base": bez([(1.02,0,1),(1.06,.03),(1.06,.075),(1.02,.10,1),(.985,.105,1),(.97,.15),(.90,.175,1),(.88,.18,1),(.80,.255),(.62,.33),(.47,.375,1),(.46,.405,1),(.49,.42),(.49,.45),(.455,.465,1),(.33,.52),(.235,.62),(.20,.70,1)], 12),
 "stem": bez([(.20,.70,1),(.17,.74)] + bulb(.86,.29,.10,.15) + [(.125,1.08),(.125,1.2)] + [(.19,1.27,1),(.19,1.295,1)] + bulb(1.44,.255,.12,.13) + [(.11,1.68),(.105,1.84),(.12,1.96),(.18,2.0,1),(.18,2.025,1)] + bulb(2.15,.235,.10,.13) + [(.14,2.33),(.20,2.40)], 6),
 "dish": bez([(.20,2.40,1),(.34,2.43),(.62,2.49),(.86,2.565),(.98,2.65),(1.02,2.725),(1.035,2.745),(1.02,2.76),(.985,2.75),(.95,2.70),(.80,2.63),(.50,2.585),(.18,2.575,1)], 8),
 "finial": bez([(.18,2.57,1),(.15,2.62),(.12,2.72)] + bulb(2.86,.19,.085,.09) + [(.075,3.02),(.07,3.1),(.13,3.15,1),(.13,3.17,1),(.165,3.24),(.15,3.33),(.075,3.42),(.05,3.47,1),(.075,3.49,1),(.075,3.51,1),(.045,3.56),(.03,3.68),(.0005,3.86,1)], 6),
}
ang = lambda i: i / SP * math.tau - math.pi / 2 + math.radians(36)
def spout(a, r, z):
    if r < .55: return r, z
    k = max(math.exp(-(math.atan2(math.sin(a-ang(i)), math.cos(a-ang(i))) / .15)**2) for i in range(SP)); w = (r-.55)/.5
    return r + .20*k*w*w, z - .02*k*w

vs, fs = [], []
def add(prof, mod=None, seg=120):
    n, c = len(prof), len(vs)
    for i in range(seg):
        a = i/seg*math.tau
        for r, z in prof:
            if mod: r, z = mod(a, r, z)
            vs.append((math.cos(a)*r, math.sin(a)*r, z))
    for i in range(seg):
        j = (i+1) % seg
        for k in range(n-1): fs.append((c+i*n+k, c+j*n+k, c+j*n+k+1, c+i*n+k+1))
for name, p in PARTS.items(): add(p, spout if name == "dish" else None)
add([(.15,2.70),(.952,2.702)], lambda a, r, z: (spout(a,.93,0)[0]*r/.93 if r > .6 else r, z))
solid = BVHTree.FromPolygons(vs, fs)
c = len(vs); vs += [(-20,-20,0),(20,-20,0),(20,20,0),(-20,20,0)]; fs.append((c,c+1,c+2,c+3))
world = BVHTree.FromPolygons(vs, fs)
flames = [Vector((math.cos(ang(i))*1.135, math.sin(ang(i))*1.135, 3.05)) for i in range(SP)]

def shade(p, n, tree=world, reach=1.3, rays=70):
    o = p + n*.006; t = n.orthogonal().normalized(); b = n.cross(t); open_ = 0
    for _ in range(rays):
        u, v = R.random(), R.random()*math.tau; s = math.sqrt(u)
        d = t*(s*math.cos(v)) + b*(s*math.sin(v)) + n*math.sqrt(1-u)
        hit = tree.ray_cast(o, d, reach)
        open_ += 1 if hit[0] is None else (hit[3]/reach)**.6
    lit = 0
    for f in flames:
        for _ in range(4):
            q = f + Vector((R.uniform(-.06,.06), R.uniform(-.06,.06), R.uniform(-.14,.2))); d = q - o; L = d.length
            if solid.ray_cast(o, d/L, L)[0] is None: lit += 1
    return open_/rays, lit/20

out = {"parts": {}}
for name, p in PARTS.items():
    rows = []
    for k, (r, z) in enumerate(p):
        a, b = p[max(0,k-1)], p[min(len(p)-1,k+1)]; tr, tz = b[0]-a[0], b[1]-a[1]; L = math.hypot(tr, tz) or 1
        nr, nz = tz/L, -tr/L; ao = vis = 0
        for m in range(6):
            g = m/6*math.tau/SP + .07; rr, zz = spout(g, r, z) if name == "dish" else (r, z)
            x, v = shade(Vector((math.cos(g)*rr, math.sin(g)*rr, zz)), Vector((math.cos(g)*nr, math.sin(g)*nr, nz))); ao += x/6; vis += v/6
        rows.append([round(r,4), round(z,4), round(ao,3), round(vis,3)])
    out["parts"][name] = rows
# the ground around the lamp, by distance: [open air, share of the flames]
out["floor"] = []
for i in range(64):
    r = i/63*6.5; ao = vis = 0
    for m in range(6):
        g = m/6*math.tau/SP + .07; x, v = shade(Vector((math.cos(g)*r, math.sin(g)*r, .12)), Vector((0,0,1)), solid, 2.2); ao += x/6; vis += v/6
    out["floor"].append([round(ao,3), round(vis,3)])
json.dump(out, open(sys.argv[1], "w"), separators=(",", ":"))
print({k: len(v) for k, v in out["parts"].items()}, out["floor"][::6])
