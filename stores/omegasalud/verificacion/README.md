# Verificación de textos de productos (interno, no se publica)

Esta carpeta no la lee la web: no está en `content/` ni en `public/`. Sirve para que cualquier persona o agente
sepa **de dónde sale cada afirmación** de una ficha y **qué no se debe decir**. Revisión inicial: 2026-12-13.

## Cómo usarla

1. Antes de escribir o editar una ficha, abre el archivo de su familia (tabla de abajo).
2. Si el producto es nuevo, añade su sección en ese archivo (o crea uno nuevo para una familia nueva) con el formato de abajo.
3. Lo que no tenga fuente no se publica. Si la fuente es solo la etiqueta, en la ficha se escribe «según la etiqueta».
4. Al cambiar de lote o de proveedor, vuelve a mirar la etiqueta: las marcas cambian fórmulas y sellos.

| Archivo | Productos |
|---|---|
| [coco.md](coco.md) | aceites de coco, crema, leche y agua de coco, azúcar de coco |
| [aceite-oliva.md](aceite-oliva.md) | todos los aceites de oliva, landing `/aceite-de-oliva`, aceituna botija, atún en aceite de oliva |
| [aceites-semillas.md](aceites-semillas.md) | ajonjolí/sésamo, sacha inchi, palta |
| [cosmeticos.md](cosmeticos.md) | ricino, rosa mosqueta |
| [suplementos.md](suplementos.md) | orégano en cápsulas, citrato de potasio y magnesio, Bioactive de coco, Saw Palm-etto |
| [endulzantes.md](endulzantes.md) | agave, stevias, panela, algarrobina |
| [miel-colmena.md](miel-colmena.md) | mieles, polen, landing `/miel-de-abeja` |
| [sal.md](sal.md) | sal de Maras, marina, del Himalaya |
| [vinagres.md](vinagres.md) | vinagre de manzana, con madre, balsámico |
| [despensa.md](despensa.md) | avena, granola, chía, linaza, cúrcuma, kión, maca, chocolate, crema de maní |

## Niveles de evidencia (usar siempre estas marcas)

- **[N] Norma**: lo dice una norma o autoridad (Codex Alimentarius, COI, FDA, EFSA, OMS, MINSA/DIGESA, INACAL).
- **[C] Ciencia sólida**: revisiones sistemáticas o consenso de organismos de salud.
- **[E] Estudios limitados**: pocos ensayos, pequeños o en animales. Se puede contar como curiosidad interna, **no** como beneficio en la web.
- **[T] Tradición**: uso ancestral o popular (Perú andino, amazónico, costeño, otras culturas). Vale como historia o costumbre («en Piura se toma…»), nunca como promesa de salud.
- **[M] Mito**: lo que se dice pero la evidencia contradice o no respalda. Útil para no repetirlo.
- **[R] Riesgo**: daño conocido (alergias, interacciones, intoxicaciones), aunque solo haya reportes de casos. Esto **sí** va en la ficha como precaución cuando aplica.
- **[Et] Etiqueta**: lo dice el envase o la marca; no lo verificamos por fuera. En la ficha: «según la etiqueta».

## Reglas para la web

- **Nada de propiedades curativas o preventivas** («reduce el colesterol», «antibacteriano», «detox», «refuerza las defensas», «apto para diabéticos»), aunque la etiqueta las diga.
  Base: la Ley 29571 (Código de Protección al Consumidor) y el D. Leg. 1044 (competencia desleal) exigen veracidad, y el INDECOPI sanciona publicidad de salud sin sustento.
  El artículo exacto del D. S. 007-98-SA sobre rotulado con propiedades medicinales no se pudo confirmar en línea: tratarlo como regla prudente, no como cita.
- Los usos tradicionales se cuentan como costumbre, con lugar y sin promesa: «En Piura la algarrobina se toma en jugos» y no «la algarrobina da energía».
- Las precauciones con respaldo ([R], [N]) sí se publican: menores de 1 año y miel, alérgenos, embarazo y suplementos, riñón y potasio.
- Octógonos (Ley 30021 y su manual): si el envase los lleva, se dicen en `properties` («alto en sodio (octógono)»).
- No copiar textos de otras tiendas. Las fichas de revendedores (Flora y Fauna, Biodeli, Mundo Natural) suelen exagerar.

## Formato de cada producto

```
## <id del archivo yml>
- Afirmación publicada → [nivel] fuente (enlace o «foto del envase»). Estado: ok / corregido / pendiente.
- Para la ficha (opcional): datos ciertos que se pueden usar.
- No decir: …
```

## Pendientes generales

- Confirmar en el puesto, con el envase en mano: sello orgánico de Steviasa, si la sal de Maras y la del Himalaya de Nutrimix son yodadas,
  ingredientes del vinagre balsámico y de la crema de coco de Olivos del Sur.

## Sección «¿Qué es?» (`about`), desde 2026-12-13

Solo en productos poco conocidos (agave, aceites de coco, palta, sacha inchi, ajonjolí tostado, crema y azúcar de coco, stevias, suplementos y cosméticos).
Explica qué es, de dónde sale y en qué se diferencia de lo parecido, en palabras simples. Mismas reglas: nada de promesas de salud; en suplementos, solo qué contiene.
Las fuentes de cada dato están en la sección «Ampliación» o en «Lo que se sabe» de cada familia.
