import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const outputRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
if (!fs.existsSync(outputRoot)) {
  console.error("The generated site was not found. Run `npm run build` first.");
  process.exit(1);
}
const contentTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".xml", "application/xml; charset=utf-8"],
  [".txt", "text/plain; charset=utf-8"],
  [".webp", "image/webp"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"]
]);

const server = http.createServer((request, response) => {
  const requestPath = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  const safePath = path.resolve(outputRoot, `.${requestPath}`);
  if (!safePath.startsWith(`${outputRoot}${path.sep}`) && safePath !== outputRoot) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  let filePath = safePath;
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  }
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    filePath = path.join(outputRoot, "404.html");
    response.statusCode = 404;
  }

  const type = contentTypes.get(path.extname(filePath).toLowerCase()) || "application/octet-stream";
  response.setHeader("Content-Type", type);
  fs.createReadStream(filePath).pipe(response);
});

server.listen(8000, "127.0.0.1", () => {
  console.log("Preview Nes And Beans at http://localhost:8000");
});
