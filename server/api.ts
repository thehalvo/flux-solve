import Fastify from "fastify";
import cookie from "@fastify/cookie";
import helmet from "@fastify/helmet";
import limit from "@fastify/rate-limit";
import serve from "@fastify/static";
import { z } from "zod";
import { areas, code, collection, priorities, states, topics, displayState } from "../shared/model.js";
import { Auth } from "./auth.js";
import { Store, DeskError } from "./store.js";
import { registered } from "./statements.js";
import { startSync } from "./sync.js";

const id = z.coerce.number().int().positive();
const revision = z.number().int().positive();
const fields = z.strictObject({
  title: z
    .string()
    .trim()
    .min(8)
    .max(140)
    .regex(/^[^\r\n]+$/),
  area: z.enum(areas),
  topic: z.enum([...topics, ""]).optional(),
  priority: z.enum(priorities),
  prompt: z.string().trim().min(12).max(4000),
  criteria: z.string().trim().min(12).max(3000),
  source: z.string().trim().max(250).default(""),
  parent: z.strictObject({ id: z.number().int().positive(), revision }).optional(),
});
const action = z.strictObject({
  revision,
  message: z.string().trim().min(2).max(6000).optional(),
  evidence: z.string().trim().min(2).max(6000).optional(),
});
const loginLimit = { config: { rateLimit: { max: 12, timeWindow: 60_000 } } };

export async function makeApp(file: string, staticDir?: string, syncEnabled = false) {
  const app = Fastify({ bodyLimit: 64 * 1024, requestTimeout: 15000, connectionTimeout: 15000 });
  const store = new Store(file);
  const auth = new Auth(store);
  const sync = syncEnabled ? startSync(store) : undefined;
  app.addHook("onClose", async () => {
    await sync?.close();
    store.close();
  });
  app.setErrorHandler((err, req, reply) => {
    if (err instanceof DeskError) return reply.code(err.status).send({ error: err.message });
    if (err instanceof z.ZodError) {
      const issue = err.issues[0];
      const key = issue.path.join(".");
      return reply.code(400).send({ error: (key ? key + " · " : "") + issue.message });
    }
    const status = (err as { statusCode?: number }).statusCode ?? 500;
    if (status >= 400 && status < 500) {
      const message =
        status === 429
          ? "Too many requests. Wait a minute and try again."
          : status === 413
            ? "This entry is too long."
            : "Invalid request.";
      return reply.code(status).send({ error: message });
    }
    console.error("Flux Solve request failed", req.method, req.routeOptions.url, err);
    return reply.code(500).send({ error: "Unable to process this request. Check the server log." });
  });

  await app.register(helmet, {
    strictTransportSecurity: false,
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        objectSrc: ["'none'"],
        connectSrc: ["'self'"],
        baseUri: ["'none'"],
        frameAncestors: ["'none'"],
        formAction: ["'self'"],
      },
    },
  });
  await app.register(cookie);
  await app.register(limit, { max: 240, timeWindow: 60_000 });
  app.addHook("onRequest", async (req, reply) => {
    const { host, origin } = req.headers;
    if (!host || !/^(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/.test(host))
      throw new DeskError(403, "Local requests only.");
    if (req.url.startsWith("/api/")) {
      reply.header("cache-control", "no-store");
      if ((origin && origin !== "http://" + host) || req.headers["sec-fetch-site"] === "cross-site") {
        throw new DeskError(403, "Open Flux Solve directly.");
      }
      if (req.method === "POST" && !/^application\/json(?:;|$)/i.test(req.headers["content-type"] ?? "")) {
        throw new DeskError(415, "Use a JSON request body.");
      }
    }
  });

  app.get("/api/workspace", async (req) => {
    const user = auth.current(req);
    return { ...store.workspace(user && { handle: user.handle, hasKey: user.hasKey }), sync: sync?.state };
  });
  app.post("/api/sync", async (req) => {
    auth.require(req, true);
    if (!sync) throw new DeskError(409, "GitHub sync is disabled.");
    void sync.run();
    return sync.state;
  });
  app.post("/api/statements/:key", async (req) => {
    const actor = auth.require(req, true);
    const { key } = z.object({ key: z.string() }).parse(req.params);
    const formal = registered(key);
    if (!formal) throw new DeskError(404, "Unknown theorem.");
    return store.create(actor, formal.question);
  });
  app.post("/api/register", loginLimit, (req, reply) => auth.signIn(req, reply, true));
  app.post("/api/login", loginLimit, (req, reply) => auth.signIn(req, reply, false));
  app.post("/api/logout", async (req, reply) => auth.signOut(req, reply));
  app.post("/api/key", async (req) => auth.setKey(req, true));
  app.post("/api/key/revoke", async (req) => auth.setKey(req, false));
  app.get("/api/problems", async (req) => {
    const query = z
      .strictObject({
        q: z.string().max(200).optional(),
        area: z.enum(areas).optional(),
        topic: z.enum(topics).optional(),
        state: z.enum([...states, "Waiting"]).optional(),
        ready: z.literal("1").optional(),
        limit: z.coerce.number().int().min(1).max(250).default(100),
        offset: z.coerce.number().int().min(0).default(0),
      })
      .parse(req.query);
    const hits = store
      .list()
      .filter(
        (p) =>
          (!query.area || p.area === query.area) &&
          (!query.topic || p.topic === query.topic) &&
          (!query.state || displayState(p) === query.state) &&
          (!query.ready || (p.state === "Open" && !p.blocked)) &&
          (!query.q ||
            [p.title, code(p.id), p.prompt, p.criteria, p.source, p.topic, p.origin, p.area]
              .join(" ")
              .toLowerCase()
              .includes(query.q.toLowerCase())),
      );
    return { total: hits.length, items: hits.slice(query.offset, query.offset + query.limit) };
  });
  app.get("/api/problems/:id", async (req) => store.detail(z.object({ id }).parse(req.params).id));
  app.get("/api/problems/:id/proof", async (req) =>
    store.proof(auth.require(req), z.object({ id }).parse(req.params).id),
  );
  app.post("/api/problems/:id/pull", async (req) => {
    const actor = auth.require(req);
    const { submission, pullRequest } = z
      .strictObject({
        submission: z.number().int().positive(),
        pullRequest: z.number().int().positive(),
      })
      .parse(req.body);
    return store.linkPullRequest(actor, z.object({ id }).parse(req.params).id, submission, pullRequest);
  });
  app.post("/api/problems", async (req) => {
    const actor = auth.require(req, true);
    const { parent, ...input } = fields.parse(req.body);
    return store.create(actor, input, parent);
  });
  app.post("/api/problems/:id/:action", async (req) => {
    const actor = auth.require(req);
    const params = z
      .object({ id, action: z.enum(["claim", "renew", "release", "submit", "approve", "return", "note"]) })
      .parse(req.params);
    const problem = store.change(actor, params.id, params.action, action.parse(req.body));
    if (params.action === "submit") {
      return { ...problem, github: { guide: "/join.txt", check: "./flux check " + code(problem.id) } };
    }
    return problem;
  });
  app.post("/api/desk/next", async (req) => {
    const actor = auth.require(req);
    const input = z
      .strictObject({ area: z.enum(areas).optional(), topic: z.enum(topics).optional() })
      .parse(req.body);
    return store.next(actor, input.area, input.topic);
  });
  app.get("/api/export", async (_req, reply) => {
    reply.header("content-disposition", 'attachment; filename="Flux Solve.json"');
    return { project: "Flux Solve", source: collection, ...store.exportData() };
  });
  if (staticDir) {
    await app.register(serve, {
      root: staticDir,
      dotfiles: "deny",
      index: ["index.html"],
      setHeaders(res, path) {
        res.header(
          "Cache-Control",
          path.includes("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
        );
      },
    });
  }
  app.setNotFoundHandler((_req, reply) => reply.code(404).send({ error: "Resource not found." }));
  return app;
}
