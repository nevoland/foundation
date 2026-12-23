// part:server
import { Server } from "./components.js";
// /part:server

export function App() {
  return (
    <>
      <h1 class="text-center text-9xl font-extralight text-blue-500">
        {"{{title}}"}
      </h1>
      {/* part:server */}
      <h3 class="text-center text-2xl font-normal">
        <Server />
      </h3>
      {/* /part:server */}
    </>
  );
}
