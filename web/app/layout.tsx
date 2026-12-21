import "@fontsource-variable/inter/index.css";
import "./style.css";
export const metadata = {
  title: "MENTAT · Daily planner",
  description: "Plan your day and keep track of what matters.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
