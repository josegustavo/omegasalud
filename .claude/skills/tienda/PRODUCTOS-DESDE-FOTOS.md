# Cargar productos desde fotos del puesto

Regla de oro: **producto = marca + nombre exacto + tipo + tamaño + envase**. Si uno de los cinco no está confirmado,
no se publica. El mismo litro en vidrio o en plástico es otro producto con otro precio.

1. **Mirar toda la foto, no solo el frente.** `fotos.mjs zonas` parte cada foto en 6 zonas ampliadas: revísalas todas.
   Amplía con `fotos.mjs detalle` lo pequeño, tapado, de atrás, en repisas bajas o en los bordes.
2. **Inventario antes de buscar precios.** Tabla: foto, posición, marca, texto leído tal cual, tamaño, envase
   (vidrio, plástico, lata, bolsa, caja, molinillo), tapa, color de etiqueta, certeza (alta/media/baja).
   Incluye también lo que no se puede identificar.
3. **Buscar en este orden:** web del fabricante → distribuidor → supermercado (tope) → tienda naturista.
   - WooCommerce: `https://<web>/wp-json/wc/store/v1/products?per_page=100&page=N` (Olivos del Sur, Nutrimix).
   - VTEX (Plaza Vea, Wong, Metro): `https://<web>/api/catalog_system/pub/products/search/<texto>`. Su campo de envase
     suele estar mal («botella» para un frasco): confirma con el EAN.
   - Si una web bloquea robots, no la fuerces: usa otra fuente.
4. **Traer todas las presentaciones hermanas** (misma línea, todos los tamaños y envases), no solo la que parece.
   Descarga sus fotos y ponlas juntas con `fotos.mjs comparar`.
5. **Comparar el envase con la foto:** forma, tapa, color del borde de la etiqueta, texto. Ejemplo, Olivos del Sur:
   borde amarillo = «Aceite de Oliva», rojo = «Virgen», verde = «Extra Virgen»; 1 L extra virgen en plástico S/ 52.87
   y en vidrio S/ 56.86. Si la foto de la web muestra otro envase o etiqueta, ese precio no sirve.
6. **EAN:** si se lee el código de barras, valida el dígito de control y guárdalo en `ean`. Es la mejor prueba.
7. **Ficha:** `container` con el envase real, `presentation` completa («Botella de plástico 1 L»), `variantName` corto
   pero único; si dos variantes tienen el mismo tamaño, incluye el envase («1 L vidrio»). El build falla si se repite.
   `reference` con la URL de **esa** presentación. `reference.confirm: true` si el precio es viejo o indirecto.
8. **Imagen, en este orden:**
   - **Foto del fabricante**, si muestra **el mismo envase y etiqueta** que el del puesto (la web a veces tiene el diseño viejo):
     `fotos.mjs preparar <imagen> <id>`.
   - **Si no hay, o es de otro diseño:** que ChatGPT rehaga la foto del puesto como foto de estudio, con la foto real adjunta
     (`codex exec ... -i <foto>`, herramienta image_gen, fondo transparente, «reproduce la etiqueta tal cual, no inventes texto»).
     Revisa con zoom marca, tamaño, acidez y sellos contra la foto real; si cambió algo, se repite.
   - Termina siempre con `fotos.mjs normalizar <id> --desde <png>`: todas quedan del mismo tamaño y apoyadas a la misma altura.
   Mira el resultado: sin sellos de «agotado» ni trozos de otros productos.
9. **Verificar:** `npm run precios -- --consultar` compara tamaño, envase y precio con la web de origen. Todo aviso se resuelve.
10. **Informar** lo que no se identificó, con la foto y el lugar, para pedir una foto de frente y otra de la etiqueta de atrás.

Sin promesas de salud («cura», «refuerza defensas»), sin descuentos inventados, sin precio inventado.
Dudoso pero probable: crear con `active: false` y un comentario que diga qué falta confirmar.
