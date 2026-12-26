import { ImageResponse } from "next/og";
export const size = { width: 1200, height: 630 };
export const alt = "Pulso · Un ritmo para dos";
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        background:
          "radial-gradient(ellipse at center,#99133f,#240718 68%,#120710)",
        color: "#fff5f8",
      }}
    >
      {Array.from({ length: 12 }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: 770 + 60 * i,
            height: 360 + i * 43,
            border: "2px solid #f93d794a",
            borderRadius: "50%",
            transform: "rotate(-14deg)",
          }}
        />
      ))}
      <span style={{ fontSize: 22, letterSpacing: 8 }}>WIB</span>
      <span style={{ fontSize: 184, letterSpacing: -12 }}>Pulso</span>
      <span style={{ fontSize: 40 }}>Un ritmo para dos</span>
    </div>,
    size,
  );
}
