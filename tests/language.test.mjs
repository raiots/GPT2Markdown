import test from "node:test";
import assert from "node:assert/strict";
import { getPreferredInterfaceLanguage } from "../src/language.js";

test("uses Chinese when the browser prefers Chinese", () => {
  assert.equal(getPreferredInterfaceLanguage(["zh-CN", "en-US"]), "zh");
});

test("uses English when the browser prefers English first", () => {
  assert.equal(getPreferredInterfaceLanguage(["en-US", "zh-CN"]), "en");
});

test("uses the first supported language in the browser list", () => {
  assert.equal(getPreferredInterfaceLanguage(["fr-FR", "zh-Hans-CN", "en-US"]), "zh");
});

test("falls back to navigator.language when navigator.languages is empty", () => {
  assert.equal(getPreferredInterfaceLanguage([], "zh-TW"), "zh");
});

test("defaults unsupported languages to English", () => {
  assert.equal(getPreferredInterfaceLanguage(["id-ID"]), "en");
});
