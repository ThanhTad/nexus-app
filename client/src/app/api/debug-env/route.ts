// client/src/app/api/debug-env/route.ts
import { NextResponse } from "next/server";

export async function GET() {
  // Lấy các biến môi trường từ process.env
  const uploadthingSecret = process.env.UPLOADTHING_SECRET;
  const uploadthingAppId = process.env.UPLOADTHING_APP_ID;
  const clerkSecret = process.env.CLERK_SECRET_KEY;

  // In ra console của server (terminal backend) để bạn có thể xem
  console.log("--- DEBUGGING ENV VARIABLES ---");
  console.log(
    "UPLOADTHING_SECRET:",
    uploadthingSecret
      ? `Loaded (${uploadthingSecret.substring(0, 10)}...)`
      : "!!! NOT LOADED !!!"
  );
  console.log(
    "UPLOADTHING_APP_ID:",
    uploadthingAppId ? "Loaded" : "!!! NOT LOADED !!!"
  );
  console.log(
    "CLERK_SECRET_KEY:",
    clerkSecret ? "Loaded" : "!!! NOT LOADED !!!"
  );
  console.log("-----------------------------");

  // Trả về một JSON response để bạn có thể xem trên trình duyệt
  return NextResponse.json({
    uploadthingSecretLoaded: !!uploadthingSecret,
    uploadthingAppIdLoaded: !!uploadthingAppId,
    clerkSecretLoaded: !!clerkSecret,
  });
}
