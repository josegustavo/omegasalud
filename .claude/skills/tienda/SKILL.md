---
name: tienda
description: Administra las tiendas de este repo (stores/<tienda>). Usar para agregar o editar productos, precios, categorías, banners, packs y textos; para registrar stock (entradas, mermas, conteos), ver y cambiar el estado de pedidos, ver ventas, o crear una tienda nueva. Frases típicas: «agrega este producto», «cambia el precio de…», «entraron 24 aceites», «qué pedidos hay pendientes», «confirma el pedido ORD-…», «cuánto vendimos esta semana», «crea otra tienda».
---

# Administrar una tienda

Cada tienda vive en `stores/<tienda>/` y comparte el código de `src/`. La tienda activa la elige la
variable `STORE` (por defecto `omegasalud`). Nunca edites `src/` para cambiar contenido de una tienda.

## Contenido (va a git; se publica al integrar el PR)

| Qué | Dónde |
|---|---|
| Productos | `stores/<t>/content/products/<id>.yml` (el nombre del archivo es el id y la URL) |
| Categorías | `stores/<t>/content/categories/<id>.yml` |
| Banners | `stores/<t>/content/hero/*.yml` · Promos: `content/promotions/*.yml` |
| Nosotros / Términos | `stores/<t>/pages/*.yml` |
| Datos de la tienda, contacto, moneda, mensajes, avisos | `stores/<t>/store.yml` |
| Imágenes | `stores/<t>/public/images/uploads/` y se referencian como `/images/uploads/<archivo>` |

Campos de producto: ver `src/lib/schemas.ts` (`productSchema`). Lo esencial:
`name, brand, presentation, price, productImages.main {src, alt}, categories [ids existentes], description`.
Opcionales: `originalPrice` (tachado, mayor que price), `tags`, `properties`, `about` («¿Qué es?», markdown: solo para productos poco conocidos, explica en palabras simples qué es y en qué se diferencia de lo parecido), `benefits` y `usage` (markdown),
`productImages.gallery/social/mainDecorated`, `active: false` (oculta sin borrar), `pack` (ver abajo).

**Presentaciones:** cada tamaño es un producto con el mismo `variantId` y su `variantName` («350 ml»). En los
listados sale una sola tarjeta con los tamaños; el pedido y el stock van por producto.

**Precios:** guarda siempre `reference` (fuente, url, precio, fecha `checked`, y `market` si lo vende un supermercado).
`npm run precios` sugiere el precio (fabricante + `pricing.markup` de store.yml, con tope del supermercado) y
`npm run precios -- --consultar` avisa si cambió en origen. No pongas `originalPrice` si nunca se vendió a ese precio.
Recomendados y por confirmar: ficha completa con `active: false` y un comentario arriba que diga por qué; `npm run precios -- --ocultos`
los lista. Para ponerlos a la venta, quita `active: false` y registra la entrada de stock.
No inventes precio ni datos: si no hay fuente, déjalo fuera y avisa al usuario.

**Productos desde fotos** (del puesto, de un proveedor): sigue `PRODUCTOS-DESDE-FOTOS.md`, en esta misma carpeta, paso a paso.

**Imágenes:** antes de generar, consulta solo la fila del producto en `docs/plan-imagenes.md`. Reutiliza las bases y los fondos registrados. Actualiza la fila si cambia un archivo. Cada producto lleva producto solo (`main`), escena para la tarjeta (`card`), y en la galería una foto de
uso o detalle (`kind: uso | detalle`). El origen va fuera de la galería, solo cuando aporte contexto verificable, en `origin` con título, texto e imagen opcional. Reglas e ideas por producto en `docs/IMAGENES.md`; instrucciones para
ChatGPT en `IMAGENES-PROMPTS.md`. Solo si falta o hay un defecto, ChatGPT reconstruye la base desde la foto real y se revisa la etiqueta;
en la escena no se redibuja: se pega esa foto base con `fotos.mjs escena`.

Para redactar productos nuevos sigue `docs/GUIA-CONTENIDO-PRODUCTOS.md`.

**Verificación de textos:** antes de escribir o cambiar afirmaciones de un producto, lee `stores/<t>/verificacion/README.md` y el archivo de su familia
(qué está verificado, mitos, riesgos y qué no decir). Al agregar un producto, anota ahí cada afirmación con su fuente y su nivel de evidencia.
Esa carpeta es interna: no se publica.

**Packs:** un producto con `pack: [{product: miel, qty: 1}, {product: stevia, qty: 2}]`. Tiene precio propio
y no tiene stock: vender un pack descuenta el stock de cada componente.

**Flujo obligatorio para cambios de contenido:**
1. Rama nueva, edita los YAML.
2. `npm run build` — valida esquemas y referencias (categorías y componentes de pack que existan). Si falla, corrige.
3. Commit y PR. No publiques directo a `main` salvo que el usuario lo pida.

Borrar un producto con ventas: mejor `active: false` (los pedidos antiguos conservan nombre y precio igual).

## Landings (páginas especiales de venta)

Para un grupo de productos que merece su propia página (p. ej. `/aceite-de-oliva`): un YAML en
`stores/<t>/content/landings/<slug>.yml` (esquema `landingSchema` en `src/lib/schemas.ts`; ejemplo completo:
`stores/omegasalud/content/landings/aceite-de-oliva.yml`). La página es `src/pages/[landing].astro` y es la misma para todas.

- **Precios: nunca en la landing.** Salen del catálogo; el precio por 100 ml y «el que más rinde» se calculan solos (`ml` de cada envase).
- Un producto con `active: false` en `lineup` o `kinds` se omite solo y aparece al activarlo. En `hero` y `uses` debe estar a la venta: si no, falla el build.
- La ficha de cada producto de `lineup` enlaza a su landing.
- **Diseño:** antes de crear o rediseñar una, usa las skills `frontend-design` (dirección visual), `animate` y `choreograph` (movimiento).
  Cada landing tiene su paleta (`theme`); el «hilo» que baja con el scroll es parte de la página común.
- **Imágenes:** las botellas son siempre la foto real del producto (`productImages.main`). Fotos de ambiente (platos, ramas)
  se generan con Codex (ChatGPT) y se marcan como ilustrativas en `note`:
  `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec --skip-git-repo-check -s workspace-write -C <carpeta temporal> "<instrucciones>"`
  pidiéndole que use su herramienta de imágenes (image_gen), sin texto, logos ni envases inventados. Guárdalas como
  `landing-<tema>-<nombre>.jpg` (o `.png` si llevan transparencia) en `public/images/uploads/`.
- Nada de afirmaciones de salud ni datos sin fuente: lo técnico sale de la etiqueta o de una norma (p. ej. Codex Alimentarius).

## Hoja de Google «Stock y precios»

El usuario llena ahí costo, stock contado, precio nuevo, vencimiento y «¿Vender?». Su id está en `stores/<t>/.admin.env` (`SHEET_ID`).
Cuando pida «sincroniza la hoja»:
1. Lee la pestaña `Productos!A1:R` completa con el conector de Google Sheets y guarda la respuesta (`{"values": […]}`) en un
   archivo temporal **fuera del repo**. Lee también `Sin precio`: lo que ya tenga precio se crea como producto nuevo.
2. `npm run hoja -- aplicar <archivo>` muestra los cambios sin tocar nada. Enséñaselos al usuario y pide el sí.
3. `npm run hoja -- aplicar <archivo> --confirmar`. Precios y visibilidad van a los YAML (build, commit, despliegue);
   el stock se ajusta en vivo. Si un producto es nuevo, despliega antes de cargar su stock.
4. Vacía en la hoja «Stock contado» y «Precio nuevo» de lo aplicado y actualiza «Precio en la web» y «Estado».
   Un conteo viejo aplicado dos veces borraría las ventas del medio.

El costo nunca se copia al repositorio, a la web ni a un commit.

## Stock y pedidos (en vivo, NO van a git)

Usa siempre `npm run admin -- …` (habla con la API de la tienda; nunca SQL directo).
Necesita `stores/<t>/.admin.env` con `ADMIN_URL` y `ADMIN_TOKEN`; si falta, pídeselo al usuario.

```
npm run admin -- stock                                   # tabla de stock
npm run admin -- stock entrada <producto> <n> [motivo]   # reposición (activa el control de stock)
npm run admin -- stock merma <producto> <n> [motivo]     # rotos, vencidos, perdidos
npm run admin -- stock ajuste <producto> <n> [motivo]    # conteo físico: fija el valor exacto
npm run admin -- stock umbral <producto> <n|ninguno>
npm run admin -- stock movimientos <producto>
npm run admin -- stock dejar <producto>                  # vuelve a «siempre disponible»
npm run admin -- pedidos [pendiente|confirmado|entregado|cancelado]
npm run admin -- pedido <código>
npm run admin -- estado <código> <confirmado|entregado|cancelado> [nota]
npm run admin -- resumen [días]
```

Reglas que aplica el servidor (no las rodees):
- Un producto sin entradas registradas **no controla stock** (siempre disponible).
- Un pedido nuevo queda `pendiente` y reserva stock. Si nadie lo confirma en `orders.autoCancelHours`
  (store.yml), se cancela solo y el stock vuelve.
- Cancelar devuelve exactamente lo que se descontó. Entregado y cancelado son finales.
- Ejemplo: «entraron 24 aceites de palta y 2 llegaron rotos» →
  `stock entrada aceite-palta 24 "compra proveedor"` y luego `stock merma aceite-palta 2 "llegaron rotos"`.

Antes de cambiar el estado de varios pedidos o hacer ajustes grandes, muestra lo que vas a hacer y confirma.

## Tienda nueva

`npm run nueva-tienda -- <id> "Nombre"` y sigue los pasos que imprime (base D1, secretos, deploy).
