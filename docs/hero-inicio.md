# Portada de Omega Salud

La portada usa tres fondos de estudio y nueve envases independientes. Para modificar un envase basta con cambiar la imagen principal de la ficha correspondiente. Antes de generar otro fondo, revisar los archivos disponibles.

![Portada en móvil, en temas claro y oscuro](imagenes/hero-movil.jpg)

[Ver las tres escenas en escritorio](imagenes/hero-escritorio.jpg)

| Escena | Fondo sin envases | Configuración | Destino |
|---|---|---|---|
| Selección | [Esmeralda](../stores/omegasalud/public/images/uploads/hero-seleccion.webp) | [Productos y texto](../stores/omegasalud/content/hero/naturalmente-saludable.yml) | Catálogo de inicio |
| Dulzor natural | [Turquesa](../stores/omegasalud/public/images/uploads/hero-dulzor.webp) | [Productos y texto](../stores/omegasalud/content/hero/ofertas-temporada.yml) | Endulzantes |
| Aceite de oliva | [Oliva y dorado](../stores/omegasalud/public/images/uploads/hero-oliva.webp) | [Productos y texto](../stores/omegasalud/content/hero/pack-desayuno.yml) | Guía de aceite de oliva |

## Edición

Los productos se dibujan de atrás hacia delante, en el orden del YAML. Cada `id` apunta a un producto activo. `x` sitúa el centro del envase en porcentaje del ancho, `size` define el lado del recuadro transparente en porcentaje del alto de la escena y `floor` indica la distancia entre la base y el borde inferior. Las posiciones asumen el encuadre de [imágenes de producto](IMAGENES.md). `tone` controla el color de fondo y del botón.

En móvil el texto queda bajo la imagen. En escritorio y teléfonos en horizontal queda a la izquierda. El tema oscuro reduce el brillo del fondo. Los envases mantienen sus colores. El carrusel cambia cada ocho segundos hasta que se toca o se usa un control de navegación. Con movimiento reducido comienza en pausa.

Comprobar los tres destinos, las etiquetas, el espacio para los controles, el deslizamiento y el cambio de tema en móvil y escritorio. Revisar también el ancho mínimo de 320 px y la orientación horizontal.

## Instrucciones usadas para los fondos en ChatGPT

Texto común de las tres solicitudes en inglés.

Landscape 3:2 ultra realistic premium advertising studio backdrop for a natural food store. BACKGROUND ONLY. The middle 62% of the entire scene MUST be empty, clean and uncluttered for inserting three large products afterwards. Seamless cyclorama studio with flat level matte floor starting at 72% height, subtle shadows and realistic directional lighting from top left. No podium, NO bottles, containers, packaging, text, labels, people, logos, frame or lettering. Photographic commercial art direction, striking saturated colors, selective focus and realistic textures. Use ingredients as cropped decorative accents at the extreme edges, predominantly right, leave upper left very simple.

- **seleccion** · Luminous deep emerald jade green studio with pure rich green and teal gradient. Along the extreme right edge sculptural fresh avocado half with seed and glossy leaves, golden honey ribbon suspended looping near upper right, fresh green olives and dew drops scattered along floor left edge. Crisp diagonal sun rays and dappled foliage shadows, refreshing. No other fruit.
- **dulzor** · Vibrant turquoise aqua studio. Fresh cracked coconut with white flesh and a dramatic frozen splash of clear water at far right edge, a spiky blue agave leaf at lower left, a small coral pink accent reflection on floor, thin golden thread of honey and floating amber beads on extreme right. Crisp tropical sunlight and palm shadows.
- **oliva** · Rich warm yellow-green olive studio with luminous golden sunlight. Elegant dark olive branch with plump green olives and silvery leaves draping in from upper right, thin dramatic arc of translucent golden olive oil frozen in air along far right side, several olives on floor at extreme edges, warm sunset light and hard leaf shadows.
