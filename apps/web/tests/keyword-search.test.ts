import test from "node:test";
import assert from "node:assert/strict";
import { buildKeywordIndex, suggestKeywords } from "../src/lib/title-keywords";
import { searchTerms } from "../src/server/opportunities/search-terms";

test("keywords cover every title, infrequent subjects, and phrases from the same title", () => {
  const index = buildKeywordIndex([...Array(80).fill("Immunology Postdoc"), "Breast Cancer Biology", "Clinical Engineering"]);
  assert.ok(suggestKeywords(index, "ca").includes("Cancer"));
  assert.ok(suggestKeywords(index, "breast ca").includes("breast Cancer"));
  assert.deepEqual(suggestKeywords(index, "breast imm"), []);
  assert.ok(suggestKeywords(index, "cnacer").includes("Cancer"));
  const terms = suggestKeywords(index, "");
  assert.equal(terms.length, new Set(terms).size);
  assert.ok(terms.length <= 6);
});
test("no invented pairs across boilerplate or punctuation, AI and MD remain searchable", () => {
  const index = buildKeywordIndex(["AI for Diagnostics", "MD-PhD 2027", "Cancer (Clinical Trial Not Allowed)"]);
  assert.deepEqual(searchTerms("AI and MD"), ["ai", "md"]);
  assert.ok(suggestKeywords(index, "a").includes("AI"));
  assert.ok(!suggestKeywords(index, "a").includes("AI Diagnostics"));
  assert.deepEqual(suggestKeywords(index, "all"), []);
  assert.deepEqual(suggestKeywords(buildKeywordIndex([]), ""), []);
});
