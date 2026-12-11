import { Anton, JetBrains_Mono } from "next/font/google";

// About 2 only: condensed caps for the big lines, a mono for labels and buttons
export const anton = Anton({ variable: "--font-anton", subsets: ["latin"], weight: "400", display: "swap" });
export const jbMono = JetBrains_Mono({ variable: "--font-jb", subsets: ["latin"], weight: ["400", "500"], display: "swap" });
