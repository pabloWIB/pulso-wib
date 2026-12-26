export default function Control({ room, me, partner, allowed, online, act }) {
  const taking = room.controller === me;
  const sent = room.requested_by === me;
  const share = () => act("share_control");
  if (room.controller)
    return (
      <div className="control">
        <strong>
          {taking
            ? "Tienes el control del ritmo"
            : partner + " controla el ritmo"}
        </strong>
        <button onClick={share}>
          {taking ? "Soltar control" : "Recuperar control compartido"}
        </button>
      </div>
    );
  if (room.requested_by)
    return (
      <div className="control" role="status">
        <strong>
          {sent
            ? "Esperando a " + partner
            : partner + " quiere controlar el ritmo"}
        </strong>
        <small>
          Solo quien guía inicia el ritmo y cambia los BPM. Ambos pueden pausar
          y parar.
        </small>
        <div>
          {!sent && (
            <button
              disabled={!allowed || !online}
              onClick={() => act("grant_control")}
            >
              Aceptar control
            </button>
          )}
          <button onClick={share}>
            {sent ? "Cancelar solicitud" : "Rechazar"}
          </button>
        </div>
      </div>
    );
  return (
    <div className="control">
      <strong>Ritmo compartido</strong>
      <button
        disabled={!allowed || !online}
        onClick={() => act("request_control")}
      >
        Pedir control
      </button>
    </div>
  );
}
