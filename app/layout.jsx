import "./style.css";
const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const metadata = {
  metadataBase: new URL(site),
  title: "Pulso · A tu ritmo, en pareja",
  description: "Una sala para dos. Chat y ritmo compartido a distancia.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
  twitter: { card: "summary_large_image" },
};
export default function Layout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
