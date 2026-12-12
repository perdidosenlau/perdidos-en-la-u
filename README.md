# Perdidos en la U

Mapa para encontrar edificios, aulas, laboratorios y otros espacios de la Universidad de Costa Rica, piso por piso, con indicaciones de cómo llegar.

> Proyecto estudiantil independiente. No es un sitio oficial de la UCR.

## Estado

- **Mapa del campus** (`index.html`): las fincas 1, 2 y 3 de la Sede Rodrigo Facio (Ciudad Universitaria Rodrigo Facio, Ciudad de la Investigación e Instalaciones Deportivas) con sus 172 edificios, caminos, zonas verdes, canchas y parqueos, tomados de OpenStreetMap. Se puede buscar un edificio por nombre, filtrar por finca, abrir la ruta caminando y ver dónde estás.
- **Vista 3D del campus** (botón **3D** en el mapa): cada edificio se levanta según sus pisos en OpenStreetMap (3,6 m por piso; los que no tienen el dato se dibujan de 2 pisos). Se puede girar, acercar y tocar los edificios igual que en el mapa.
- **Plano por pisos de Eléctrica** (`eie.html`): prototipo con el edificio de la Escuela de Ingeniería Eléctrica (6 pisos). Desde el mapa, el edificio de Eléctrica lleva a este plano. Con el botón **3D** los 6 pisos se ven apilados: el piso elegido queda sólido, los demás transparentes, y las gradas y ascensores suben como columnas. Tocar otro piso te lleva a él.

En el plano de Eléctrica:

- **Piso 1:** mapeado a partir del croquis (entrada, ascensores, gradas, pasillo transversal con Automática, Electricorte, Lab de Máquinas y otras aulas, aula 111, LAFTLA, asocia, auditorio, bodega, salidas traseras y baños).
- **Piso 6:** mapeado a partir del croquis: solo oficinas de profes (unas 27, contando las puertas del croquis), en dos bloques con pasillo alrededor, la puerta desde el vestíbulo, los baños y la salida de emergencia al fondo. Falta el número de cada oficina.
- **Pisos 2 a 5:** por ahora solo ascensores, gradas y baños en el plano.
- **Aulas por confirmar:** 102, 105, 112, 202, 205, 207, 208, 301, 302, 303 y 304 (sacadas de los horarios publicados por la EIE). Ya se pueden buscar, pero falta saber en qué parte de cada piso quedan.

## Cómo probarlo

Abrí `index.html` en el navegador. No necesita instalar nada.

Cada edificio tiene su propio enlace (por ejemplo `index.html#e=w485386941` abre Eléctrica), que sirve para compartirlo.

## Datos del campus

Los edificios vienen de [OpenStreetMap](https://www.openstreetmap.org/relation/6215881) (© colaboradores de OpenStreetMap, licencia ODbL) y están en `data/campus.js`. Para actualizarlos:

```sh
pip install shapely
sh scripts/descargar.sh
```

El script baja el área de las fincas del API de OSM y vuelve a generar `data/campus.js`. Si un edificio sale sin nombre o con un nombre equivocado, lo mejor es corregirlo directamente en OpenStreetMap y después correr el script.

Para que un edificio salga con su altura real en 3D, hay que ponerle `building:levels` (número de pisos) en OpenStreetMap.

La vista 3D usa [three.js](https://threejs.org) (licencia MIT), empaquetado en `lib/three3d.js` para que funcione abriendo el archivo sin servidor. Para actualizarlo: `npm i three esbuild` y `npx esbuild scripts/three3d-entry.js --bundle --minify --format=iife --outfile=lib/three3d.js`.

Para enlazar otro edificio con su plano por pisos, agregalo a `PLANOS` en `index.html` usando su `id` (la `w` o `r` más el número del objeto en OSM).

## Cómo agregar aulas (plano de Eléctrica)

1. Abrí `eie.html` y tocá **Modo edición**.
2. Tocá un espacio vacío del plano, arriba o abajo del pasillo.
3. Completá el código del aula (tal como sale en el horario de matrícula), el nombre, el tipo y cómo se llega.
4. Con **Copiar datos** obtenés el JSON de todas las aulas, para respaldarlo o pegarlo en el código.

Los cambios hechos en el modo edición se guardan solo en tu navegador. Para que los vea todo el mundo, pegá el JSON copiado en las listas de datos (`P1`, `CORE`) dentro de `eie.html` y subí el cambio.

## Formato de cada aula

```json
{
  "id": "s2",
  "code": "101",
  "name": "Aula 101",
  "floor": 1,
  "type": "aula",
  "x": 300, "y": 40, "w": 150, "h": 180,
  "how": "Entrando por la puerta principal, segunda puerta a la izquierda."
}
```

- `type` puede ser `aula`, `lab`, `auditorio`, `oficina`, `bano`, `bodega`, `estudio`, `pasillo`, `circ` (gradas o ascensor), `entrada`, `salida` o `servicio`.
- `x`, `y`, `w` y `h` son la posición y el tamaño en el plano, que mide 1000 × 1100. El plano es vertical: la entrada está abajo y el pasillo principal sube hasta los baños (`x` de 420 a 540). La izquierda del plano es la izquierda al entrar. En el piso 1, un pasillo transversal cruza a la altura `y` 640–720.

## Próximos pasos

- [x] Piso 1 de Eléctrica
- [ ] Ubicar en el plano las aulas por confirmar
- [x] Piso 6 de Eléctrica (falta numerar las oficinas)
- [ ] Pisos 2 a 5 de Eléctrica
- [ ] Agregar fotos de las puertas y pasillos
- [ ] Pasar los datos de las aulas a un archivo `data/` separado por edificio
- [x] Mapa general del campus con todos los edificios (fincas 1, 2 y 3)
- [x] Vista 3D del campus
- [ ] Revisar en OSM los edificios sin nombre y los que no tienen pisos
- [x] Plano de Eléctrica en 3D, con los pisos apilados
- [ ] Sumar otras fincas y sedes
- [ ] Sumar edificios con ayuda de las asociaciones de estudiantes
- [ ] Publicar con GitHub Pages
