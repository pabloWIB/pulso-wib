import { useRef, useState } from "react";
import {
  Search,
  Drama,
  Footprints,
  Crown,
  EyeOff,
  Shirt,
  AudioLines,
  Hand,
  Diamond,
  Repeat2,
  ArrowUp,
  ArrowDown,
  Fingerprint,
  CircleDot,
  Pointer,
  X,
} from "lucide-react";

const topics = [
  [
    "Juego de roles",
    "Roles",
    Drama,
    333,
    "¿Qué personaje adulto te gustaría interpretar?",
  ],
  [
    "Pies",
    "Fetiches",
    Footprints,
    273,
    "¿Te interesa incluir los pies en un masaje?",
  ],
  [
    "Dominación consensuada",
    "Roles",
    Crown,
    15,
    "¿Te interesa hablar de quién toma la iniciativa y con qué límites?",
  ],
  [
    "Antifaz",
    "Sentidos",
    EyeOff,
    205,
    "¿Te gustaría probar un antifaz y acordar cómo parar?",
  ],
  [
    "Lencería",
    "Fetiches",
    Shirt,
    345,
    "¿Hay alguna prenda que te gustaría elegir en pareja?",
  ],
  [
    "Voz y susurros",
    "Sentidos",
    AudioLines,
    246,
    "¿Prefieres escuchar susurros o una voz firme?",
  ],
  [
    "Masajes",
    "Sentidos",
    Hand,
    26,
    "¿Qué zonas te gustaría incluir o evitar en un masaje?",
  ],
  ["Látex", "Fetiches", Diamond, 309, "¿Te atrae la estética del látex?"],
  [
    "Cambio de roles",
    "Roles",
    Repeat2,
    173,
    "¿Te gustaría cambiar de rol por turnos?",
  ],
];
const privateTopics = [
  [
    "Subir el prepucio",
    "Contacto",
    ArrowUp,
    338,
    "¿Te gustaría subir el prepucio?",
  ],
  [
    "Bajar el prepucio",
    "Contacto",
    ArrowDown,
    270,
    "¿Te gustaría bajar el prepucio?",
  ],
  [
    "Tocar el glande",
    "Contacto",
    Fingerprint,
    200,
    "¿Te gustaría tocar el glande?",
  ],
  [
    "Tocar el ano",
    "Contacto",
    CircleDot,
    16,
    "¿Te gustaría tocar el ano por fuera?",
  ],
  [
    "Dedear el ano",
    "Contacto",
    Pointer,
    315,
    "¿Te gustaría probar la penetración anal con un dedo?",
  ],
];
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const actions = {
  "Juego de roles": "elijas un personaje para el juego",
  "Dominación consensuada": "tomes la iniciativa",
  Pies: "propongas un masaje de pies",
  Masajes: "elijas un masaje",
  Antifaz: "pruebes el antifaz",
  Lencería: "elijas una prenda",
  Látex: "elijas un accesorio de látex",
  "Voz y susurros": "hables en susurros",
  "Cambio de roles": "tomes el siguiente turno",
  "Subir el prepucio": "subas el prepucio",
  "Bajar el prepucio": "bajes el prepucio",
  "Tocar el glande": "toques el glande",
  "Tocar el ano": "toques el ano",
  "Dedear el ano": "pruebes la estimulación anal con un dedo",
};
export default function Explore({ inRoom, allowed, onRequest }) {
  const [filter, select] = useState("Todo"),
    [query, search] = useState(""),
    [item, pick] = useState(topics[0]);
  const dialog = useRef(null);
  const catalog = inRoom ? [...privateTopics, ...topics] : topics;
  const shown = catalog.filter(
    ([name, kind]) =>
      (filter === "Todo" || kind === filter) &&
      normalize(name).includes(normalize(query.trim())),
  );
  return (
    <section className="catalog">
      <div className="tools">
        <h2>Explorar</h2>
        <label>
          <Search />
          <input
            aria-label="Buscar fantasías"
            placeholder="Buscar fantasías"
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </div>
      <div className="filters">
        {["Todo", ...new Set(catalog.map((t) => t[1]))].map((f) => (
          <button key={f} aria-pressed={filter === f} onClick={() => select(f)}>
            {f}
          </button>
        ))}
      </div>
      <div className="tiles">
        {shown.map((t) => {
          const [name, kind, Icon, hue] = t;
          return (
            <button
              key={name}
              aria-label={name}
              style={{ "--h": hue }}
              onClick={() => {
                pick(t);
                dialog.current.showModal();
              }}
            >
              <Icon aria-hidden />
              <small>{kind}</small>
              <b>{name}</b>
            </button>
          );
        })}
      </div>
      {!shown.length && (
        <p>Sin resultados. Prueba otra búsqueda o selecciona Todo.</p>
      )}
      <dialog ref={dialog} aria-label="Tema de conversación">
        <div className="stack">
          <div className="tools">
            <h2>{item[0]}</h2>
            <button aria-label="Cerrar" onClick={() => dialog.current.close()}>
              <X />
            </button>
          </div>
          <p>{item[4]}</p>
          <small>
            {inRoom
              ? allowed
                ? "Puedes editar la pregunta antes de enviarla."
                : "Ambos deben confirmar para preparar una señal."
              : "Puedes proponer esta pregunta desde Señales en una sala. La selección es privada."}
          </small>
          {inRoom && (
            <button
              className="primary"
              disabled={!allowed}
              onClick={() => {
                dialog.current.close();
                const input = document.getElementById("cue");
                input.value = item[4];
                input.focus();
              }}
            >
              Preparar señal
            </button>
          )}
          {inRoom && (
            <button
              disabled={!allowed}
              onClick={() => {
                dialog.current.close();
                onRequest(actions[item[0]] || "");
              }}
            >
              Pedir en el chat
            </button>
          )}
        </div>
      </dialog>
    </section>
  );
}
