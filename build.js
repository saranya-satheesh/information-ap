/**
 * build.js — CSV → script.js
 *
 * Reads game-content.csv and writes script.js.
 * Run with:  node build.js
 *
 * After editing game-content.csv in Excel or Google Sheets,
 * run this script and then open index.html to play the updated game.
 */

const fs   = require("fs");
const path = require("path");

const CSV_PATH    = path.join(__dirname, "game-content.csv");
const OUTPUT_PATH = path.join(__dirname, "script.js");

// ── Read & parse CSV ────────────────────────────────────────────────────────

const raw = fs.readFileSync(CSV_PATH, "utf8");

// Strip comment lines (lines starting with #) and blank lines
const lines = raw.split("\n").filter(l => l.trim() && !l.startsWith("#"));

// Parse a single CSV line, respecting double-quoted fields
function parseLine(line) {
  const fields = [];
  let current  = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch   = line[i];
    const next = line[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') { current += '"'; i++; }  // escaped quote
      else if (ch === '"')            { inQuotes = false; }
      else                            { current += ch; }
    } else {
      if (ch === '"')  { inQuotes = true; }
      else if (ch === ",") { fields.push(current.trim()); current = ""; }
      else             { current += ch; }
    }
  }
  fields.push(current.trim());
  return fields;
}

const headers = parseLine(lines[0]);
const rows    = lines.slice(1).map(line => {
  const values = parseLine(line);
  return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ""]));
});

// ── Group rows by stage, preserving order ───────────────────────────────────

const stageOrder = [];
const stageMap   = {};

for (const row of rows) {
  const id = row.stage.trim();
  if (!id) continue;
  if (!stageMap[id]) {
    stageMap[id] = [];
    stageOrder.push(id);
  }
  stageMap[id].push(row);
}

// ── Build gameData from grouped rows ───────────────────────────────────────

const gameData = stageOrder.map(stageId => {
  const docs = stageMap[stageId];

  // Stage-level fields come from the first row (they repeat per stage)
  const first = docs[0];

  const cat = r => r.category.trim().toLowerCase();

  // availableDocuments: rows where available_to_send = yes
  const availableDocuments = docs
    .filter(r => r.available_to_send.toLowerCase() === "yes")
    .map(r => ({
      id:          r.document_id.trim(),
      label:       r.document_label.trim(),
      icon:        r.icon.trim()        || "📄",
      description: r.description.trim() || "",
    }));

  // requiredDocuments: IDs where category = required
  const requiredDocuments = docs
    .filter(r => cat(r) === "required")
    .map(r => r.document_id.trim());

  // optionalDocuments: IDs where category = optional
  const optionalDocuments = docs
    .filter(r => cat(r) === "optional")
    .map(r => r.document_id.trim());

  // blockedDocuments: IDs where category = blocked
  const blockedDocuments = docs
    .filter(r => cat(r) === "blocked")
    .map(r => r.document_id.trim());

  // missingMessages: keyed by document_id, for required docs with a feedback_message
  const missingMessages = {};
  docs
    .filter(r => cat(r) === "required" && r.feedback_message.trim())
    .forEach(r => { missingMessages[r.document_id.trim()] = r.feedback_message.trim(); });

  // blockedMessages: keyed by document_id, for blocked docs with a feedback_message
  const blockedMessages = {};
  docs
    .filter(r => cat(r) === "blocked" && r.feedback_message.trim())
    .forEach(r => { blockedMessages[r.document_id.trim()] = r.feedback_message.trim(); });

  // optionalMessages: keyed by document_id, for optional docs with a feedback_message
  const optionalMessages = {};
  docs
    .filter(r => cat(r) === "optional" && r.feedback_message.trim())
    .forEach(r => { optionalMessages[r.document_id.trim()] = r.feedback_message.trim(); });

  return {
    id: stageId,
    sender: {
      name:   first.sender_name.trim(),
      avatar: senderAvatar(first.sender_name.trim()),
      title:  first.sender_name.trim(),
      note:   first.sender_note.trim(),
    },
    receiver: {
      name:           first.receiver_name.trim(),
      title:          first.receiver_name.trim(),
      avatar:         receiverAvatar(first.receiver_name.trim()),
      responsibility: first.receiver_responsibility.trim(),
      idleMessage:    first.receiver_idle_message.trim(),
      successMessage: first.receiver_success_message.trim(),
    },
    availableDocuments,
    requiredDocuments,
    optionalDocuments,
    blockedDocuments,
    missingMessages,
    blockedMessages,
    optionalMessages,
  };
});

// ── Avatar lookup: maps known names to emojis, falls back to a default ──────
// Add your own names and emojis here as needed.

const AVATARS = {
  "Vendor":           "🏭",
  "Marcus":           "🧑‍💼",
  "Sarah":            "👩‍💻",
  "James":            "👨‍💼",
};

function senderAvatar(name)   { return AVATARS[name] || "🧑"; }
function receiverAvatar(name) { return AVATARS[name] || "🧑"; }

// ── Write script.js ─────────────────────────────────────────────────────────

function jsString(str) {
  return `"${str.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function jsStringBlock(str) {
  // Use template literal for multi-sentence strings so they're readable
  if (!str.includes('"')) return jsString(str);
  return "`" + str.replace(/`/g, "\\`").replace(/\$/g, "\\$") + "`";
}

const stageBlocks = gameData.map((stage, i) => {
  const docLines = stage.availableDocuments.map(d => `      {
        id:          ${jsString(d.id)},
        label:       ${jsString(d.label)},
        icon:        ${jsString(d.icon)},
        description: ${jsString(d.description)},
      }`).join(",\n");

  const reqList      = stage.requiredDocuments.map(id => jsString(id)).join(", ");
  const optList      = stage.optionalDocuments.map(id => jsString(id)).join(", ");
  const blockList    = stage.blockedDocuments.map(id => jsString(id)).join(", ");

  const msgLines = Object.entries(stage.missingMessages).map(
    ([id, msg]) => `      ${jsString(id)}: ${jsStringBlock(msg)},`
  ).join("\n");

  const blockMsgLines = Object.entries(stage.blockedMessages).map(
    ([id, msg]) => `      ${jsString(id)}: ${jsStringBlock(msg)},`
  ).join("\n");

  const optMsgLines = Object.entries(stage.optionalMessages).map(
    ([id, msg]) => `      ${jsString(id)}: ${jsStringBlock(msg)},`
  ).join("\n");

  return `
  // ── Stage ${i + 1}: ${stage.sender.name} → ${stage.receiver.name} ${"─".repeat(Math.max(0, 44 - stage.sender.name.length - stage.receiver.name.length))}
  {
    id: ${jsString(stage.id)},

    sender: {
      name:   ${jsString(stage.sender.name)},
      avatar: ${jsString(stage.sender.avatar)},
      title:  ${jsString(stage.sender.title)},
      note:   ${jsStringBlock(stage.sender.note)},
    },

    receiver: {
      name:           ${jsString(stage.receiver.name)},
      title:          ${jsString(stage.receiver.title)},
      avatar:         ${jsString(stage.receiver.avatar)},
      responsibility: ${jsStringBlock(stage.receiver.responsibility)},
      idleMessage:    ${jsStringBlock(stage.receiver.idleMessage)},
      successMessage: ${jsStringBlock(stage.receiver.successMessage)},
    },

    availableDocuments: [
${docLines}
    ],

    requiredDocuments: [${reqList}],

    optionalDocuments: [${optList}],

    blockedDocuments: [${blockList}],

    missingMessages: {
${msgLines}
    },

    blockedMessages: {
${blockMsgLines}
    },

    optionalMessages: {
${optMsgLines}
    },
  }`;
}).join(",\n");

const output = `/**
 * script.js — generated by build.js from game-content.csv
 *
 * Do not edit this file directly.
 * Edit game-content.csv, then run:  node build.js
 */

const gameData = [${stageBlocks},
];
`;

fs.writeFileSync(OUTPUT_PATH, output, "utf8");
console.log(`✓ Written ${OUTPUT_PATH}`);
console.log(`  ${gameData.length} stages, ${gameData.reduce((n, s) => n + s.availableDocuments.length, 0)} sendable documents`);
gameData.forEach((s, i) => {
  console.log(`  Stage ${i + 1}  ${s.sender.name} → ${s.receiver.name}  |  required: [${s.requiredDocuments.join(", ")}]`);
});
