// Apa + nővér naptára: Kata tölti, ők ketten együtt nézik (family.sql, a kétszemélyes Supabase projektben).
window.KALENDAR_CONFIG = {
  SUPABASE_URL: "https://jkqpftbfdghnjadfsiez.supabase.co",
  SUPABASE_KEY: "sb_publishable_O2SMGud76RptmAIBSc6VGw_rAc3G48r",
  STORAGE_PREFIX: "kalendar-apa",
  SUBTITLE: "24 kis meglepetés Apának és Júliának – szeretettel, Kata 🎄",
  FAMILY: {
    cal: "apa",
    editor: "Kata",
    viewer: "Apa & Júlia",
    avatars: ["👧", "👨‍👧"],
    // A háttérben animált figurák, balról jobbra. kind: dad | mom | girl
    figures: [
      { kind: "dad",  hair: "#6b5a4e", beard: "#7a6656", glasses: true, coat: "#2f4b7c", scarf: "#c9343f", hat: "#c9343f", mitten: "#c9343f" },
      { kind: "girl", hair: "#5a3a24", coat: "#c9343f", scarf: "#fff7ea", hat: "#f3b3c0", mitten: "#fff7ea" },
      { kind: "girl", hair: "#a8743f", coat: "#2e6a4f", scarf: "#e8b64c", hat: "#e8b64c", mitten: "#e8b64c" },
    ],
  },
};
