# Pedidos por WhatsApp

1. El cliente pide en la web con su nombre y celular.
2. Desde el WhatsApp de la tienda le sale el **resumen del pedido**.
3. Enseguida, un segundo mensaje: si nunca mandó su ubicación, **se la pide**; si ya la mandó,
   **pregunta si es la misma** y le muestra la última.
4. Si manda una ubicación, se guarda para su próxima compra y reemplaza la anterior.
5. De ahí sigue **una persona** en el mismo chat: hora de entrega, pago, etc. El sistema no responde más.

Los textos se editan en `stores/<tienda>/store.yml` → `messages`.

## Qué se guarda

- Solo la última ubicación (pin, ubicación en vivo o enlace de Google Maps) de quien hizo un pedido en los
  últimos 7 días. Una dirección **escrita como texto no se guarda**: queda en el chat.
- Los demás mensajes pasan por `/api/whatsapp` y se descartan sin guardarse ni registrarse.
- La ubicación solo se envía por WhatsApp al celular del propio cliente; la web nunca la muestra.

## Conectarlo (una vez por tienda)

1. Evolution con dirección HTTPS pública: `cloudflare.json` → `EVOLUTION_API_URL` y
   `EVOLUTION_INSTANCE_NAME` (la instancia creada se llama `omegasalud`).
2. En `.secrets`: `EVOLUTION_API_TOKEN` y `WHATSAPP_WEBHOOK_TOKEN` (`openssl rand -hex 24`).
3. `npm run db:migrate` (migración 0005) y luego `npm run deploy`.
4. Vincular WhatsApp con el QR.
5. Activar el aviso de mensajes en Evolution:

```bash
curl -X POST "$EVOLUTION_API_URL/webhook/set/omegasalud" -H "apikey: $EVOLUTION_API_TOKEN" \
  -H 'Content-Type: application/json' -d '{"webhook":{"enabled":true,
  "url":"https://TIENDA/api/whatsapp","events":["MESSAGES_UPSERT"],"webhookByEvents":false,
  "headers":{"Authorization":"Bearer WHATSAPP_WEBHOOK_TOKEN"}}}'
```
