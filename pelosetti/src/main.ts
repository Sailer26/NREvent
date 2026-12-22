import "./ui/stile.css";
import { creaCitta } from "./city/cittaPixi";
import { App } from "./ui/app";
import { mostraGalleria } from "./ui/galleria";
import { mostraAzioni } from "./ui/galleria2";
import { mostraFotogrammi } from "./ui/galleria3";

const radice = document.getElementById("app")!;
const parametri = new URLSearchParams(location.search);
if (parametri.has("galleria")) mostraGalleria(radice);
else if (parametri.has("fotogrammi")) void mostraFotogrammi(radice, Number(parametri.get("fotogrammi")) || 1);
else if (parametri.has("azioni")) mostraAzioni(radice);
else {
  const app = new App(radice, creaCitta);
  // Per le prove automatiche e per curiosare dalla console: ?prova
  if (parametri.has("prova")) Object.assign(window, { gioco: app });
  void app.avvia();
}
