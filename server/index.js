// Runs the API as a normal Node server, and serves the built React app if it exists.
import { fileURLToPath } from "node:url";
import express from "express";
import api from "./app.js";

const server = express();
const dist = fileURLToPath(new URL("../dist", import.meta.url));
server.use(express.static(dist));
server.use(api);

const port = process.env.PORT || 3001;
server.listen(port, () => console.log(`Deal Picker is running on http://localhost:${port}`));
