import { createRoot } from "react-dom/client";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import App from "./App";
const base = import.meta.env.BASE_URL;
if (location.pathname === base || location.pathname === base + "index.html") {
  const lang =
    localStorage.getItem("language") ||
    (navigator.language.startsWith("da") ? "da" : "en");
  history.replaceState(
    null,
    "",
    base + lang + "/" + location.search + location.hash,
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register(base + "sw.js");
