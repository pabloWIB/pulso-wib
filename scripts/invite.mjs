import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";
import { parseEnv } from "node:util";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const config = parseEnv(
  readFileSync(
    resolve(process.env.PULSO_ADMIN_ENV || "../WIB/.env.local"),
    "utf8",
  ),
);
const publicEnv = parseEnv(readFileSync(".env.local", "utf8"));
if (
  !config.SUPABASE_SERVICE_ROLE_KEY ||
  config.NEXT_PUBLIC_SUPABASE_URL !== publicEnv.NEXT_PUBLIC_SUPABASE_URL
)
  throw Error("Revisa el proyecto y la configuración local del administrador.");
const client = createClient(
  config.NEXT_PUBLIC_SUPABASE_URL,
  config.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const rl = createInterface({ input: process.stdin, output: process.stdout });
try {
  const email = (
    await rl.question("Correo verificado de la persona invitada: ")
  )
    .trim()
    .toLowerCase();
  if (
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
    email === config.OPERATOR_EMAIL?.trim().toLowerCase()
  )
    throw Error("Usa un correo nuevo, distinto del operador.");
  const { data, error } = await client.auth.admin.generateLink({
    type: "invite",
    email,
  });
  if (error) throw Error("No se pudo generar el alta. " + error.code);
  console.log(
    "Código privado de un solo uso para entregar únicamente al titular del correo:",
    data.properties.email_otp,
  );
} finally {
  rl.close();
}
