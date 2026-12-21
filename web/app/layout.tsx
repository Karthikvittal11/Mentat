import { GeistSans } from "geist/font/sans";
import "@fontsource/instrument-serif/latin-400-italic.css";
import { ThemeProvider } from "next-themes";
import "./style.css";
import "./workspace.css";

export const metadata = {
  title: "Mentat · Your day, in focus",
  description:
    "Try the Mentat workspace to organize tasks, keep track of habits and find time to focus.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={GeistSans.variable}>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          storageKey="mentat-theme"
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
