import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const uuid = searchParams?.get('uuid');

  if (!uuid) {
    return NextResponse.json(
      { error: 'Invalid or missing UUID' },
      { status: 400 }
    );
  }

  // Nettoyer le UUID
  const cleanUuid = uuid.replace(/["']/g, '');
  console.log('Cleaned UUID:', cleanUuid);

  // Check for file in the new path structure first (patientAnalysis folder)
  let filePath = path.join(
    process.cwd(),
    'uploads',
    'patientAnalysis',
    cleanUuid,
    'result',
    `${cleanUuid}.pdf`
  );

  console.log('Checking new path:', filePath);

  // If file not found in the new structure, check the legacy path
  if (!fs.existsSync(filePath)) {
    console.log('File not found in new structure, checking legacy path');
    filePath = path.join(
      process.cwd(),
      'uploads',
      cleanUuid,
      'result',
      `${cleanUuid}.pdf`
    );
    console.log('Checking legacy path:', filePath);
  }

  if (!fs.existsSync(filePath)) {
    return NextResponse.json(
      { error: `File not found: ${filePath}` },
      { status: 404 }
    );
  }

  try {
    // Lire le fichier et l'envoyer avec le type MIME approprié
    const fileBuffer = fs.readFileSync(filePath);

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${cleanUuid}.pdf"`,
      },
    });
  } catch (error) {
    console.error('Error during file download:', error);
    return NextResponse.json(
      { error: 'An error occurred during the download.' },
      { status: 500 }
    );
  }
}
