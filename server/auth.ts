import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { day, DeskError, type Actor, type Store } from "./store.js";

const credentials = z.strictObject({
  handle: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9][a-zA-Z0-9_]{1,31}$/,
      "Use 2 to 32 letters, digits or underscores. Start with a letter or digit.",
    ),
  password: z.string().min(12, "Use at least 12 characters for your password.").max(256),
});
const secret = () => randomBytes(32).toString("base64url");
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const derive = (s: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(s, salt, 64, { N: 65536, r: 8, p: 2, maxmem: 96 * 1024 * 1024 }, (err, hash) =>
      err ? reject(err) : resolve(hash),
    );
  });

type Identity = Actor & { hasKey: boolean };
export class Auth {
  constructor(private store: Store) {}

  current(req: FastifyRequest): Identity | null {
    const bearer = req.headers.authorization;
    const cookie = req.cookies.flux;
    if (bearer !== undefined && !/^Bearer fs_[A-Za-z0-9_-]{43}$/.test(bearer)) {
      throw new DeskError(401, "Invalid agent key.");
    }
    if (!bearer && !cookie) return null;
    const user = (
      bearer
        ? this.store.db
            .prepare("SELECT handle, 1 AS hasKey FROM people WHERE agentKey=?")
            .get(digest(bearer.slice(7)))
        : this.store.db
            .prepare(
              `SELECT p.handle, p.agentKey IS NOT NULL AS hasKey FROM sessions s
        JOIN people p ON s.handle=p.handle WHERE s.digest=? AND s.expires>?`,
            )
            .get(digest(cookie!), Date.now())
    ) as { handle: string; hasKey: number } | undefined;
    if (bearer && !user) throw new DeskError(401, "The agent key is invalid or was revoked.");
    return user ? { handle: user.handle, agent: Boolean(bearer), hasKey: Boolean(user.hasKey) } : null;
  }

  require(req: FastifyRequest, browser = false) {
    const user = this.current(req);
    if (!user) throw new DeskError(401, "Sign in to continue.");
    if (browser && user.agent) throw new DeskError(403, "A browser session is required.");
    return user;
  }

  async signIn(req: FastifyRequest, reply: FastifyReply, register: boolean) {
    if (req.headers.authorization) throw new DeskError(403, "Use the browser to sign in.");
    const { handle, password } = credentials.parse(req.body);
    const db = this.store.db;
    const user = db.prepare("SELECT handle,password FROM people WHERE handle=?").get(handle) as
      { handle: string; password: string } | undefined;
    const [salt, expected] = register || !user ? [secret(), ""] : user.password.split(".");
    const hash = await derive(password, salt);
    if (!register && (!user || !timingSafeEqual(hash, Buffer.from(expected, "hex")))) {
      throw new DeskError(401, "The handle or password is incorrect.");
    }
    const token = secret();
    const at = Date.now();
    db.transaction(() => {
      if (register) {
        const result = db
          .prepare("INSERT INTO people(handle,password) VALUES (?,?) ON CONFLICT(handle) DO NOTHING")
          .run(handle, salt + "." + hash.toString("hex"));
        if (!result.changes) throw new DeskError(409, "This handle already has a local account.");
      }
      db.prepare("DELETE FROM sessions WHERE expires<=? OR digest=?").run(at, digest(req.cookies.flux ?? ""));
      db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
        digest(token),
        user?.handle ?? handle,
        at + day * 14,
      );
    }).immediate();
    reply.setCookie("flux", token, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      maxAge: (day * 14) / 1000,
    });
    return { ok: true };
  }

  signOut(req: FastifyRequest, reply: FastifyReply) {
    if (req.cookies.flux)
      this.store.db.prepare("DELETE FROM sessions WHERE digest=?").run(digest(req.cookies.flux));
    reply.clearCookie("flux", { path: "/" });
    return { ok: true };
  }

  setKey(req: FastifyRequest, issue: boolean) {
    const { handle } = this.require(req, true);
    const key = issue ? "fs_" + secret() : null;
    this.store.db
      .prepare("UPDATE people SET agentKey=? WHERE handle=?")
      .run(key ? digest(key) : null, handle);
    return { key };
  }
}
