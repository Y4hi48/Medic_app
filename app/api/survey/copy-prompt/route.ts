import { NextResponse } from "next/server";
import fs from "fs/promises"; // Utilisation de fs.promises pour une gestion asynchrone
import path from "path";

export async function POST(req: Request) {
  try {

    const { prompt, name } = await req.json();

    // Validation des champs requis
    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }
    if (!name) {
      return NextResponse.json({ error: "Prompt name is required" }, { status: 400 });
    }

      // Chemin du fichier (utilisez un chemin absolu ou relatif basé sur la racine du projet)
      const filePath = path.join(process.cwd(), "prompt", `${name}.md`);

      // Écriture du fichier
      await fs.writeFile(filePath, prompt, "utf-8");


    // Réponse de succès
    return NextResponse.json({ result: "success" });
  } catch (error) {
    console.error("[COPY PROMPT]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}