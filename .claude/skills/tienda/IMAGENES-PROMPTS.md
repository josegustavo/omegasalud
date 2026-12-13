# Instrucciones para ChatGPT (imágenes de producto)

Estrategia completa en `docs/IMAGENES.md`. Aquí van las instrucciones que se le dan a ChatGPT (Codex, herramienta image_gen).

Lanzar (una carpeta temporal por tanda, en segundo plano; tarda unos minutos):

```
/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec --skip-git-repo-check -s workspace-write -C <carpeta> - < instrucciones.txt
```

## Encabezado (siempre)

```
Use your built-in image generation tool (image_gen) to create the images below, one call each, high quality, all SQUARE
1024x1024, then copy each into the current directory with the exact file name. No text, letters, logos, labels, bottles,
jars, bags or any packaging in ANY image. No people's faces.
Context: a small natural-products shop in Huaycán (Ate, Lima, Peru). Food and homes must look like everyday Lima, Peru
(pan francés, choclo, queso fresco, táper...), never Spanish/Italian/US styling.
```

## Escena (fondo de la tarjeta)

```
"escena" images — backgrounds for product cards. A real product photo will be pasted later into the EMPTY SPACE, so:
- Seamless studio set: one saturated solid color for floor and back wall (color given per image), soft horizon, hard warm
  sunlight from the upper left with crisp long shadows to the lower right.
- The central zone from 30% to 70% of the width and from 22% to 92% of the height MUST stay completely empty floor and wall
  (nothing in front of it, no shadows crossing it). The natural raw material is arranged around and behind that empty zone
  in one clever, playful idea, photographed for real (not illustration, not CGI look). Camera at eye level, straight on, 50mm.
<n>. <grupo>-escena.png — color <nombre> <#hex>. <idea en una o dos frases>.
```

## Uso

```
"uso" images — how it is used at home in Lima. Natural window light, real kitchen/table, close-up, appetizing, the food is
the hero. Hands allowed, no faces.
<n>. <grupo>-uso.png — <plato o momento de Lima donde se usa>.
```

## Origen

```
"origen" images — where the raw material comes from, documentary landscape photo, golden hour, no people.
<n>. <grupo>-origen.png — <planta, fruto o lugar; el lugar solo si sale en la etiqueta o la web del fabricante>.
```

## Revisión antes de usar

- La escena deja libre el centro (si no, se repite): `fotos.mjs escena <id> <png>` y mirar la tarjeta.
- Nada de envases, letras ni logos inventados; platos y casas de Lima.
- Mirar todas juntas con `fotos.mjs comparar <salida.jpg> <carpeta>`: colores e ideas no se repiten entre vecinos.
