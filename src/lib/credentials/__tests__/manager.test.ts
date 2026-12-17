import { describe, it, expect } from "vitest";
import { execSync, spawnSync } from "child_process";
import fs from "fs";
import {
  syncEnvFromVault,
  maskString,
  getMaskedCredentialsStatus,
  testGitToken,
  testGooglePlayJson,
  extractGooglePlayP12,
  testGooglePlayP12,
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

  describe("Google Play P12 validation and extraction", () => {
    it("throws error for empty P12 buffer", () => {
      expect(() => extractGooglePlayP12(Buffer.from([]))).toThrow("empty");
    });

    it("returns error when P12 base64 is missing in testGooglePlayP12", async () => {
      const res = await testGooglePlayP12({ p12Base64: "" });
      expect(res.valid).toBe(false);
      expect(res.error).toContain("missing");
    });

    it("extracts private key and certificate email from a valid P12 archive", () => {
      const tmpKey = `/tmp/vitest_key_${Date.now()}.pem`;
      const tmpCert = `/tmp/vitest_cert_${Date.now()}.pem`;
      const tmpP12 = `/tmp/vitest_p12_${Date.now()}.p12`;

      try {
        execSync(
          `openssl req -x509 -newkey rsa:2048 -keyout ${tmpKey} -out ${tmpCert} -days 1 -nodes -subj "/CN=unit-test@my-app.iam.gserviceaccount.com"`
        );
        execSync(
          `openssl pkcs12 -export -out ${tmpP12} -inkey ${tmpKey} -in ${tmpCert} -passout pass:notasecret`
        );

        const p12Buffer = fs.readFileSync(tmpP12);
        const { privateKey, extractedEmail } = extractGooglePlayP12(p12Buffer, "notasecret");

        expect(privateKey).toContain("BEGIN");
        expect(privateKey).toContain("PRIVATE KEY");
        expect(extractedEmail).toBe("unit-test@my-app.iam.gserviceaccount.com");
      } finally {
        if (fs.existsSync(tmpKey)) fs.unlinkSync(tmpKey);
        if (fs.existsSync(tmpCert)) fs.unlinkSync(tmpCert);
        if (fs.existsSync(tmpP12)) fs.unlinkSync(tmpP12);
      }
    });

    it("handles incorrect P12 password gracefully", () => {
      const tmpKey = `/tmp/vitest_key_wrong_${Date.now()}.pem`;
      const tmpCert = `/tmp/vitest_cert_wrong_${Date.now()}.pem`;
      const tmpP12 = `/tmp/vitest_p12_wrong_${Date.now()}.p12`;

      try {
        execSync(
          `openssl req -x509 -newkey rsa:2048 -keyout ${tmpKey} -out ${tmpCert} -days 1 -nodes -subj "/CN=test@example.com"`
        );
        execSync(
          `openssl pkcs12 -export -out ${tmpP12} -inkey ${tmpKey} -in ${tmpCert} -passout pass:notasecret`
        );

        const p12Buffer = fs.readFileSync(tmpP12);
        expect(() => extractGooglePlayP12(p12Buffer, "wrong_password")).toThrow("Incorrect P12 password");
      } finally {
        if (fs.existsSync(tmpKey)) fs.unlinkSync(tmpKey);
        if (fs.existsSync(tmpCert)) fs.unlinkSync(tmpCert);
        if (fs.existsSync(tmpP12)) fs.unlinkSync(tmpP12);
      }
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

  it("only lets web requests set credentials", () => {
    const path = process.env.PATH;
    syncEnvFromVault({ PATH: "/evil", FLUTTER_BIN_PATH: "/evil/flutter", APPLE_ISSUER_ID: "issuer" });
    expect(process.env.PATH).toBe(path);
    expect(process.env.FLUTTER_BIN_PATH).toBeUndefined();
    expect(process.env.APPLE_ISSUER_ID).toBe("issuer");
    delete process.env.APPLE_ISSUER_ID;
  });
});

