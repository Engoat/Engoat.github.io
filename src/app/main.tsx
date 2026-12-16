import { createRoot } from "react-dom/client";
import { App } from "./App";
import { required } from "../shared/lib/required";
import "../styles/index.css";

// pas de StrictMode : il monterait deux fois le cockpit 3D en développement
createRoot(required(document.getElementById("root"), "#root")).render(<App />);
