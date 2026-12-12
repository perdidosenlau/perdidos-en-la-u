# Perdidos en la U

Mapa para encontrar edificios, aulas, laboratorios y otros espacios de la Universidad de Costa Rica, piso por piso, con indicaciones de cómo llegar.

> Proyecto estudiantil independiente. No es un sitio oficial de la UCR.

## Estado

Prototipo con el edificio de la Escuela de Ingeniería Eléctrica (6 pisos).

- **Piso 1:** mapeado a partir del croquis (entrada, ascensores, gradas, pasillo transversal con Automática, Electricorte, Lab de Máquinas y otras aulas, aula 111, LAFTLA, asocia, auditorio, bodega, salidas traseras y baños).
- **Pisos 2 a 6:** por ahora solo ascensores, gradas y baños en el plano.
- **Aulas por confirmar:** 102, 105, 112, 202, 205, 207, 208, 301, 302, 303 y 304 (sacadas de los horarios publicados por la EIE). Ya se pueden buscar, pero falta saber en qué parte de cada piso quedan.

## Cómo probarlo

Abrí `index.html` en el navegador. No necesita instalar nada.

## Cómo agregar aulas

1. Tocá **Modo edición**.
2. Tocá un espacio vacío del plano, arriba o abajo del pasillo.
3. Completá el código del aula (tal como sale en el horario de matrícula), el nombre, el tipo y cómo se llega.
4. Con **Copiar datos** obtenés el JSON de todas las aulas, para respaldarlo o pegarlo en el código.

Los cambios hechos en el modo edición se guardan solo en tu navegador. Para que los vea todo el mundo, pegá el JSON copiado en las listas de datos (`P1`, `CORE`) dentro de `index.html` y subí el cambio.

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
- [ ] Pisos 2 a 6 de Eléctrica
- [ ] Agregar fotos de las puertas y pasillos
- [ ] Pasar los datos a un archivo `data/` separado por edificio
- [ ] Mapa general del campus con todos los edificios
- [ ] Sumar edificios con ayuda de las asociaciones de estudiantes
- [ ] Publicar con GitHub Pages
