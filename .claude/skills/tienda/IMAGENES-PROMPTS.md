# Instrucciones para ChatGPT (imágenes de producto)

Estrategia completa en `docs/IMAGENES.md`. Aquí van las instrucciones que se le dan a ChatGPT (Codex, herramienta image_gen).

Lanzar (una carpeta temporal por tanda, en segundo plano; tarda unos minutos):

```
/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec --skip-git-repo-check -s workspace-write -C <carpeta> - < instrucciones.txt
```

## Encabezado (escena, uso y origen; no para la foto base)

```
Use your built-in image generation tool (image_gen) to create the images below, one call each, high quality, all SQUARE
1024x1024, then copy each into the current directory with the exact file name. No text, letters, logos, labels, bottles,
jars, bags or any packaging in ANY image. No people's faces.
Context: a small natural-products shop in Huaycán (Ate, Lima, Peru). Food and homes must look like everyday Lima, Peru
(pan francés, choclo, queso fresco, táper...), never Spanish/Italian/US styling.
```

## Foto base (producto solo)

Adjuntar la referencia con `-i <id>.png` (la foto del fabricante en PNG, o la del puesto si el diseño es otro).

```
You are given reference photos of REAL retail products sold in a shop in Peru (attached; each file name is the product id). They come from the manufacturers' websites: some are low resolution, blurry, badly cut out, photographed at an angle, or include props (bowls of product, avocados). For EACH product below, use your built-in image generation tool (image_gen) in edit/reference mode with ITS reference image to create a clean, high-resolution e-commerce packshot of THE SAME product. One call per product. Square 1024x1024, GENUINELY TRANSPARENT background. Then copy each final file into the current directory with the exact file name given.

Rules (very important: real products sold to real customers; the label must match what the customer receives):
- Reproduce the package exactly: same shape, proportions, cap/lid and its color, label layout, colors, logos, illustrations, seals and text. Do NOT redesign, do NOT add or remove seals, claims or logos, do NOT translate, do NOT change the size/weight printed. Large words must be spelled exactly as in the reference. If a small text is unreadable in the reference, render it as small unreadable fine print rather than inventing words.
- Only the package: remove props such as bowls with product, loose ingredients, avocados or leaves around it. If the product is a box together with its bottle (as sold), keep both.
- Straight-on front view, product perfectly upright and centered, the whole product visible, filling about 85% of the image height (or 85% of the width if it is wider than tall), eye level, soft even studio light, sharp focus, realistic glass/plastic/paper materials, no shadow, no floor reflection.

Products:
<n>. <id>.png — reference image <id>.png. Product: <nombre>, <marca>, <presentación>.
```

Luego `fotos.mjs normalizar <id> --desde <png>` y revisar con zoom contra la referencia.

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
