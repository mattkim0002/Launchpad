import React from "react";
import { createRoot } from "react-dom/client";
import IdeaDesk from "./IdeaDesk.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <IdeaDesk />
  </React.StrictMode>
);
