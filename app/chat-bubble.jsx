import { Reply } from "lucide-react";
import { useRef } from "react";
import { findOriginal } from "./reply.mjs";

export function Quote({ line }) {
  return (
    <span className="quoted">
      <b>{line.self ? "Tú" : line.name || "Tu pareja"}</b>
      <span>{line.excerpt}</span>
    </span>
  );
}

export default function ChatBubble({
  lines,
  index,
  allowed,
  onReply,
  onQuick,
}) {
  const start = useRef(null);
  const line = lines[index];
  const { self, request, name, value, quote } = line;
  const target = findOriginal(lines, index);
  function jump(e) {
    const node = e.currentTarget.closest(".chat").children[target];
    node.scrollIntoView({ block: "nearest" });
    node.focus({ preventScroll: true });
  }
  function begin(e) {
    if (e.pointerType === "mouse" || !e.isPrimary || e.target.closest("button"))
      return;
    start.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function reset(e) {
    start.current = null;
    e.currentTarget.style.removeProperty("--drag");
  }
  function move(e) {
    if (!start.current) return;
    const x = e.clientX - start.current.x,
      y = e.clientY - start.current.y;
    if (Math.abs(y) > Math.max(10, Math.abs(x))) return reset(e);
    e.currentTarget.style.setProperty(
      "--drag",
      Math.max(0, Math.min(x, 56)) + "px",
    );
  }
  function finish(e) {
    const origin = start.current;
    reset(e);
    if (
      origin &&
      e.clientX - origin.x >= 45 &&
      Math.abs(e.clientY - origin.y) < 35
    )
      onReply(line);
  }
  return (
    <div
      tabIndex={-1}
      className={"bubble " + (self ? "self " : "") + (request ? "request" : "")}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerCancel={reset}
      onPointerUp={finish}
    >
      <button
        className="reply-icon"
        aria-label="Responder"
        title="Responder"
        onClick={() => onReply(line)}
      >
        <Reply />
      </button>
      <small>
        {request
          ? self
            ? "Tú propones"
            : "Tu pareja propone"
          : self
            ? "Tú"
            : name || "Tu pareja"}
      </small>
      {quote &&
        (target >= 0 ? (
          <button
            className="jump-quote"
            aria-label="Ver mensaje original"
            onClick={jump}
          >
            <Quote line={quote} />
          </button>
        ) : (
          <Quote line={quote} />
        ))}
      <p>
        {self && request
          ? value.replace(/^.*? quiere que /, "Quieres que ")
          : value}
      </p>
      {request && !self && allowed && index === lines.length - 1 && (
        <div className="replies">
          {["Sí", "Más tarde", "No, gracias"].map((reply) => (
            <button key={reply} onClick={() => onQuick(line, reply)}>
              {reply}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
