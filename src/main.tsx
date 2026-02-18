import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { registerServiceWorker } from "./registerSW";

// Registrar Service Worker para funcionalidad offline
registerServiceWorker();

// Renderizar la aplicación
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
