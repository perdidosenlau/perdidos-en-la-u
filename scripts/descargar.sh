#!/bin/sh
# Descarga del API de OpenStreetMap el área de las fincas de la UCR en San Pedro y regenera data/campus.js.
# Uso (desde la raíz del repo): sh scripts/descargar.sh    Requiere: curl, python3 y shapely (pip install shapely).
set -e
tmp=$(mktemp -d)
curl -sf -o "$tmp/rel.xml" https://api.openstreetmap.org/api/0.6/relation/6215881/full
i=0
for b in "-84.0560,9.9328,-84.0481,9.9409" "-84.0560,9.9409,-84.0481,9.9490" "-84.0481,9.9328,-84.0402,9.9409" "-84.0481,9.9409,-84.0402,9.9490"; do
  curl -sf -o "$tmp/map$i.xml" "https://api.openstreetmap.org/api/0.6/map?bbox=$b"; i=$((i+1)); sleep 1
done
python3 -I "$(dirname "$0")/extraer.py" data/campus.js "$tmp"/map*.xml "$tmp/rel.xml"
rm -r "$tmp"
