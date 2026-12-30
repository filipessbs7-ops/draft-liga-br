import type { Metadata } from "next";
import { Anton, Archivo } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton" });
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: "Draft Liga BR — Modo Carreira Online",
  description:
    "Draft multiplayer do futebol brasileiro. Monte seu elenco, chame os amigos e dispute as Séries A e B em modo carreira.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${anton.variable} ${archivo.variable} bg-ink font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
