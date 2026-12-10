import assert from "node:assert/strict";
import test from "node:test";
import { findInstitutionMark, publicInstitutionLogo } from "../src/lib/institution-mark";

const uploaded = "/api/v1/profile-images/cmaaaaaaaaaaaaaaaaaaaaaaa";

test("reuses the institution logo when a fresh listing uses a recruiting platform", () => {
  const known = findInstitutionMark("The Christie NHS FT");
  assert.ok(known);
  assert.deepEqual(findInstitutionMark("The Christie NHS FT · GB", "https://www.jobs.nhs.uk/"), known);
});

test("only uses public uploads from verified institutions on opportunity cards", () => {
  assert.equal(publicInstitutionLogo({ verified: false, logoUrl: uploaded }), null);
  assert.equal(publicInstitutionLogo({ verified: true, logoUrl: "https://other.example/logo.png" }), null);
  const verified = publicInstitutionLogo({ verified: true, logoUrl: uploaded });
  assert.equal(verified, uploaded);
  assert.deepEqual(findInstitutionMark("New research organization", null, verified), { src: uploaded });
  assert.equal(findInstitutionMark("New research organization", null, "//other.example/logo.png"), undefined);
});
