import { describe, it, expect } from "vitest";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { appleKeyIdFromName, classifyKeyFile, findAppleKeyFile, findKeyFiles, KEYS_DIR, removeStoredKeyFiles } from "../key-files";

const pem = (type: "ec" | "rsa") =>
  (type === "ec"
    ? crypto.generateKeyPairSync("ec", { namedCurve: "P-256" })
    : crypto.generateKeyPairSync("rsa", { modulusLength: 2048 })
  ).privateKey.export({ type: "pkcs8", format: "pem" }) as string;

const serviceAccount = JSON.stringify({ type: "service_account", private_key: "k", client_email: "a@b.iam.gserviceaccount.com" });

describe("key file detection", () => {
  it("recognizes files by content, whatever they are called", () => {
    expect(classifyKeyFile("my-project-1a2b3c.json", Buffer.from(serviceAccount))).toBe("google-json");
    expect(classifyKeyFile("download.txt", Buffer.from(pem("ec")))).toBe("apple-p8");
    expect(classifyKeyFile("upload", Buffer.from("feedfeed00000002", "hex"))).toBe("android-keystore");
    expect(classifyKeyFile("App.mobileprovision", Buffer.from("cms"))).toBe("ios-profile");
  });

  it("does not mistake other files for keys", () => {
    expect(classifyKeyFile("google-services.json", Buffer.from('{"project_info":{}}'))).toBe("unknown");
    expect(classifyKeyFile("server.p8", Buffer.from(pem("rsa")))).toBe("unknown");
    expect(classifyKeyFile("play-service.json", Buffer.from("{broken"))).toBe("unknown");
    expect(classifyKeyFile("empty.jks", Buffer.alloc(0))).toBe("unknown");
  });

  it("searches subfolders and never guesses between Apple keys", () => {
    const write = (file: string, text: string) => {
      fs.mkdirSync(path.dirname(path.join(KEYS_DIR, file)), { recursive: true });
      fs.writeFileSync(path.join(KEYS_DIR, file), text);
    };
    write("Google/anything.json", serviceAccount);
    write("Apple/AuthKey_AAAAAAAAAA.p8", pem("ec"));
    expect(findKeyFiles("google-json")).toEqual([path.join(KEYS_DIR, "Google/anything.json")]);
    expect(findAppleKeyFile()).toContain("AAAAAAAAAA");
    write("Apple/AuthKey_BBBBBBBBBB.p8", pem("ec"));
    expect(findAppleKeyFile()).toBeUndefined();
    expect(findAppleKeyFile("BBBBBBBBBB")).toContain("BBBBBBBBBB");
    expect(appleKeyIdFromName("/x/AuthKey_BBBBBBBBBB.p8")).toBe("BBBBBBBBBB");
    removeStoredKeyFiles("google-json");
    expect(findKeyFiles("google-json")).toEqual([]);
    expect(findKeyFiles("apple-p8")).toHaveLength(2);
    fs.rmSync(KEYS_DIR, { recursive: true });
  });
});
