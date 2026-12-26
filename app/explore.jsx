import { useState } from "react";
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
} from "lucide-react";

const topics = [
  ["Juego de roles", "Roles", Drama, 333],
  ["Pies", "Fetiches", Footprints, 273],
  ["Dominación consensuada", "Roles", Crown, 15],
  ["Antifaz", "Sentidos", EyeOff, 205],
  ["Lencería", "Fetiches", Shirt, 345],
  ["Voz y susurros", "Sentidos", AudioLines, 246],
  ["Masajes", "Sentidos", Hand, 26],
  ["Látex", "Fetiches", Diamond, 309],
  ["Cambio de roles", "Roles", Repeat2, 173],
];
const privateTopics = [
  ["Subir el prepucio", "Contacto", ArrowUp, 338],
  ["Bajar el prepucio", "Contacto", ArrowDown, 270],
  ["Tocar el glande", "Contacto", Fingerprint, 200],
  ["Tocar el ano", "Contacto", CircleDot, 16],
  ["Dedear el ano", "Contacto", Pointer, 315],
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
export default function Explore({ allowed, onRequest }) {
  const [filter, select] = useState("Todo"),
    [query, search] = useState("");
  const catalog = [...privateTopics, ...topics];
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
      <small>
        {allowed
          ? "Elige una acción para editarla y enviarla en el chat."
          : "Ambos deben confirmar para jugar."}
      </small>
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
              disabled={!allowed}
              onClick={() => onRequest(actions[name])}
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
    </section>
  );
}
