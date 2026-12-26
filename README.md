# Pulso

Una sala privada para dos personas adultas. Next.js, Supabase Auth, PostgreSQL, Realtime y Web Audio. La demo funciona sin cuenta ni base de datos.

[Abrir Pulso](https://pulso.wiblabs.com.co) | [Guía de uso](#primera-sesión) | [Operación y recuperación](docs/operacion.md) | [SQL completo](supabase/pulso.sql)

## Primera sesión

1. Cada persona activa su propia cuenta con un [código de alta](#alta-privada).
2. Una persona elige un nombre de sala, pulsa **Crear sala** y comparte **Copiar invitación** por un canal privado. La otra abre el enlace y pulsa **Unirme**.
3. Escriban sus apodos en **Chat y juego**. Cada persona pulsa **Estoy de acuerdo** en su teléfono. Cualquiera puede iniciar el ritmo una vez que ambos confirmen.
4. En **Jugar en el chat**, elijan una propuesta, revisen la frase y envíenla. Para cambiar quién guía el ritmo, pulsen **Pedir control**. La otra persona puede aceptar o rechazar la solicitud.
5. **Pausar** silencia el ritmo. **Parar y retirar consentimiento** también cancela el turno y las confirmaciones. **Salir** deja la sesión activa. Para terminarla, pulsen **Cerrar sala para ambos**.

## Desarrollo

Con Node 24, ejecuta `npm ci`, copia `.env.example` a `.env.local` y ejecuta `npm run dev`. Abre http://localhost:3000. Para probar la interfaz sin configurar Supabase, elige **Probar el ritmo sin cuenta**.

| Variable | Valor |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | URL del proyecto |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Clave pública publishable o anon |
| NEXT_PUBLIC_SITE_URL | Origen HTTPS definitivo para las tarjetas sociales |

Toda variable NEXT_PUBLIC se entrega al navegador al compilar. Nunca uses service_role, sb_secret, contraseñas de base de datos ni tokens de administración. Mantén .env.local fuera de Git. La protección de datos depende de los permisos y de RLS.

## Instalación en Supabase

1. Si compartes proyecto con otra aplicación, las cuentas y políticas de Auth también se comparten. Antes de habilitar registros, revisa las políticas para authenticated en las demás tablas, Storage, funciones y disparadores de alta. Una cuenta de Pulso puede iniciar sesión en cualquier cliente del mismo proyecto. Mantén el registro restringido hasta comprobar el aislamiento.
2. Ejecuta [pulso.sql](supabase/pulso.sql) completo en SQL Editor con el propietario del proyecto. Crea public.pulso_rooms y public.pulso_action, restringe los permisos y añade la tabla a supabase_realtime. Requiere la publicación estándar de Supabase. Puedes repetir el script sobre esta versión.
3. Mantén activo el proveedor de correo y desactivado el registro abierto. El alta por código no requiere cambios en las redirecciones de Ops.
4. Verifica [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes) con dos navegadores. Activa una cuenta por persona, crea una sala, copia el enlace de invitación, ábrelo en el otro navegador y pulsa **Unirme**.
5. Confirmen ambos, inicien el ritmo y prueben los cambios de BPM, el chat, las señales y la parada desde ambos dispositivos. Comprueba que una tercera cuenta no entra. Prueba salir durante más de 15 segundos y volver a la misma sala.

## Continuidad de la sesión

Si instalaste la primera versión, vuelve a ejecutar [pulso.sql](supabase/pulso.sql) en Ops y recarga ambos teléfonos. Las salas existentes se conservan. Cambiar de aplicación o pulsar **Salir** deja el ritmo activo para la otra persona. Abre la misma sala para retomar el ritmo y los BPM. Un teléfono puede suspender el sonido en segundo plano. Al regresar, pulsa **Reactivar sonido** si aparece. La ausencia se indica tras 15 segundos sin actualizaciones. La sesión conserva ambas confirmaciones hasta que se pulse **Parar**, se cierre la sala o caduque. Una orden enviada sin conexión puede no llegar al otro teléfono.

## Alta privada

1. En una terminal de confianza dentro del proyecto ejecuta `node scripts/invite.mjs` para cada persona que necesite cuenta. El script usa la configuración administrativa de `../WIB/.env.local` o la ruta de `PULSO_ADMIN_ENV` y verifica que el proyecto coincida con `.env.local`. La clave administrativa solo se utiliza localmente.
2. Escribe un correo nuevo cuyo titular hayas verificado. Evita cuentas de administración. El script genera un código de un solo uso y lo muestra en la terminal. No envía correos. Entrégalo solo al titular por un canal privado.
3. En **Crear cuenta**, introduce el código, el mismo correo y una contraseña de al menos 12 caracteres. Después usa **Iniciar sesión**. El enlace de sala se comparte por separado.

## Uso y privacidad

- Desliza una burbuja hacia la derecha o pulsa su flecha para responder. Puedes cancelar la cita con la X o Escape sin perder el borrador. La respuesta conserva un extracto de hasta 80 caracteres. Toca la cita para volver al original mientras siga en los últimos 30 mensajes. Si hay varios mensajes idénticos del mismo autor, se abre la coincidencia anterior más reciente. La cita comparte el límite de 400 caracteres con el texto y el apodo.

- El chat emite un aviso breve al recibir un mensaje y dos al recibir una petición. La campana permite silenciar solo el chat. La preferencia se guarda en este navegador. Al reactivar el sonido se oye una muestra. El teléfono puede suspender el audio cuando se bloquea o cambia de aplicación.

- En **Chat y juego**, escribe tu apodo. Se guarda en la sala y en la pestaña. Si no escribes ninguno, se muestra Jugador 1 o Jugador 2. Ambos ven la misma frase. Ejemplo «Alex quiere que Dani baje el ritmo». La adaptación automática cubre formas frecuentes. Revisa la vista previa antes de enviar.
- Abre **Jugar en el chat** y elige una acción o pulsa **Pedir** para escribirla. Puedes modificar el borrador antes de enviarlo. La otra persona puede responder y seguir conversando. Aceptar una petición de chat no cambia los controles.
- El nombre sirve para reconocer la sala. El UUID aleatorio del fragmento del enlace permite al primer invitado autenticado ocupar la segunda plaza. Comparte el enlace por un canal de confianza. Si se filtra, cierra la sala y crea otra. La pareja queda vinculada por sala durante 24 horas.
- Ambos controlan el ritmo entre 40 y 180 BPM de forma predeterminada. Pulsa **Pedir control** y espera a que tu pareja acepte. Solo quien guía puede iniciar el ritmo y cambiar los BPM. Cualquiera puede pausar, restablecer el control compartido o parar. Parar cancela el turno y retira ambas confirmaciones. Actualiza pulso.sql para habilitar el control por turnos y los apodos compartidos en instalaciones anteriores.
- El audio se calcula según la hora del servidor y puede variar con la latencia y la suspensión del navegador. Los clientes envían una actualización cada 4,5 segundos. El estado se recupera también con estas respuestas si falla Realtime.
- **Salir** permite regresar. **Cerrar sala para ambos** borra el chat activo, la señal y el título. La sala conserva identificadores y tiempos hasta la limpieza. Los últimos 30 mensajes, el título y la señal se almacenan sin cifrado de extremo a extremo. Los administradores y las copias de seguridad pueden conservar datos. Al caducar se bloquea el acceso y la siguiente creación elimina filas vencidas. Para borrado periódico, programa `delete from public.pulso_rooms where expires <= now()` desde un proceso administrativo.
- Para un lanzamiento abierto revisa además límites de tráfico, abuso, cuotas de Realtime, retención y moderación. Este proyecto está pensado para un piloto privado.

## Publicación

La rama `main` de [pabloWIB/pulso-wib](https://github.com/pabloWIB/pulso-wib) está vinculada al proyecto `pulso-wib` de Vercel, equipo `pablowib`. Los cambios enviados a esa rama activan el despliegue. El dominio público es [pulso.wiblabs.com.co](https://pulso.wiblabs.com.co). El favicon y la [tarjeta social](https://pulso.wiblabs.com.co/opengraph-image.png) son de WIB. Los cambios de SQL se aplican por separado en Supabase.

## Pruebas

- `npm test` ejecuta el SQL dos veces y prueba permisos, cupo, consentimiento, límites, desconexión y cierre en PGlite con Auth simulado.
- Para probar la demo ejecuta `npx playwright install chromium`, luego `npm run build` y `npm start -- -p 3045`. En otra terminal ejecuta `node tests/browser.mjs`. También puedes definir CHROME_PATH para usar Chromium instalado. Estas pruebas no validan un servidor Supabase en vivo.

Para probar con Supabase real, inicia la versión compilada con `npm start -- -H 127.0.0.1 -p 3056`. En otra terminal con Chromium de Playwright instalado, define `PULSO_LIVE_TEST=yes` y ejecuta `node tests/live.mjs`. Genera dos altas temporales, comprueba la sala, los eventos WebSocket y el chat y elimina esas cuentas al finalizar.

## Referencias de diseño

Adaptaciones propias de [Moving Border](https://ui.aceternity.com/components/moving-border) y [Spotlight](https://ui.aceternity.com/components/spotlight) con CSS y SVG. Corazón vectorial original. La tarjeta social es la imagen original de WIB. [Paired](https://www.paired.com/) inspiró los intercambios breves.
