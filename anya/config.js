// Anya + nővér naptára: Kata tölti, ők ketten együtt nézik (family.sql, a kétszemélyes Supabase projektben).
window.KALENDAR_CONFIG = {
  SUPABASE_URL: "https://jkqpftbfdghnjadfsiez.supabase.co",
  SUPABASE_KEY: "sb_publishable_O2SMGud76RptmAIBSc6VGw_rAc3G48r",
  STORAGE_PREFIX: "kalendar-anya",
  SUBTITLE: "24 kis meglepetés Anyának és Júliának – szeretettel, Kata 🎄",
  FAMILY: {
    cal: "anya",
    editor: "Kata",
    viewer: "Anya & Júlia",
    avatars: ["👧", "👩‍👧"],
    // A háttérben animált figurák, balról jobbra. kind: dad | mom | girl
    figures: [
      { kind: "mom",  hair: "#8a4b2a", coat: "#8e3b6b", scarf: "#e8b64c", hat: "#fff7ea", brim: "#f3b3c0", pom: "#f3b3c0", mitten: "#e8b64c" },
      { kind: "girl", hair: "#5a3a24", coat: "#c9343f", scarf: "#fff7ea", hat: "#f3b3c0", mitten: "#fff7ea" },
      { kind: "girl", hair: "#a8743f", coat: "#2e6a4f", scarf: "#e8b64c", hat: "#e8b64c", mitten: "#e8b64c" },
    ],
  },
};
