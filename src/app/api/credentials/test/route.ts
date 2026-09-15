import { NextResponse } from "next/server";
import {
  testGitToken,
  testGooglePlayJson,
  testGooglePlayP12,
  testAppleCredentials,
} from "@/lib/credentials/manager";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { type, data } = body;

    if (!type || !data) {
      return NextResponse.json(
        { valid: false, error: "Missing type or data in request" },
        { status: 400 }
      );
    }

    if (type === "github") {
      const token = data.token?.trim();
      const result = await testGitToken(token);
      return NextResponse.json(result);
    }

    if (type === "google-play") {
      if (data.p12Base64) {
        const result = await testGooglePlayP12({
          p12Base64: data.p12Base64,
          clientEmail: data.clientEmail,
          password: data.password || "notasecret",
        });
        return NextResponse.json(result);
      }
      const jsonContent = data.jsonContent;
      const result = await testGooglePlayJson(jsonContent);
      return NextResponse.json(result);
    }

    if (type === "apple") {
      const { issuerId, keyId, privateKey } = data;
      const result = await testAppleCredentials({ issuerId, keyId, privateKey });
      return NextResponse.json(result);
    }

    return NextResponse.json(
      { valid: false, error: `Unsupported test provider: ${type}` },
      { status: 400 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { valid: false, error: `Test failed: ${msg}` },
      { status: 500 }
    );
  }
}
