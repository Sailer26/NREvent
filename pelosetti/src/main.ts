import "./ui/stile.css";
import { creaVistaSemplice } from "./city/vistaSemplice";
import { App } from "./ui/app";
import { mostraGalleria } from "./ui/galleria";

const radice = document.getElementById("app")!;
if (new URLSearchParams(location.search).has("galleria")) mostraGalleria(radice);
else void new App(radice, creaVistaSemplice).avvia();
