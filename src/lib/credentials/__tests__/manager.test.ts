import { describe, it, expect } from "vitest";
import {
  maskString,
  getMaskedCredentialsStatus,
  testGitToken,
  testGooglePlayJson,
  testAppleCredentials,
} from "../manager";

describe("Credentials Manager", () => {
  describe("maskString", () => {
    it("returns empty string when given empty input", () => {
      expect(maskString("")).toBe("");
      expect(maskString(undefined)).toBe("");
    });

    it("returns *** for strings shorter than prefix + suffix length", () => {
      expect(maskString("abc", 4, 4)).toBe("***");
    });

    it("masks middle characters for long tokens", () => {
      const masked = maskString("ghp_1234567890abcdef", 4, 4);
      expect(masked).toBe("ghp_...cdef");
    });
  });

  describe("getMaskedCredentialsStatus", () => {
    it("returns an object with all provider keys", () => {
      const status = getMaskedCredentialsStatus();
      expect(status).toHaveProperty("github");
      expect(status).toHaveProperty("googlePlay");
      expect(status).toHaveProperty("apple");
      expect(status).toHaveProperty("keystore");
      // Never returns raw private key or unmasked full token
      expect(status.github).not.toHaveProperty("token");
      expect(status.apple).not.toHaveProperty("privateKey");
    });
  });

  describe("testGitToken validation", () => {
    it("returns error for empty token", async () => {
      const res = await testGitToken("");
      expect(res.valid).toBe(false);
      expect(res.error).toBeDefined();
    });
  });

  describe("testGooglePlayJson validation", () => {
    it("returns error for invalid JSON string", async () => {
      const res = await testGooglePlayJson("not-a-json");
      expect(res.valid).toBe(false);
      expect(res.error).toContain("Invalid JSON format");
    });

    it("returns error when missing required fields", async () => {
      const res = await testGooglePlayJson(JSON.stringify({ some_field: "value" }));
      expect(res.valid).toBe(false);
      expect(res.error).toContain("missing required fields");
    });
  });

  describe("testAppleCredentials validation", () => {
    it("returns error when any field is missing", async () => {
      const res = await testAppleCredentials({
        issuerId: "",
        keyId: "123",
        privateKey: "pk",
      });
      expect(res.valid).toBe(false);
      expect(res.error).toContain("required");
    });
  });
});
