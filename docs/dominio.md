# Dominio de OmegaSalud

El dominio elegido y comprado es **omegasalud.net**. La comparativa siguiente es histórica.

## Estudio previo

Consultado el 2026-12-12. Disponibilidad: whois/RDAP y Cloudflare. Precios: API de Cloudflare Registrar
(cuenta JG) y API pública de Porkbun, ambas en vivo. Precios en USD, sin impuestos.

## Veredicto

`.store` es caro en todos lados: el primer año es una oferta y la renovación ronda los US$42–44, porque
ese precio lo fija el registro de `.store`, no el registrador. Lo más barato a largo plazo es un `.com`
en **Cloudflare**: **US$11,17 al año, igual el primero que los siguientes**. Además la tienda ya está
en esa cuenta, así que conectar el dominio al Worker es inmediato.

**Recomendado:** `tiendaomegasalud.com` u `omegasaludperu.com` en Cloudflare (US$33,51 por 3 años).
`omegasalud.com` está tomado desde 2016 (registrado en NameBright, probablemente aparcado o en venta).

## Comparación (libres hoy)

| Dominio | Cloudflare 1.er año / renovación | Porkbun 1.er año / renovación | Total 3 años (más barato) |
|---|---|---|---|
| omegasalud.store | 4,99 / **42,20** | 2,57 / **43,77** | ~89 |
| omegasalud.online / .site | 4,99 / 27,70 | 1,96 / 28,84 | ~60 |
| omegasalud.xyz | 13,50 / 13,50 | 2,04 / 14,21 | ~30 (Porkbun) |
| omegasalud.net | 11,86 / 11,86 | 12,52 / 12,52 | ~36 |
| omegasalud.org | 8,50 / 11,20 | 7,98 / 11,84 | ~31 |
| **tiendaomegasalud.com / omegasaludperu.com** | **11,17 / 11,17** | 11,81 / 11,81 | **~34** |
| omegasalud.pe / .com.pe | no los vende | no los vende | ~S/ 350–400 (~US$95–110) |

Notas:
- `.org` sale barato pero da a entender organización sin fines de lucro; para una tienda conviene `.com`.
- `.xyz` es barato en Porkbun, pero transmite menos confianza en una tienda.
- `.pe` y `.com.pe` (Punto.pe y revendedores): unos S/110 el primer año y S/120–150 al renovar
  ([kom.pe](https://kom.pe/cuanto-cuesta-un-dominio-pe-en-2026-y-donde-comprarlo/),
  [impulsastudio.pe](https://impulsastudio.pe/blog/cuanto-cuesta-mantener-una-pagina-web-peru),
  [conit.pe](https://conit.pe/blog/dominio-pe-o-com-empresa-registrar)). Son los más caros de la lista.
- Un comparador dice que Spaceship renueva `.store` por ~US$20,68
  ([tldprice.org](https://tldprice.org/tld/store)), pero **no pude confirmarlo**: el sitio de Spaceship
  bloquea las consultas automáticas. Aun así, costaría el doble que un `.com` cada año.
- Cloudflare vende al costo (registro + tarifa ICANN, sin margen); el `.com` puede subir unos centavos
  si Verisign sube su tarifa mayorista.

## Qué falta verificar
- El precio de Spaceship para `.store` (revísalo en su web antes de decidir por `.store`).
- Si `omegasalud.com` está en venta y a qué precio (consulta en NameBright o con un broker).

## Nombres nuevos (libres en .com, Cloudflare US$11,17/año fijo)

Consultado 2026-12-12 en Cloudflare Registrar.

| Nombre | Idea |
|---|---|
| **qhalinatural.com** | *qhali* = sano, en quechua. Corto, peruano, fácil de recordar |
| qhalitienda.com | lo mismo, más claro que es tienda |
| **kallpanatural.com** | *kallpa* = fuerza, energía, en quechua |
| kallpasana.com | variante más corta |
| sumaqsalud.com | *sumaq* = rico, hermoso, en quechua |
| natuandes.com | natural + Andes |
| sanavidaperu.com | descriptivo, sin sorpresas |
| tienditasana.com | cercano, de barrio |
| puestonatural.com | refleja el puesto del mercado |
| huaycannatural.com / naturhuaycan.com | local; limita si se expande fuera de Huaycán |
| omegaviva.com | conserva «Omega» |
| mielyaceite.com | describe los productos estrella; limita si crece el catálogo |

Tomados: qhali, qhalisana, allinsalud, allinkawsay, raizsana, raizviva, verdeandino, andinatural,
bioandino, saludandina, vitandes, omeganatural, omegavida, pachasana, nutrinatura, sanaraiz, almasana (.com).

## Extensiones baratas al renovar (alternativas al .com)

| Extensión | Renovación | Comentario |
|---|---|---|
| .top | ~US$4,63 (Porkbun) | la más barata real, pero mala reputación (spam, filtros de correo). Cloudflare no la vende |
| .click | US$10,20 (Cloudflare) | barata, poco seria para una tienda |
| .com | US$11,17 (Cloudflare) | la que la gente escribe por defecto ← recomendada |
| .org | US$11,20 | suena a organización sin fines de lucro |
| .xyz | US$13,50 (Cloudflare) / 14,21 | barata, poca confianza |
| .me | US$16,56 | — |
| .info / .pro | ~US$21–22 | — |
| .lat / .uno | ~US$21–26 al renovar | primer año barato, renovación cara |
| .store / .shop / .online / .site / .tienda | US$28–48 al renovar | caras |

Libres en baratas: omegasalud.click (10,20), qhali.click (10,20), qhali.xyz (13,50), omegasalud.me (16,56).

## Decisión (2026-12-12)

Dominio elegido: **omegasalud.net** (Cloudflare, US$11,86/año fijo). Pendiente de compra por el dueño.
`omegasalud.com` es de HugeDomains (revendedor, registrado en 2016, nunca tuvo web) y lo venden en US$2.595.
Al comprar: cambiar `url` en `stores/omegasalud/store.yml`, conectar el dominio al Worker y crear
`evolution.omegasalud.net` para Evolution API.
