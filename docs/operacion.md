# Operación y recuperación de Pulso

## Dónde está cada parte

| Componente | Ubicación | Qué conserva |
| --- | --- | --- |
| Código | [GitHub](https://github.com/pabloWIB/pulso-wib), rama `main` | Aplicación, scripts, pruebas y SQL |
| Producción | [Vercel](https://vercel.com/pablowib/pulso-wib) | Compilación y variables públicas |
| DNS | Zona `wiblabs.com.co` de Cloudflare | CNAME `pulso` al destino que indica Vercel, solo DNS |
| Cuentas y salas | Proyecto Supabase compartido con Ops | Auth, tabla `public.pulso_rooms`, función `public.pulso_action` y publicación `supabase_realtime` |

La web funciona con el equipo local apagado. Eliminar una copia local no elimina el repositorio remoto, el despliegue ni las salas. GitHub no contiene las credenciales administrativas ni una copia de la base de datos.

## Recuperar una copia para trabajar

En PowerShell, desde una carpeta de trabajo, con Node 24 y Git instalados, ejecuta

```powershell
git clone https://github.com/pabloWIB/pulso-wib.git
Set-Location pulso-wib
npm.cmd ci
Copy-Item -LiteralPath .env.example -Destination .env.local
```

Completa las tres variables de [configuración](../README.md#desarrollo) en `.env.local`. Obtén la URL y la clave pública del proyecto correcto en Supabase o Vercel. El origen de producción es `https://pulso.wiblabs.com.co`. Puedes probar la demo sin credenciales. Usa `npm.cmd run dev` para iniciar la web local.

Para administrar invitaciones desde otra ubicación, define `PULSO_ADMIN_ENV` en la terminal con la ruta al archivo de administración de confianza. Debe contener la URL del mismo proyecto, `SUPABASE_SERVICE_ROLE_KEY` y el correo de operador en `OPERATOR_EMAIL`. Mantén ese archivo fuera del repositorio. No copies su contenido a Vercel ni al navegador. Ejecuta `node scripts/invite.mjs` y sigue el [alta privada](../README.md#alta-privada).

## Actualizaciones

1. Revisa `git status --short` y ejecuta `npm.cmd test` y `npm.cmd run build`. Las [pruebas del navegador](../README.md#pruebas) incluyen vista móvil, citas y catálogo.
2. Si cambió el esquema, revisa el [SQL completo](../supabase/pulso.sql) y aplícalo en el proyecto correcto antes de activar la función que depende de él. Para comprobar la instalación de turnos sin leer mensajes, ejecuta la consulta de abajo. Deben aparecer cuatro filas.
3. Revisa `git diff --cached` antes de confirmar. Excluye archivos de entorno, tokens, códigos de alta, enlaces de sala, capturas privadas y datos de prueba.
4. Al publicar en `main`, comprueba el estado **Ready** en Vercel y abre el dominio en una ventana privada. Una reversión de Vercel afecta al código desplegado. Los cambios de base de datos deben evaluarse por separado.

```sql
select column_name
from information_schema.columns
where table_schema = 'public' and table_name = 'pulso_rooms'
and column_name in ('host_alias', 'guest_alias', 'controller', 'requested_by')
order by column_name;
```

## Diagnóstico

| Síntoma | Comprobación |
| --- | --- |
| Está esperando la confirmación | Verifica que ambos estén en la misma sala y que cada uno haya pulsado **Estoy de acuerdo**. |
| No puedo cambiar los BPM | Revisa quién tiene el turno. Pulsa **Recuperar control compartido** si deseas cancelar la cesión. |
| No veo **Pedir control** | Actualiza ambos navegadores y comprueba las cuatro columnas anteriores. |
| El sonido no vuelve al regresar | Comprueba el volumen local, la campana de chat y **Reactivar sonido**. Algunos móviles suspenden Web Audio en segundo plano. |
| El chat tarda varios segundos | Revisa que `pulso_rooms` esté en `supabase_realtime`. La consulta periódica también recupera el estado, aunque el WebSocket esté desconectado. |
| Una invitación de sala no funciona | Verifica que la cuenta esté activa, que el enlace conserve el fragmento y que la sala siga abierta, sin otra persona ocupando la segunda plaza. |

## Verificación del 26 de diciembre de 2026

En producción se usaron dos cuentas temporales en sesiones aisladas de Chromium. Se comprobaron el alta, el acceso, la invitación, la pausa, el cambio de BPM, la vuelta a la sala, el chat en ambas direcciones, las citas, los avisos, los apodos y la cesión y recuperación de control. Se verificaron eventos de Realtime, se cerró la sala y se eliminaron las dos cuentas de prueba. La prueba de navegador no garantiza que todos los teléfonos reproduzcan audio con la pantalla bloqueada.
