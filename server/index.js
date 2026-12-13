import { createApp } from "./app.js";
import { uri, port } from "./config.js";
import { connect, memoryStore } from "./store.js";
import { examples } from "./samples.js";

const demo = process.argv.includes("--demo");
try {
  const db = demo ? { store: memoryStore(examples()) } : await connect(uri);
  const server = createApp(db.store).listen(port, "127.0.0.1", () => {
    console.log("Relay (" + db.store.kind + ") at http://127.0.0.1:" + port);
  });
  const stop = () =>
    server.close(async () => {
      await db.close?.();
    });
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
} catch (error) {
  console.error(
    "Could not start Relay. Check MongoDB and MONGODB_URI.",
    error.name,
  );
  process.exitCode = 1;
}
