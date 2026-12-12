"""Extrae fincas, edificios, caminos y zonas verdes de la UCR desde XML del API de OSM.
Uso: python3 extraer.py salida.js archivo1.xml [archivo2.xml ...]"""
import sys, json, math, xml.etree.ElementTree as ET
from shapely.geometry import Polygon, LineString, MultiPolygon, mapping
from shapely.ops import unary_union, polygonize, linemerge
from shapely.validation import make_valid

out, files = sys.argv[1], sys.argv[2:]
nodes, ways, rels = {}, {}, {}
for f in files:
    for el in ET.parse(f).getroot():
        t = {x.get('k'): x.get('v') for x in el.findall('tag')}
        if el.tag == 'node': nodes[el.get('id')] = (float(el.get('lon')), float(el.get('lat')))
        elif el.tag == 'way': ways[el.get('id')] = ([n.get('ref') for n in el.findall('nd')], t)
        elif el.tag == 'relation': rels[el.get('id')] = ([(m.get('type'), m.get('ref'), m.get('role')) for m in el.findall('member')], t)

LAT0, LON0 = 9.9400, -84.0480
KX = 111320 * math.cos(math.radians(LAT0)); KY = 110574
def xy(lon, lat): return ((lon - LON0) * KX, (LAT0 - lat) * KY)  # metros, y hacia abajo (sur)
def wcoords(wid):
    ns, _ = ways[wid]
    if not all(n in nodes for n in ns): return None
    return [xy(*nodes[n]) for n in ns]
def relpoly(rid):
    mem, _ = rels[rid]
    outer, inner = [], []
    for typ, ref, role in mem:
        if typ != 'way' or ref not in ways: continue
        c = wcoords(ref)
        if c and len(c) > 1: (inner if role == 'inner' else outer).append(LineString(c))
    o = unary_union(list(polygonize(linemerge(outer)))) if outer else None
    if o is None or o.is_empty: return None
    if inner:
        i = unary_union(list(polygonize(linemerge(inner))))
        o = o.difference(i)
    return make_valid(o)
def waypoly(wid):
    c = wcoords(wid)
    if not c or len(c) < 4 or c[0] != c[-1]: return None
    return make_valid(Polygon(c))

FINCAS = [('6215882', 'f1', 'Finca 1', 'Ciudad Universitaria Rodrigo Facio'),
          ('15761400', 'f2', 'Finca 2', 'Ciudad de la Investigación'),
          ('15761401', 'f3', 'Finca 3', 'Instalaciones Deportivas')]
fincas = []
for rid, fid, short, name in FINCAS:
    p = relpoly(rid)
    fincas.append((fid, short, name, rid, p))
    print(fid, name, round(p.area), 'm2', file=sys.stderr)
todas = unary_union([f[4] for f in fincas])

def finca_de(g):
    best = None
    for fid, *_rest, p in fincas:
        a = p.intersection(g).area if g.geom_type != 'Point' else (1 if p.contains(g) else 0)
        if a > 0 and (best is None or a > best[1]): best = (fid, a)
    return best

def rnd(geom):
    def ring(cs): return [[round(x, 1), round(y, 1)] for x, y in cs]
    g = mapping(geom)
    if g['type'] == 'Polygon': return [[ring(r) for r in g['coordinates']]]
    if g['type'] == 'MultiPolygon': return [[ring(r) for r in p] for p in g['coordinates']]
    if g['type'] == 'LineString': return [ring(g['coordinates'])]
    if g['type'] == 'MultiLineString': return [ring(l) for l in g['coordinates']]
    if g['type'] == 'GeometryCollection':
        res = []
        for sub in geom.geoms:
            if sub.geom_type in ('Polygon', 'MultiPolygon', 'LineString', 'MultiLineString'): res += rnd(sub)
        return res
    return []
def polys(geom):
    if geom.geom_type == 'Polygon': return geom
    ps = [g for g in getattr(geom, 'geoms', []) if g.geom_type in ('Polygon', 'MultiPolygon')]
    return unary_union(ps) if ps else None

# Edificios
cands = [('way', wid, t, waypoly(wid)) for wid, (ns, t) in ways.items() if 'building' in t and t['building'] != 'no']
cands += [('relation', rid, t, relpoly(rid)) for rid, (m, t) in rels.items() if 'building' in t and t.get('type') == 'multipolygon']
edif = []
for typ, oid, t, g in cands:
    if g is None or g.is_empty: continue
    g = polys(g)
    if g is None: continue
    inside = todas.intersection(g).area / g.area if g.area else 0
    if inside < 0.5: continue
    fid = finca_de(g)[0]
    g = g.simplify(0.25)
    c = g.representative_point()
    lv = t.get('building:levels')
    edif.append({'id': f'{typ[0]}{oid}', 'osm': f'{typ}/{oid}', 'finca': fid,
                 'name': t.get('name', ''), 'alt': t.get('alt_name') or t.get('short_name') or '',
                 'kind': t['building'], 'levels': int(lv) if lv and lv.isdigit() else None,
                 'c': [round(c.x, 1), round(c.y, 1)], 'area': round(g.area), 'g': rnd(g)})
edif.sort(key=lambda e: -e['area'])
print('edificios', len(edif), 'con nombre', sum(bool(e['name']) for e in edif), file=sys.stderr)

# Caminos dentro de las fincas (recortados) y zonas verdes
CAM = {'footway': 'peatonal', 'pedestrian': 'peatonal', 'path': 'peatonal', 'steps': 'peatonal', 'cycleway': 'peatonal',
       'service': 'interna', 'residential': 'calle', 'tertiary': 'calle', 'secondary': 'calle', 'primary': 'calle', 'unclassified': 'calle', 'living_street': 'calle'}
zona = todas.buffer(15)
cam = []
for wid, (ns, t) in ways.items():
    k = CAM.get(t.get('highway'))
    if not k or t.get('area') == 'yes': continue
    c = wcoords(wid)
    if not c or len(c) < 2: continue
    g = LineString(c)
    if not g.intersects(zona): continue
    g = g.intersection(zona).simplify(0.5)
    if g.is_empty or g.length < 2: continue
    cam.append({'k': k, 'name': t.get('name', ''), 'g': rnd(g)})
VERDE = lambda t: t.get('leisure') in ('park', 'garden', 'pitch', 'track', 'stadium') or t.get('landuse') in ('grass', 'forest', 'meadow', 'recreation_ground') or t.get('natural') in ('wood', 'scrub', 'grassland', 'water') or t.get('amenity') == 'parking'
verde = []
for typ, src in (('way', ways), ('relation', rels)):
    for oid, (_, t) in src.items():
        if not VERDE(t) or 'building' in t: continue
        g = waypoly(oid) if typ == 'way' else (relpoly(oid) if t.get('type') == 'multipolygon' else None)
        if g is None or g.is_empty: continue
        g = polys(g.intersection(todas)) if g.intersects(todas) else None
        if g is None or g.is_empty or g.area < 30: continue
        k = 'parqueo' if t.get('amenity') == 'parking' else 'agua' if t.get('natural') == 'water' else 'cancha' if t.get('leisure') in ('pitch', 'track', 'stadium') else 'verde'
        verde.append({'k': k, 'name': t.get('name', ''), 'g': rnd(g.simplify(0.5))})

minx, miny, maxx, maxy = todas.bounds
data = {'fuente': '© colaboradores de OpenStreetMap, ODbL', 'descargado': __import__('datetime').date.today().isoformat(),
        'origen': [LON0, LAT0], 'escala': [round(KX, 3), KY], 'caja': [round(minx - 30), round(miny - 30), round(maxx - minx + 60), round(maxy - miny + 60)],
        'fincas': [{'id': fid, 'short': s, 'name': n, 'osm': f'relation/{rid}', 'c': [round(p.representative_point().x), round(p.representative_point().y)], 'g': rnd(p.simplify(0.5))} for fid, s, n, rid, p in fincas],
        'edificios': edif, 'caminos': cam, 'zonas': verde}
with open(out, 'w', encoding='utf-8') as fh:
    fh.write('// Generado con scripts/extraer.py a partir de OpenStreetMap (© colaboradores de OpenStreetMap, licencia ODbL).\n')
    fh.write('// Coordenadas en metros desde el origen [lon, lat]; y crece hacia el sur.\n')
    fh.write('window.CAMPUS=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('caminos', len(cam), 'zonas', len(verde), file=sys.stderr)
