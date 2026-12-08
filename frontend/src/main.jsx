import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { SessionProvider } from "./context/SessionContext.jsx";
import { DataSourceProvider } from "./context/DataSourceContext.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <SessionProvider>
      <DataSourceProvider>
        <App />
      </DataSourceProvider>
    </SessionProvider>
  </StrictMode>,
);
