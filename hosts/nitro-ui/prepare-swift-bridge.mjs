import { readFileSync, writeFileSync } from "node:fs";

// Swift's C++ header uses "result" for the indirect return buffer in init_cxx.
// Keep the public field and the argument label. Only the local parameter needs
// a different name. Put the copy in ios/ so consumer-side codegen is safe.
const envelope = "BackgroundEventEnvelope.swift";
const input = readFileSync(
  new URL(`./nitrogen/generated/apple/swift/${envelope}`, import.meta.url),
  "utf8"
);
const parameter = "_ result: BackgroundHttpSyncResult?";
const argument = "result: result,";
if (!input.includes(parameter) || !input.includes(argument)) {
  throw new Error(
    "Recheck the init_cxx workaround for the installed Nitrogen version."
  );
}
writeFileSync(
  new URL(`./ios/${envelope}`, import.meta.url),
  input
    .replace(parameter, "_ syncResult: BackgroundHttpSyncResult?")
    .replace(argument, "result: syncResult,")
);
