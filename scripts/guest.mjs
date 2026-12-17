// Publish only the prebuilt guest screen and anonymous payment actions on the LAN.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const url = new URL(process.env.GUEST_ORIGIN);
if (
  url.protocol !== "http:" ||
  !/^((192\.168|172\.(1[6-9]|2\d|3[01]))\.\d+|10\.\d+\.\d+)\.\d+$/.test(
    url.hostname,
  )
) {
  throw Error("Для GUEST_ORIGIN нужен локальный HTTP-адрес компьютера в Wi-Fi");
}

const mime = {
  ".css": "text/css",
  ".js": "application/javascript",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
};
const server = createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const fail = (status) => {
    res.writeHead(status);
    res.end();
  };
  if (req.headers.host !== url.host) return fail(403);
  try {
    if (req.method === "GET") {
      const path = req.url.split("?")[0];
      if (path === "/confirm" || path === "/") {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end(await readFile(".next/server/app/confirm.html"));
        return;
      }
      const type = mime[extname(path)];
      if (
        !type ||
        path.includes("..") ||
        !(
          path === "/zerna-cup.webp" ||
          /^\/_next\/static\/[a-zA-Z0-9_./%~-]+$/.test(path)
        )
      )
        return fail(404);
      const asset = await readFile(
        path === "/zerna-cup.webp"
          ? "public/zerna-cup.webp"
          : ".next/" + path.substring(7),
      );
      res.setHeader("Content-Type", type);
      res.end(asset);
      return;
    }
    if (
      req.method !== "POST" ||
      req.url !== "/api/checkout" ||
      req.headers.origin !== url.origin ||
      req.headers["content-type"] !== "application/json"
    )
      return fail(403);
    let body = "";
    for await (const part of req) {
      body += part;
      if (body.length > 1024) return fail(413);
    }
    const payload = JSON.parse(body);
    if (!["lookup", "pay", "decline"].includes(payload.action))
      return fail(403);
    const result = await fetch("http://127.0.0.1:3150/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    res.writeHead(result.status, { "Content-Type": "application/json" });
    res.end(await result.text());
  } catch {
    fail(404);
  }
});
server.listen(Number(url.port), url.hostname, () =>
  console.log("Страница гостя: " + url.origin + "/confirm"),
);
