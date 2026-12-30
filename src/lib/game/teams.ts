import type { Division } from "./types";

export interface Club {
  id: string;
  name: string;
  short: string; // 3 letras
  city: string;
  c1: string; // cor primária
  c2: string; // cor secundária
  text: string; // legível sobre c1
  division: Division; // divisão inicial
}

export const CLUBS: Club[] = [
  // ------------------------------ SÉRIE A ------------------------------
  { id: "pal", name: "Palmeiras", short: "PAL", city: "São Paulo · SP", c1: "#0b6b3a", c2: "#ffffff", text: "#eafff2", division: "A" },
  { id: "fla", name: "Flamengo", short: "FLA", city: "Rio de Janeiro · RJ", c1: "#c1272d", c2: "#0e0e10", text: "#ffe9ea", division: "A" },
  { id: "bot", name: "Botafogo", short: "BOT", city: "Rio de Janeiro · RJ", c1: "#141416", c2: "#ffffff", text: "#f2f2f2", division: "A" },
  { id: "cru", name: "Cruzeiro", short: "CRU", city: "Belo Horizonte · MG", c1: "#003a94", c2: "#ffffff", text: "#e8f0ff", division: "A" },
  { id: "sccp", name: "Corinthians", short: "COR", city: "São Paulo · SP", c1: "#111114", c2: "#f5f5f5", text: "#f5f5f5", division: "A" },
  { id: "sao", name: "São Paulo", short: "SAO", city: "São Paulo · SP", c1: "#d52b1e", c2: "#111114", text: "#ffe9ea", division: "A" },
  { id: "san", name: "Santos", short: "SAN", city: "Santos · SP", c1: "#1b1b1e", c2: "#ffffff", text: "#f2f2f2", division: "A" },
  { id: "vas", name: "Vasco da Gama", short: "VAS", city: "Rio de Janeiro · RJ", c1: "#151517", c2: "#e63b3b", text: "#f2f2f2", division: "A" },
  { id: "flu", name: "Fluminense", short: "FLU", city: "Rio de Janeiro · RJ", c1: "#7a0f2b", c2: "#0b6b3a", text: "#ffeef4", division: "A" },
  { id: "gre", name: "Grêmio", short: "GRE", city: "Porto Alegre · RS", c1: "#0d80bf", c2: "#0e0e10", text: "#eaf7ff", division: "A" },
  { id: "int", name: "Internacional", short: "INT", city: "Porto Alegre · RS", c1: "#d40026", c2: "#ffffff", text: "#ffe9ea", division: "A" },
  { id: "cam", name: "Atlético Mineiro", short: "CAM", city: "Belo Horizonte · MG", c1: "#17171a", c2: "#ffffff", text: "#f2f2f2", division: "A" },
  { id: "bah", name: "Bahia", short: "BAH", city: "Salvador · BA", c1: "#005ca9", c2: "#d52b1e", text: "#eaf3ff", division: "A" },
  { id: "vit", name: "Vitória", short: "VIT", city: "Salvador · BA", c1: "#d52b1e", c2: "#111114", text: "#ffe9ea", division: "A" },
  { id: "for", name: "Fortaleza", short: "FOR", city: "Fortaleza · CE", c1: "#1e5aa8", c2: "#d52b1e", text: "#eaf3ff", division: "A" },
  { id: "cea", name: "Ceará", short: "CEA", city: "Fortaleza · CE", c1: "#1a1a1d", c2: "#ffffff", text: "#f2f2f2", division: "A" },
  { id: "spo", name: "Sport Recife", short: "SPO", city: "Recife · PE", c1: "#d52b1e", c2: "#f5c400", text: "#ffe9ea", division: "A" },
  { id: "juv", name: "Juventude", short: "JUV", city: "Caxias do Sul · RS", c1: "#0b7a3e", c2: "#ffffff", text: "#eafff2", division: "A" },
  { id: "rbb", name: "RB Bragantino", short: "RBB", city: "Bragança Pta. · SP", c1: "#d52b1e", c2: "#f5f5f5", text: "#ffe9ea", division: "A" },
  { id: "cap", name: "Athletico Paranaense", short: "CAP", city: "Curitiba · PR", c1: "#c8102e", c2: "#111114", text: "#ffe9ea", division: "A" },

  // ------------------------------ SÉRIE B ------------------------------
  { id: "cfc", name: "Coritiba", short: "CFC", city: "Curitiba · PR", c1: "#00544d", c2: "#ffffff", text: "#e6fffb", division: "B" },
  { id: "goi", name: "Goiás", short: "GOI", city: "Goiânia · GO", c1: "#006437", c2: "#ffffff", text: "#eafff2", division: "B" },
  { id: "cha", name: "Chapecoense", short: "CHA", city: "Chapecó · SC", c1: "#00843d", c2: "#ffffff", text: "#eafff2", division: "B" },
  { id: "ava", name: "Avaí", short: "AVA", city: "Florianópolis · SC", c1: "#0055a5", c2: "#ffffff", text: "#eaf3ff", division: "B" },
  { id: "ame", name: "América-MG", short: "AME", city: "Belo Horizonte · MG", c1: "#007a3d", c2: "#111114", text: "#eafff2", division: "B" },
  { id: "cri", name: "Criciúma", short: "CRI", city: "Criciúma · SC", c1: "#e8b800", c2: "#111114", text: "#111114", division: "B" },
  { id: "cui", name: "Cuiabá", short: "CUI", city: "Cuiabá · MT", c1: "#0b7a3e", c2: "#f5c400", text: "#fffbe0", division: "B" },
  { id: "acg", name: "Atlético Goianiense", short: "ACG", city: "Goiânia · GO", c1: "#d71920", c2: "#111114", text: "#ffe9ea", division: "B" },
  { id: "nov", name: "Novorizontino", short: "NOV", city: "Novo Horizonte · SP", c1: "#e8b800", c2: "#111114", text: "#111114", division: "B" },
  { id: "vil", name: "Vila Nova", short: "VIL", city: "Goiânia · GO", c1: "#c8102e", c2: "#ffffff", text: "#ffe9ea", division: "B" },
  { id: "crb", name: "CRB", short: "CRB", city: "Maceió · AL", c1: "#d1001f", c2: "#ffffff", text: "#ffe9ea", division: "B" },
  { id: "ope", name: "Operário-PR", short: "OPE", city: "Ponta Grossa · PR", c1: "#141416", c2: "#ffffff", text: "#f2f2f2", division: "B" },
  { id: "pay", name: "Paysandu", short: "PAY", city: "Belém · PA", c1: "#0a4ea2", c2: "#ffffff", text: "#eaf3ff", division: "B" },
  { id: "rem", name: "Remo", short: "REM", city: "Belém · PA", c1: "#0b1f4b", c2: "#ffffff", text: "#e8edff", division: "B" },
  { id: "pon", name: "Ponte Preta", short: "PON", city: "Campinas · SP", c1: "#111114", c2: "#ffffff", text: "#f2f2f2", division: "B" },
  { id: "gua", name: "Guarani", short: "GUA", city: "Campinas · SP", c1: "#0a7d3b", c2: "#ffffff", text: "#eafff2", division: "B" },
  { id: "lon", name: "Londrina", short: "LON", city: "Londrina · PR", c1: "#2f86c4", c2: "#ffffff", text: "#eef7ff", division: "B" },
  { id: "nau", name: "Náutico", short: "NAU", city: "Recife · PE", c1: "#c8102e", c2: "#ffffff", text: "#ffe9ea", division: "B" },
  { id: "bsp", name: "Botafogo-SP", short: "BSP", city: "Ribeirão Preto · SP", c1: "#d01c1f", c2: "#111114", text: "#ffe9ea", division: "B" },
  { id: "ama", name: "Amazonas", short: "AMA", city: "Manaus · AM", c1: "#e8b800", c2: "#111114", text: "#111114", division: "B" },
];

export const CLUB_MAP: Record<string, Club> = Object.fromEntries(CLUBS.map((c) => [c.id, c]));
