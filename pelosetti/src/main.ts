import "./ui/stile.css";
import { mostraGalleria } from "./ui/galleria";

const radice = document.getElementById("app")!;
if (new URLSearchParams(location.search).has("galleria")) mostraGalleria(radice);
