import { once } from "node:events";
import { createServer } from "node:http";

export async function startTestServer(app) {
  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    close: async () => {
      server.close();
      await once(server, "close");
    },
  };
}

export async function withModelStubs(model, stubs, run) {
  const originals = new Map(
    Object.keys(stubs).map((method) => [method, model[method]]),
  );

  Object.assign(model, stubs);

  try {
    return await run();
  } finally {
    for (const [method, original] of originals) {
      model[method] = original;
    }
  }
}
