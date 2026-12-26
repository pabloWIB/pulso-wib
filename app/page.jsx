"use client";
import { useState, useEffect, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  AudioLines,
  Bell,
  BellOff,
  X,
  ArrowRight,
  Heart,
  LockKeyhole,
  Play,
  Pause,
  Copy,
  Send,
  Minus,
  Plus,
  LogOut,
  Volume2,
  Radio,
} from "lucide-react";
import { useBeat } from "./beat";
import { lastIncoming } from "./incoming.mjs";
import Explore from "./explore";
import ChatBubble, { Quote } from "./chat-bubble";
import { parseLine, quoteHeader } from "./reply.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const db =
  url && key
    ? createClient(url, key, { auth: { storageKey: "pulso-auth" } })
    : null;
const example = {
  id: "demo",
  title: "Medianoche",
  host: "demo",
  guest: "pareja",
  guest_ok: true,
  bpm: 72,
  messages: [],
};
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const requests = {
  "Más despacio, por favor": "bajes el ritmo",
  "Más suave": "lo hagas más suave",
  "Más intenso": "aumentes la intensidad",
  Cambiemos: "tomes el siguiente turno",
};
function Art() {
  return (
    <svg viewBox="-300 -230 600 460" className="art" aria-hidden="true">
      {Array.from({ length: 52 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${(i - 25) * 0.82}) scale(${0.48 + i * 0.016})`}
          d="M0 166 C-41 128 -218 27 -189 -86 C-165 -181 -53 -164 0 -83 C53 -164 165 -181 189 -86 C218 27 41 128 0 166Z"
          fill="none"
          stroke={i % 6 === 0 ? "#ffbed9" : "#ff327b"}
          strokeOpacity={0.35 + 0.65 * Math.sin((i * Math.PI) / 52)}
          strokeWidth="1.25"
        />
      ))}
    </svg>
  );
}
function Auth({ done }) {
  const [signup, set] = useState(false),
    [msg, note] = useState(""),
    [busy, wait] = useState(false);
  const activating = useRef(null);
  async function submit(e) {
    e.preventDefault();
    if (!db) return note("Falta configurar Supabase.");
    const f = new FormData(e.currentTarget);
    wait(true);
    try {
      const email = f.get("email").trim();
      const password = f.get("password");
      if (signup) {
        const temporary = createClient(url, key, {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
            storageKey: "pulso-activation",
          },
        });
        const retry =
          activating.current?.email === email &&
          activating.current?.token === f.get("activation").trim();
        const client = retry ? activating.current.client : temporary;
        if (!retry) {
          const { error: verification } = await client.auth.verifyOtp({
            email,
            token: f.get("activation").trim(),
            type: "invite",
          });
          if (verification)
            return note(
              "El código de alta no es válido o ya venció. Comprueba el correo y el código.",
            );
          activating.current = {
            client,
            email,
            token: f.get("activation").trim(),
          };
        }
        const { error: update } = await client.auth.updateUser({ password });
        if (update)
          return note("No se pudo guardar la contraseña. " + update.message);
        activating.current = null;
        await client.auth.signOut({ scope: "local" });
      }
      const { data, error } = await db.auth.signInWithPassword({
        email,
        password,
      });
      if (error) note(error.message);
      else if (data.session) done();
    } catch {
      note("No se pudo conectar.");
    } finally {
      wait(false);
    }
  }
  return (
    <form className="panel stack" onSubmit={submit}>
      <div className="tabs">
        {["Iniciar sesión", "Crear cuenta"].map((v, i) => (
          <button
            type="button"
            key={v}
            className={signup === !!i ? "active" : ""}
            onClick={() => {
              set(!!i);
              note("");
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <h2>{signup ? "Crea tu cuenta" : "Te damos la bienvenida"}</h2>
      {signup && (
        <label>
          Código de alta privado
          <input
            name="activation"
            required
            autoComplete="one-time-code"
            inputMode="numeric"
            placeholder="Código de un solo uso"
          />
          <small>
            Usa el código de alta del administrador. La invitación a la sala se
            usa después.
          </small>
        </label>
      )}
      <label>
        Correo electrónico
        <input
          required
          name="email"
          type="email"
          autoComplete="email"
          placeholder="tu@correo.com"
        />
      </label>
      <label>
        Contraseña
        <input
          required
          name="password"
          autoComplete={signup ? "new-password" : "current-password"}
          minLength={signup ? 12 : 1}
          title={signup ? "Al menos 12 caracteres" : undefined}
          type="password"
          placeholder={signup ? "Mínimo 12 caracteres" : "••••••••"}
        />
      </label>
      <label className="check">
        <input type="checkbox" required /> Tengo 18 años o más y participo por
        elección propia.
      </label>
      <button disabled={busy} className="primary">
        {signup ? "Crear cuenta" : "Entrar"} <ArrowRight />
      </button>
      {msg && <small role="status">{msg}</small>}
    </form>
  );
}
function Profile({ send, allowed }) {
  const [body, choose] = useState("Prefiero omitirlo");
  return (
    <details>
      <summary>Preferencias privadas</summary>
      <div className="stack">
        <label>
          Mi identidad
          <select>
            {["Prefiero omitirlo", "Mujer", "Hombre", "No binaria", "Otra"].map(
              (v) => (
                <option key={v}>{v}</option>
              ),
            )}
          </select>
        </label>
        <label>
          Anatomía que quiero tener en cuenta
          <select value={body} onChange={(e) => choose(e.target.value)}>
            {["Prefiero omitirlo", "Vulva", "Pene", "Otra"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Mis límites y preferencias{" "}
          {body !== "Prefiero omitirlo" && "(" + body + ")"}
          <textarea placeholder="Qué me gusta, qué prefiero evitar…" />
        </label>
        <small>
          Solo en esta pantalla. Se borra al salir. Comparte por chat lo que tú
          decidas.
        </small>
        <label>
          Preparar una señal
          <select
            key={body}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) send(e.target.value);
              e.target.value = "";
            }}
            disabled={!allowed}
          >
            <option value="">Elige para editar antes de enviar</option>
            {[
              "Prefiero menos presión",
              "¿Cambiamos de turno?",
              "Necesito una pausa",
              ...(body === "Vulva"
                ? [
                    "Solo contacto externo",
                    "Evitemos el contacto directo con el clítoris",
                  ]
                : body === "Pene"
                  ? [
                      "Evitemos el contacto directo con el glande",
                      "Prefiero un agarre más suave",
                    ]
                  : []),
            ].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
    </details>
  );
}
export default function Page() {
  const [user, setUser] = useState(null),
    [adult, accept] = useState(false),
    [invite, code] = useState(""),
    [rooms, list] = useState([]),
    [room, setRoom] = useState(null),
    [error, warn] = useState(""),
    [volume, vol] = useState(35),
    [offset, sync] = useState(0),
    [now, clock] = useState(0),
    [signal, custom] = useState(""),
    [alias, rename] = useState(""),
    [asking, ask] = useState(false),
    [draft, write] = useState(""),
    [replyTo, setReplyTo] = useState(null),
    [proposal, propose] = useState(""),
    [copied, copy] = useState(false);
  const last = useRef(0),
    current = useRef(null),
    chat = useRef(),
    blocked = useRef(false);
  const demo = room?.id === "demo",
    me = demo ? "demo" : user?.id,
    mine = room?.host === me,
    ready = mine ? room?.host_ok : room?.guest_ok;
  const peer = room?.[mine ? "guest_seen" : "host_seen"];
  const connected = demo || now - last.current < 15000;
  const online =
    demo || !!(connected && peer && now + offset - Date.parse(peer) < 15000);
  const allowed =
    connected && room?.host_ok && room?.guest_ok && !blocked.current;
  const start = allowed && room.started;
  const { unlock, notify, suspended } = useBeat(
    start,
    room?.bpm,
    offset,
    volume,
  );
  const [alerts, setAlerts] = useState(true);
  const priorChat = useRef(null);
  useEffect(() => {
    setAlerts(localStorage.getItem("pulso-chat-sound") !== "off");
  }, []);
  useEffect(() => {
    const previous = priorChat.current;
    priorChat.current = room ? { id: room.id, messages: room.messages } : null;
    if (!room || previous?.id !== room.id || !alerts || suspended) return;
    const incoming = lastIncoming(previous.messages, room.messages, me);
    if (incoming) notify(incoming.text.startsWith("✦ "));
  }, [room?.id, room?.messages, me, alerts, suspended, notify]);
  const name = alias.trim() || "Tu pareja";
  const lines = room?.messages.map((m) => parseLine(m, me)) || [];
  const header = quoteHeader(replyTo);
  const limit = (alias.trim() ? 375 : 400) - header.length;
  function chooseReply(line) {
    ask(false);
    setReplyTo(line);
    document.getElementById("message")?.focus();
  }
  const action = proposal
    .trim()
    .replace(/^quiero que\s+/i, "")
    .trim();
  const sentence = name + " quiere que " + action;
  const ownRequest =
    room?.messages.findLast((m) => m.text === "✦ " + room.cue)?.by === me &&
    !!room;
  useEffect(() => {
    if (me) rename(sessionStorage.getItem("pulso-name-" + me) || "");
  }, [me]);
  function chatLine(text) {
    return alias.trim() && text.length <= 375
      ? "💬 " + alias.trim() + "\n" + text
      : text;
  }
  async function signalChat(value, request = requests[value]) {
    const sent = await act("cue", value);
    if (sent && (demo || current.current === room.id)) {
      return act(
        "chat",
        request ? "✦ " + name + " quiere que " + request : chatLine(value),
      );
    }
  }
  function prepareRequest(value) {
    ask(true);
    propose(value);
    document.getElementById("message")?.focus();
  }
  async function submitMessage(e) {
    e.preventDefault();
    if (asking) {
      if (!allowed || !action) return;
      if (!(await signalChat(sentence, action))) return;
      propose((old) => (old === proposal ? "" : old));
      ask(false);
    } else if (draft.trim() && draft.length <= limit) {
      if (await act("chat", chatLine(header + draft.trim()))) {
        write((old) => (old === draft ? "" : old));
        setReplyTo((old) => (old === replyTo ? null : old));
      }
    }
  }
  function exit() {
    current.current = null;
    setRoom(null);
    custom("");
    ask(false);
    write("");
    setReplyTo(null);
    propose("");
    copy(false);
    code("");
    blocked.current = true;
    history.replaceState(null, "", location.pathname);
  }
  useEffect(() => {
    function readInvite() {
      const hash = location.hash.slice(1);
      if (uuid.test(hash)) {
        sessionStorage.setItem("invite", hash);
        history.replaceState(null, "", location.pathname);
      }
      code(sessionStorage.getItem("invite") || "");
    }
    readInvite();
    window.addEventListener("hashchange", readInvite);
    const sub = db?.auth.onAuthStateChange((event, s) => {
      setUser(s?.user ?? null);
      if (event === "SIGNED_OUT") {
        list([]);
        sessionStorage.removeItem("invite");
        accept(false);
        exit();
      }
    });
    return () => {
      window.removeEventListener("hashchange", readInvite);
      sub?.data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (!user || room || !adult) return;
    let active = true;
    db.from("pulso_rooms")
      .select("id,title")
      .eq("closed", false)
      .then(({ data, error }) => {
        if (active) {
          list(data || []);
          if (error)
            warn(
              "No se pudieron cargar las salas. Comprueba la instalación SQL.",
            );
        }
      });
    return () => {
      active = false;
    };
  }, [user, room?.id, adult]);
  function apply(r) {
    if (r.id !== current.current) return;
    if (r.closed) {
      exit();
      warn("Sala cerrada.");
      return;
    }
    setRoom((old) => (old?.id === r.id && old.rev > r.rev ? old : r));
  }
  async function act(op, val = "", id = room?.id) {
    if (op !== "ping") warn("");
    if (op === "stop" || op === "close") {
      blocked.current = true;
      setRoom((r) => ({
        ...r,
        started: null,
        guest_ok: demo,
        host_ok: false,
        cue: "",
      }));
    }
    if (["create", "join", "resume", "ready", "play"].includes(op)) unlock();
    if (op === "ready") {
      blocked.current = false;
    }
    if (demo) {
      if (op === "close") return exit();
      setRoom((r) => ({
        ...r,
        ...{
          ready: { host_ok: true },
          play: { started: new Date().toISOString() },
          pause: { started: null },
          tempo: { bpm: Math.max(40, Math.min(180, +val)) },
          cue: { cue: val },
          chat: { messages: [...r.messages, { by: me, text: val }].slice(-30) },
        }[op],
      }));
      return true;
    }
    const before = Date.now(),
      entering = ["join", "resume", "create"].includes(op);
    if (entering && id && !uuid.test(id))
      return warn("Revisa el enlace de invitación.");
    try {
      const { data, error } = await db
        .rpc("pulso_action", {
          op: op === "resume" ? "ping" : op,
          room: id || null,
          val: String(val),
        })
        .abortSignal(AbortSignal.timeout(8000));
      if (error) throw error;
      if (entering) {
        current.current = data.data.id;
        blocked.current = false;
        sessionStorage.removeItem("invite");
      }
      if (current.current !== data.data.id) return;
      last.current = Date.now();
      clock(last.current);
      if (entering || op === "ping")
        sync(Date.parse(data.time) - (before + last.current) / 2);
      apply(data.data);
      return true;
    } catch (e) {
      if (!entering && id !== current.current) return;
      if (e.message?.includes("Sala no disponible")) exit();
      warn(
        e.message?.includes("PGRST")
          ? "Revisa la instalación SQL."
          : e.message || "Sin conexión",
      );
    }
  }
  useEffect(() => {
    if (!room || demo) return;
    const id = room.id;
    const channel = db
      .channel("room-" + id)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "pulso_rooms",
          filter: "id=eq." + id,
        },
        (e) => apply(e.new),
      )
      .subscribe();
    const timer = setInterval(() => act("ping"), 4500);
    const watch = setInterval(() => clock(Date.now()), 500);
    function refresh() {
      if (!document.hidden) act("ping");
    }
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      clearInterval(watch);
      clearInterval(timer);
      db.removeChannel(channel);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [room?.id]);
  useEffect(() => {
    if (chat.current) chat.current.scrollTop = chat.current.scrollHeight;
  }, [room?.messages?.length, room?.messages?.at(-1)?.text]);
  function form(fn) {
    return (e) => {
      e.preventDefault();
      const f = e.currentTarget,
        v = f.elements.value.value.trim();
      if (v) {
        fn(v);
        f.reset();
      }
    };
  }
  return (
    <>
      <header>
        <svg className="spotlight" aria-hidden="true" viewBox="0 0 1000 600">
          <defs>
            <filter id="blur" x="-50%" y="-200%" width="200%" height="500%">
              <feGaussianBlur stdDeviation="48" />
            </filter>
          </defs>
          <ellipse
            cx="230"
            cy="100"
            rx="640"
            ry="70"
            transform="rotate(38 230 100)"
            filter="url(#blur)"
            fill="#ff3980"
          />
        </svg>
        <div className="logo">
          <AudioLines /> Pulso
        </div>
        {room ? (
          <button onClick={exit}>
            <LogOut /> Salir
          </button>
        ) : user ? (
          <button onClick={() => db.auth.signOut({ scope: "local" })}>
            Cerrar sesión
          </button>
        ) : (
          <button
            onClick={() =>
              document.querySelector(".landing .panel input")?.focus()
            }
          >
            <LockKeyhole /> Mi cuenta
          </button>
        )}
      </header>
      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}
      {!room ? (
        <main className="landing">
          <section className="discover">
            <div className="hero">
              <Art />
              <h1>
                Un ritmo <i>para dos.</i>
              </h1>
              <p>Chat privado y metrónomo compartido, estén donde estén.</p>
              <button
                className="link"
                onClick={() => {
                  warn("");
                  blocked.current = false;
                  sync(0);
                  setRoom(example);
                }}
              >
                <Play /> Probar el ritmo sin cuenta
              </button>
            </div>
            <Explore />
          </section>
          {!user ? (
            <Auth done={() => accept(true)} />
          ) : !adult ? (
            <div className="panel stack">
              <h2>Antes de entrar</h2>
              <p>Ambos pueden pausar o terminar la sesión cuando quieran.</p>
              <button className="primary" onClick={() => accept(true)}>
                Tengo 18 años o más y acepto entrar
              </button>
            </div>
          ) : (
            <div className="panel stack">
              <h2>Tu espacio</h2>
              <form
                className="stack"
                onSubmit={form((v) => act("create", v, null))}
              >
                <input
                  name="value"
                  aria-label="Nombre de sala"
                  placeholder="Nombre de la sala"
                  maxLength={48}
                  required
                />
                <button className="primary">
                  Crear sala <Plus />
                </button>
              </form>
              <form
                className="row"
                onSubmit={form((v) => act("join", "", v.split("#").pop()))}
              >
                <input
                  key={invite}
                  name="value"
                  defaultValue={invite}
                  placeholder="Pega la invitación"
                  aria-label="Invitación"
                  required
                />
                <button>Unirme</button>
              </form>
              {rooms.map((r) => (
                <button key={r.id} onClick={() => act("resume", "", r.id)}>
                  {r.title} <ArrowRight />
                </button>
              ))}
            </div>
          )}
        </main>
      ) : (
        <main className="session">
          <section className="panel stack center">
            <div className="room-heading">
              <h2>{room.title}</h2>
              <span>
                <Radio />{" "}
                {demo
                  ? "Demo local"
                  : !connected
                    ? "Reconectando…"
                    : online
                      ? "Ambos en línea"
                      : room.guest
                        ? "Tu pareja está ausente"
                        : "Esperando a tu pareja"}
              </span>
            </div>
            {!demo && !room.guest && (
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      location.origin + "/#" + room.id,
                    );
                    copy(true);
                  } catch {
                    warn("Permite copiar al portapapeles.");
                  }
                }}
              >
                <Copy />
                {copied ? "Enlace copiado" : "Copiar invitación"}
              </button>
            )}
            <div className="row tempo">
              <button
                disabled={!allowed}
                aria-label="Menos ritmo"
                onClick={() => act("tempo", room.bpm - 5)}
              >
                <Minus />
              </button>
              <div
                className={start ? "pulse" : ""}
                style={{ animationDuration: 60 / room.bpm + "s" }}
              >
                <Heart />
                {room.bpm}
                <small>BPM</small>
              </div>
              <button
                disabled={!allowed}
                aria-label="Más ritmo"
                onClick={() => act("tempo", room.bpm + 5)}
              >
                <Plus />
              </button>
            </div>
            <strong role="status">
              {ownRequest
                ? room.cue.replace(/^.*? quiere que /, "Quieres que ")
                : room.cue || "A tu ritmo"}
            </strong>
            <label className="row volume">
              <Volume2 />
              <input
                type="range"
                aria-label="Volumen local"
                value={volume}
                onChange={(e) => vol(+e.target.value)}
              />
              {volume}%
            </label>
            {start && suspended && (
              <button onClick={unlock}>Reactivar sonido</button>
            )}
            {allowed ? (
              <button
                className="primary"
                onClick={() => act(start ? "pause" : "play")}
              >
                {start ? (
                  <>
                    <Pause />
                    Pausar
                  </>
                ) : (
                  <>
                    <Play />
                    Iniciar ritmo
                  </>
                )}
              </button>
            ) : (
              <button
                disabled={!online || (ready && !blocked.current)}
                className="primary"
                onClick={() => act("ready")}
              >
                {ready && !blocked.current
                  ? "Esperando a tu pareja"
                  : "Estoy de acuerdo"}
              </button>
            )}
            <button className="stop" onClick={() => act("stop")}>
              Parar y retirar consentimiento
            </button>
            {!demo && (
              <small>
                Salir deja la sala activa. Para detener el ritmo de ambos, pulsa
                Parar.
              </small>
            )}
          </section>
          <section className="panel stack communication">
            <div className="room-heading">
              <h2>Señales</h2>
              <button
                className="jump"
                onClick={() => document.getElementById("message").focus()}
              >
                Ir al chat
              </button>
            </div>
            <div className="signal-grid">
              {["Más despacio, por favor", "Ya casi", "Ya me vine"].map((v) => (
                <button
                  key={v}
                  disabled={!allowed}
                  onClick={() => signalChat(v)}
                >
                  {v}
                </button>
              ))}
              {[
                "Más suave",
                "Más intenso",
                "Así está bien",
                "Cambiemos",
                "¿Todo bien?",
              ].map((v) => (
                <button
                  key={v}
                  disabled={!allowed}
                  onClick={() => signalChat(v)}
                >
                  {v}
                </button>
              ))}
            </div>
            <form
              className="cue-form"
              onSubmit={form((v) => {
                custom(v);
                signalChat(v, null);
              })}
            >
              <textarea
                name="value"
                maxLength={80}
                rows={2}
                required
                id="cue"
                placeholder="Señal personalizada"
                aria-label="Señal personalizada"
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    if (allowed) e.currentTarget.form.requestSubmit();
                  }
                }}
              />
              <button disabled={!allowed}>
                <Send /> Enviar
              </button>
            </form>
            {signal && (
              <button
                disabled={!allowed}
                onClick={() => signalChat(signal, null)}
              >
                {signal}
              </button>
            )}
            <details>
              <summary>Explorar fantasías y fetiches</summary>
              <Explore inRoom allowed={allowed} onRequest={prepareRequest} />
            </details>
            <div className="room-heading chat-heading">
              <h2>Chat</h2>
              <button
                className="jump"
                aria-pressed={alerts}
                aria-label={
                  alerts ? "Silenciar chat" : "Activar sonido del chat"
                }
                onClick={() => {
                  if (!alerts) {
                    unlock();
                    notify();
                  }
                  setAlerts(!alerts);
                  localStorage.setItem(
                    "pulso-chat-sound",
                    alerts ? "off" : "on",
                  );
                }}
              >
                {alerts ? <Bell /> : <BellOff />}
                {alerts ? "Con sonido" : "Silenciado"}
              </button>
            </div>
            <label className="alias">
              Mi apodo
              <input
                value={alias}
                maxLength={20}
                placeholder="Opcional"
                autoComplete="off"
                onChange={(e) => {
                  const next = e.target.value;
                  rename(next);
                  sessionStorage.setItem("pulso-name-" + me, next);
                }}
              />
            </label>
            <div ref={chat} className="chat" aria-live="polite">
              {!room.messages.length && (
                <small>
                  {demo
                    ? "Prueba local, sin otra persona."
                    : "Solo quedan los últimos 30 mensajes hasta cerrar la sala."}
                </small>
              )}
              {lines.map((line, index) => (
                <ChatBubble
                  key={index}
                  lines={lines}
                  index={index}
                  allowed={allowed}
                  onReply={chooseReply}
                  onQuick={(source, reply) =>
                    act("chat", chatLine(quoteHeader(source) + reply))
                  }
                />
              ))}
            </div>{" "}
            <div className="tabs">
              <button
                aria-pressed={!asking}
                className={!asking ? "active" : ""}
                onClick={() => ask(false)}
              >
                Mensaje
              </button>
              <button
                aria-pressed={asking}
                className={asking ? "active" : ""}
                disabled={!allowed}
                onClick={() => prepareRequest(proposal)}
              >
                Quiero que…
              </button>
            </div>
            {asking && (
              <small className="preview">
                {action
                  ? "Tu pareja leerá «" + sentence + "»"
                  : "Completa la frase. Tu pareja decide si acepta."}
              </small>
            )}
            {!asking && replyTo && (
              <div className="reply-preview">
                <Quote line={replyTo} />
                <button
                  aria-label="Cancelar respuesta"
                  onClick={() => setReplyTo(null)}
                >
                  <X />
                </button>
              </div>
            )}
            {!asking && draft.length > limit && (
              <small role="alert">
                Acorta el mensaje a {limit} caracteres para enviarlo.
              </small>
            )}
            <form className="row" onSubmit={submitMessage}>
              <input
                id="message"
                name="value"
                maxLength={asking ? 48 : limit}
                value={asking ? proposal : draft}
                onChange={(e) =>
                  asking ? propose(e.target.value) : write(e.target.value)
                }
                placeholder={
                  asking
                    ? "bajes el ritmo"
                    : replyTo
                      ? "Escribe tu respuesta"
                      : "Escribe un mensaje"
                }
                onKeyDown={(e) => {
                  if (e.key === "Escape" && !asking) setReplyTo(null);
                }}
                aria-label={asking ? "Petición" : "Mensaje"}
              />
              <button
                disabled={asking ? !allowed || !action : draft.length > limit}
                aria-label={asking ? "Enviar petición" : "Enviar mensaje"}
              >
                <Send />
              </button>
            </form>
            <Profile
              allowed={allowed}
              send={(v) => {
                const input = document.getElementById("cue");
                input.value = v;
                input.focus();
              }}
            />
            <button
              onClick={() => {
                if (demo || confirm("¿Cerrar para ambos y borrar el chat?"))
                  act("close");
              }}
            >
              {demo ? "Terminar demo" : "Cerrar sala para ambos"}
            </button>
          </section>
        </main>
      )}
      <footer>
        <span>18+ &nbsp; Participación voluntaria</span>
      </footer>
    </>
  );
}
