import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Define the upload path
    // Extract the file name without extension
    const fileName = file.name;
    const baseName = path.basename(fileName, path.extname(fileName));

    // Define the upload directory path - Store in patientAnalysis folder
    const uploadDir = path.join(
      process.cwd(),
      'uploads',
      'patientAnalysis',
      baseName
    );

    // create the directory uploads/patientAnalysis/guid
    await mkdir(uploadDir, { recursive: true });

    // create the directory uploads/patientAnalysis/guid/result
    await mkdir(path.join(uploadDir, 'result'), { recursive: true });

    // Define the file path
    const filePath = path.join(uploadDir, fileName);

    // Ensure the uploads directory exists
    await writeFile(filePath, buffer);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json(
      { error: 'Error uploading file' },
      { status: 500 }
    );
  }
}
