import { createRoot } from "react-dom/client";
import { App } from "./App";
import { required } from "./lib/required";
import "./styles.css";

// pas de StrictMode : il monterait deux fois le cockpit 3D en développement
createRoot(required(document.getElementById("root"), "#root")).render(<App />);
