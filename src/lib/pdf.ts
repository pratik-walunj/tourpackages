import "server-only";
import { StyleSheet } from "@react-pdf/renderer";

export const pdfStyles = StyleSheet.create({
  page: { padding: 44, paddingBottom: 60, fontSize: 10, color: "#172033", lineHeight: 1.45, fontFamily: "Helvetica" },
  brand: { fontSize: 11, fontFamily: "Helvetica-Bold", color: "#087F8C" },
  h1: { fontSize: 20, fontFamily: "Helvetica-Bold", color: "#0F2742", marginTop: 12, lineHeight: 1.2 },
  h2: { fontSize: 13, fontFamily: "Helvetica-Bold", color: "#0F2742", marginTop: 16, marginBottom: 6 },
  notice: { marginTop: 10, padding: 8, backgroundColor: "#FFF3D6" },
  row: { marginBottom: 9 },
  line: { flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 0.5, borderBottomColor: "#DDE4EC", paddingVertical: 4 },
  bold: { fontFamily: "Helvetica-Bold" },
  muted: { color: "#566377" },
  foot: { position: "absolute", bottom: 26, left: 44, right: 44, fontSize: 8, color: "#566377", flexDirection: "row", justifyContent: "space-between" },
});

/** The built-in PDF font covers Latin-1 only and has no rupee sign. */
export const latin = (s: string) => s.replace(/₹/g, "Rs ").replace(/[–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\u0000-ÿ]/g, "");
export const rs = (n: number) => `Rs ${n.toLocaleString("en-IN")}`;
