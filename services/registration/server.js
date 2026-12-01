import { fileURLToPath } from "node:url";
import { lstatSync, mkdirSync, realpathSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { loadConfig, loadEnvFile } from "./src/config.js";
import { createRegistrationService } from "./src/app.js";

const serviceDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(serviceDirectory, "../..");
const defaultEnvironmentFile = process.env.NODE_ENV === "production" ? ".env.production" : ".env";
loadEnvFile(resolve(serviceDirectory, process.env.ENV_FILE || defaultEnvironmentFile));
const config = loadConfig();
const dataDirectory = resolve(config.dataDirectory || resolve(serviceDirectory, "data"));
const staticDirectory = resolve(repositoryRoot, config.staticSitePath);
const conferenceRoot = resolve(repositoryRoot, "conference");
if (config.production && (dataDirectory === repositoryRoot || dataDirectory.startsWith(`${repositoryRoot}${sep}`))) {
  throw new Error("Production DATA_DIR must be outside the repository and public document roots");
}
mkdirSync(dataDirectory, { recursive: true, mode: 0o700 });
const realDataDirectory = realpathSync(dataDirectory);
if (config.production && (realDataDirectory === repositoryRoot || realDataDirectory.startsWith(`${repositoryRoot}${sep}`))) {
  throw new Error("Production DATA_DIR resolves inside the repository or public document roots");
}
if (dataDirectory === staticDirectory || dataDirectory.startsWith(`${staticDirectory}${sep}`) || dataDirectory.startsWith(`${conferenceRoot}${sep}`)) {
  throw new Error("DATA_DIR must be outside the public conference directory");
}
if (config.serveStatic) {
  if (lstatSync(staticDirectory).isSymbolicLink()) throw new Error("STATIC_SITE_PATH cannot be a symbolic link");
  const realConferenceRoot = realpathSync(conferenceRoot);
  const realStaticDirectory = realpathSync(staticDirectory);
  if (!realStaticDirectory.startsWith(`${realConferenceRoot}${sep}`)) throw new Error("STATIC_SITE_PATH must remain below the conference directory");
}
const { server } = createRegistrationService({ config, dataDirectory, staticDirectory });

server.listen(config.port, config.host, () => {
  console.log(`${config.eventName} registration service listening on http://${config.host}:${config.port}`);
  console.log(`Environment: ${config.nodeEnv}; CAPTCHA: ${config.captchaProvider}; static pages: ${config.serveStatic ? "enabled" : "disabled"}`);
});

function shutdown(signal) {
  console.log(`${signal} received; closing registration service.`);
  server.close((error) => {
    process.exitCode = error ? 1 : 0;
  });
  setTimeout(() => {
    console.error("Graceful shutdown timed out.");
    process.exit(1);
  }, 10000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
