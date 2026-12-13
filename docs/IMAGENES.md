# Estrategia de imágenes de producto

Actualizado: 2026-12-13. Vale para todas las tiendas; cada tienda elige sus colores e ideas.

Antes de generar, buscar el producto en el [registro de bases y fondos](plan-imagenes.md). Reutilizar los archivos existentes. Anotar cambios por presentación y actualizar los enlaces en el mismo commit.

## Qué foto va en cada lugar

| Lugar | Foto | Campo del YAML | Para qué |
|---|---|---|---|
| Tarjeta en listados, inicio, categorías, relacionados | **Escena**: el producto real con su materia prima en una idea llamativa | `main` sobre `cardBackground`, con `card` como alternativa | Que se detenga el dedo al bajar por la lista |
| Carrito, landing (repisa), pedidos | **Producto solo**, fondo transparente | `productImages.main` | Reconocerlo al instante |
| Ficha del producto, 1.ª | Producto solo | `main` | Ver la etiqueta y el envase reales |
| Ficha, 2.ª | **Uso**: cómo se usa en una casa de Lima | `gallery` con `kind: uso` | Imaginarlo en su cocina |
| Ficha, 3.ª si aporta | Detalle de la etiqueta o del envase | `gallery` con `kind: detalle` | Resolver dudas |
| Contenido de la ficha | Procedencia o proceso junto a una explicación | `origin.title`, `origin.text` e imagen opcional `origin.image` | Entender el producto |
| Ficha, última | La escena de la tarjeta | `card` | Cierra la galería |
| WhatsApp y redes | Escena adaptada a 1200×630 con el envase completo | `social` | Vista previa al compartir |

## Reglas que no se rompen

1. **Foto base de calidad para todos.** Si la base falta o tiene un defecto comprobado, ChatGPT rehace el producto solo a partir de la mejor foto real (la del fabricante
   si es el mismo diseño que vendemos; si no, la del puesto): de frente, nítido, sin accesorios, fondo transparente.
   Se compara con la referencia, con zoom: marca, nombre, tamaño, acidez, sellos y colores. Si algo cambió, se repite.
   Después, `fotos.mjs normalizar`: 1000×1000, centrado, apoyado a 40 px del borde y máx. 880 px.
2. **La escena no redibuja el producto.** La IA hace solo el fondo con el hueco vacío y el código pega encima la foto base
   ya revisada (`fotos.mjs escena`). Así la etiqueta se revisa una sola vez y es la misma en todo el sitio.
3. **Lima, no catálogo genérico.** Platos, pan, utensilios y casas de Lima (pan francés, táper, choclo, queso fresco,
   aderezo). Nada de baguette, ciabatta ni cocina europea.
4. **Origen sin inventar.** Un lugar concreto solo si está en la etiqueta o en la web del fabricante (Maras, Oxapampa,
   Yauca). Si no, la planta o el fruto, sin nombrar un sitio.
5. Las fotos de uso, origen y escena son ilustrativas: indicarlo junto a las imágenes. El origen es opcional y va fuera de la galería. Incluirlo solo cuando explique algo útil y verificable. El recojo local se configura aparte en `store.yml` → `pickup`.
6. Sin texto, logos ni envases inventados en ninguna imagen generada.

## La escena (tarjeta)

Un sistema que se repite, con una idea distinta por producto:

- **Igual en todas:** cuadrada, estudio de un solo color (piso y pared), sol duro desde arriba a la izquierda con sombra
  larga a la derecha, cámara a la altura del producto, y el centro (30–70 % del ancho, 22–92 % del alto) vacío para el producto.
- **Distinto en cada una:** el **color** sale del producto (su etiqueta o su materia prima) y la **idea** muestra la materia
  prima haciendo algo: el coco partido en dos salpicando, la miel chorreando de un panal, la sal en terrazas como Maras,
  la rama de olivo como un arco. Una frase por producto en la tabla de ideas.
- **Variantes de un mismo producto** (100, 200 y 350 ml) comparten escena; cambia solo la foto del envase pegada.
- Dos productos vecinos en una categoría no repiten color ni idea.

### Ideas por producto

La ubicación del puesto pertenece a los datos de recojo y contacto. Evitar repetir el barrio en títulos, imágenes o mensajes de marca.

Se llena al crear cada producto. Formato: `id o variantId | color | idea`.

| Producto | Color | Idea |
|---|---|---|
| stevia-boliviana-liquida-100ml | verde menta | hojas de stevia suspendidas entre gotas de agua, café con pan con palta para la foto de uso |
| aceite-coco-organico | #1D6B66 verde azulado | coco partido en dos a los lados, agua de coco salpicando congelada |
| miel-oxapampa-1kg | #E08A2B ámbar | panal colgando arriba, dos hilos de miel caen a los lados |
| sal-rosada-maras-1kg | #D98C80 rosa viejo | cristales de sal en terracitas como las salineras |
| aceite-oliva-ev-premium | #5E6E1F verde oliva | rama de olivo en arco, aceitunas rodando, gotas de aceite |

## Cómo se hacen

1. Ideas y colores en la tabla de arriba.
2. ChatGPT (Codex, herramienta image_gen) genera escena, uso y origen con las instrucciones de
   `.claude/skills/tienda/IMAGENES-PROMPTS.md`. Una llamada por imagen.
3. `node .claude/skills/tienda/scripts/fotos.mjs escena <id> <escena.png>` pega el producto real con su sombra y crea
   versiones de tarjeta y redes. Guarda también el fondo independiente en WebP y actualiza `cardBackground`.
4. Uso y origen se guardan como `<id o grupo>-uso.jpg` y `-origen.jpg` en `public/images/uploads/`.
5. Revisar todo junto con `fotos.mjs comparar` antes de publicar.

## Seguimiento

[Auditoría de bases, piloto de movimiento y fondos reutilizables](plan-imagenes.md)
