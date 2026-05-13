#!/usr/bin/env node

import { readFileSync, writeFileSync, existsSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const RED = "\x1b[31m";
const GREEN = "\x1b[32m";
const RESET = "\x1b[0m";

const args = process.argv.slice(2);

function printHelp() {
  console.log(`
arch-flow — Generate interactive architecture flow diagrams

Usage:
  arch-flow [options]

Options:
  --input <file>     Input JSON spec (default: ./architecture.json)
  --output <file>    Output HTML file (default: ./architecture.html)
  --template <file>  Custom template file (default: bundled template.html)
  --init             Write a starter architecture.json to current directory
  --help             Show this help message
`);
}

if (args.includes("--help")) {
  printHelp();
  process.exit(0);
}

if (args.includes("--init")) {
  const starter = {
    title: "My Architecture",
    subtitle: "System overview",
    groups: {
      frontend: { color: "#3b82f6", label: "Frontend" },
      backend: { color: "#10b981", label: "Backend" },
      database: { color: "#f59e0b", label: "Database" },
    },
    nodes: [
      { id: "web", title: "Web App", sub: "React SPA", g: "frontend", x: 5, y: 30 },
      { id: "api", title: "API Server", sub: "Express", g: "backend", x: 38, y: 30 },
      { id: "db", title: "Database", sub: "Postgres", g: "database", x: 72, y: 30 },
    ],
    edges: [["web", "api"], ["api", "db"]],
    flows: [
      {
        id: "user-login",
        name: "User Login",
        desc: "Authenticate a user",
        nodes: ["web", "api", "db"],
        edges: [["web", "api"], ["api", "db"]],
        steps: [
          { from: "Web App", to: "API Server", desc: "POST /login with credentials" },
          { from: "API Server", to: "Database", desc: "SELECT user by email" },
          { from: "Database", to: "API Server", desc: "Return hashed password" },
          { from: "API Server", to: "Web App", desc: "Return JWT token" },
        ],
      },
    ],
  };

  const outPath = join(process.cwd(), "architecture.json");
  writeFileSync(outPath, JSON.stringify(starter, null, 2), "utf-8");
  console.log(`${GREEN}✓ Wrote starter architecture.json${RESET}`);
  process.exit(0);
}

function getArg(name, fallback) {
  const idx = args.indexOf(name);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  return fallback;
}

function resolvePath(p) {
  if (p.startsWith("/")) return p;
  return join(process.cwd(), p);
}

const inputPath = resolvePath(getArg("--input", "./architecture.json"));
const outputPath = resolvePath(getArg("--output", "./architecture.html"));
const templateArg = getArg("--template", null);
const templatePath = templateArg
  ? resolvePath(templateArg)
  : join(__dirname, "template.html");

// — read input —
let raw;
try {
  raw = readFileSync(inputPath, "utf-8");
} catch {
  console.error(`${RED}✗ Could not read input file: ${inputPath}${RESET}`);
  process.exit(1);
}

// — parse JSON —
let data;
try {
  data = JSON.parse(raw);
} catch (err) {
  console.error(`${RED}✗ Invalid JSON in input file: ${err.message}${RESET}`);
  process.exit(1);
}

// — validate —
const required = ["title", "groups", "nodes", "flows"];
const missing = required.filter((k) => !(k in data));
if (missing.length > 0) {
  console.error(`${RED}✗ Missing required fields: ${missing.join(", ")}${RESET}`);
  process.exit(1);
}

if (typeof data.title !== "string") {
  console.error(`${RED}✗ "title" must be a string${RESET}`);
  process.exit(1);
}

if (typeof data.groups !== "object" || data.groups === null || Array.isArray(data.groups)) {
  console.error(`${RED}✗ "groups" must be an object${RESET}`);
  process.exit(1);
}

if (!Array.isArray(data.nodes)) {
  console.error(`${RED}✗ "nodes" must be an array${RESET}`);
  process.exit(1);
}

for (const node of data.nodes) {
  const nodeRequired = ["id", "title", "g", "x", "y"];
  const nodeMissing = nodeRequired.filter((k) => !(k in node));
  if (nodeMissing.length > 0) {
    console.error(`${RED}✗ Node is missing required fields: ${nodeMissing.join(", ")}${RESET}`);
    process.exit(1);
  }
}

if (!Array.isArray(data.flows)) {
  console.error(`${RED}✗ "flows" must be an array${RESET}`);
  process.exit(1);
}

for (const flow of data.flows) {
  const flowRequired = ["id", "name", "nodes", "edges", "steps"];
  const flowMissing = flowRequired.filter((k) => !(k in flow));
  if (flowMissing.length > 0) {
    console.error(`${RED}✗ Flow "${flow.id || "(unnamed)"}" is missing required fields: ${flowMissing.join(", ")}${RESET}`);
    process.exit(1);
  }

  if (!Array.isArray(flow.steps)) {
    console.error(`${RED}✗ Flow "${flow.id}".steps must be an array${RESET}`);
    process.exit(1);
  }

  for (const step of flow.steps) {
    const stepRequired = ["from", "to", "desc"];
    const stepMissing = stepRequired.filter((k) => !(k in step));
    if (stepMissing.length > 0) {
      console.error(`${RED}✗ Step in flow "${flow.id}" is missing: ${stepMissing.join(", ")}${RESET}`);
      process.exit(1);
    }
  }
}

// — read template —
let template;
try {
  template = readFileSync(templatePath, "utf-8");
} catch {
  console.error(`${RED}✗ Could not read template file: ${templatePath}${RESET}`);
  process.exit(1);
}

// — render —
const html = template
  .replaceAll("{{TITLE}}", data.title)
  .replaceAll("{{SUBTITLE}}", data.subtitle || "")
  .replaceAll("{{DATA}}", JSON.stringify(data, null, 2));

// — write output —
try {
  writeFileSync(outputPath, html, "utf-8");
} catch {
  console.error(`${RED}✗ Could not write output file: ${outputPath}${RESET}`);
  process.exit(1);
}

console.log(`${GREEN}✓ Generated ${outputPath}${RESET}`);
