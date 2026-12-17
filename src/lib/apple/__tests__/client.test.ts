import { describe, expect, it } from "vitest";
import { describeAltoolError } from "../client";
import { profileMatches } from "../../build/ios-package";

describe("Apple upload helpers", () => {
  it("extracts readable errors from altool output", () => {
    const output = `{"product-errors":[{"code":409,"message":"The bundle version must be higher than \\"7\\".","userInfo":{"NSLocalizedDescription":"Validation failed"}}]}`;
    expect(describeAltoolError(output)).toBe('The bundle version must be higher than "7". Validation failed');
    expect(describeAltoolError("Cannot determine the Apple ID from Bundle ID 'x'")).toContain("App record not found");
    expect(describeAltoolError("")).toContain("without a message");
  });

  it("matches provisioning profiles by exact ID or wildcard, not by similarity", () => {
    expect(profileMatches("TEAM.com.acme.app", "com.acme.app")).toBe(true);
    expect(profileMatches("TEAM.com.acme.*", "com.acme.app")).toBe(true);
    expect(profileMatches("TEAM.com.acme.app", "com.acme.app2")).toBe(false);
    expect(profileMatches("TEAM.com.acme.app2", "com.acme.app")).toBe(false);
  });
});
