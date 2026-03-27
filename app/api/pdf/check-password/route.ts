import { NextResponse } from "next/server";
import { writeFile, unlink } from "fs/promises";
import { exec } from "child_process";
import { promisify } from "util";
import { join } from "path";
import { randomUUID } from "crypto";

const execAsync = promisify(exec);

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '20mb', // Augmentation de la limite à 20MB
    },
  },
};

export async function POST(req: Request) {
  let tempFilePath: string | null = null;
  
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const password = formData.get("password")?.toString() || "";

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    try {
      // Create a temporary file
      const buffer = await file.arrayBuffer();
      const tempFileName = `temp-${randomUUID()}.pdf`;
      tempFilePath = join("/tmp", tempFileName);
      await writeFile(tempFilePath, Buffer.from(buffer));

      // First check if PDF is encrypted without password
      try {
        const { stderr } = await execAsync(`pdfinfo "${tempFilePath}"`);
        // If no error and no encryption message, PDF is not encrypted
        if (!stderr.includes("Encrypted")) {
          return NextResponse.json({ requiresPassword: false });
        }
      } catch (error) {
        // If pdfinfo fails without password, it might be encrypted
        console.error("PDF appears to be encrypted", error);
      }

      // If no password provided, tell client we need one
      if (!password) {
        return NextResponse.json({ requiresPassword: true });
      }

      try {
        // Try to read PDF info with password
        await execAsync(`pdfinfo -upw "${password}" "${tempFilePath}"`);
        
        return NextResponse.json({ 
          requiresPassword: true,
          isPasswordCorrect: true 
        });
      } catch (passwordError) {
        console.error("Password verification failed", passwordError);
        return NextResponse.json({ 
          requiresPassword: true,
          isPasswordCorrect: false
        });
      }

    } catch (error) {
      console.error("Error checking PDF:", error);
      return NextResponse.json(
        { error: "Failed to process PDF", details: error instanceof Error ? error.message : 'Unknown error' },
        { status: 500 }
      );
    } finally {
      // Clean up temporary file
      if (tempFilePath) {
        try {
          await unlink(tempFilePath);
        } catch (error) {
          console.error("Error deleting temporary file:", error);
        }
      }
    }
  } catch (error) {
    console.error("Error processing request:", error);
    return NextResponse.json(
      { error: "Failed to process request", details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
} 