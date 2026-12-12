# Perdidos en la U

Mapa para encontrar edificios, aulas, laboratorios y otros espacios de la Universidad de Costa Rica, piso por piso, con indicaciones de cómo llegar.

> Proyecto estudiantil independiente. No es un sitio oficial de la UCR.

## Estado

Prototipo con el edificio de la Escuela de Ingeniería Eléctrica.
**Las aulas que trae ahora son datos de ejemplo** y hay que cambiarlas por las reales.

## Cómo probarlo

Abrí `index.html` en el navegador. No necesita instalar nada.

## Cómo agregar aulas

1. Tocá **Modo edición**.
2. Tocá un espacio vacío del plano, arriba o abajo del pasillo.
3. Completá el código del aula (tal como sale en el horario de matrícula), el nombre, el tipo y cómo se llega.
4. Con **Copiar datos** obtenés el JSON de todas las aulas, para respaldarlo o pegarlo en el código.

Los cambios hechos en el modo edición se guardan solo en tu navegador. Para que los vea todo el mundo, pegá el JSON copiado en la lista `SAMPLE` dentro de `index.html` y subí el cambio.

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

- `type` puede ser `aula`, `lab`, `oficina`, `bano`, `servicio` o `estudio`.
- `x`, `y`, `w` y `h` son la posición y el tamaño en el plano, que mide 1000 × 560. Las aulas de arriba del pasillo usan `y: 40` y las de abajo, `y: 340`.

## Próximos pasos

- [ ] Recorrer Eléctrica y cambiar los datos de ejemplo por las aulas reales
- [ ] Agregar fotos de las puertas y pasillos
- [ ] Pasar los datos a un archivo `data/` separado por edificio
- [ ] Mapa general del campus con todos los edificios
- [ ] Sumar edificios con ayuda de las asociaciones de estudiantes
- [ ] Publicar con GitHub Pages
