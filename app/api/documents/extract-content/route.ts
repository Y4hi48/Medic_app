import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import { join } from 'path';
import { readFile } from 'fs/promises';
import prisma from '@/lib/prisma';

// Simple in-memory cache for extracted content
const contentCache = new Map<string, { content: string; timestamp: number; method: string }>();
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds

function getCacheKey(documentId: string, filePath: string): string {
  return `${documentId}:${filePath}`;
}

function getCachedContent(cacheKey: string): { content: string; method: string } | null {
  const cached = contentCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return { content: cached.content, method: cached.method };
  }
  if (cached) {
    contentCache.delete(cacheKey); // Remove expired cache
  }
  return null;
}

function setCachedContent(cacheKey: string, content: string, method: string): void {
  contentCache.set(cacheKey, {
    content,
    timestamp: Date.now(),
    method
  });
}

export async function POST(request: NextRequest) {
  try {
    const { documentId, userId } = await request.json();

    if (!documentId || !userId) {
      return NextResponse.json({ 
        success: false, 
        error: 'Document ID and User ID required' 
      }, { status: 400 });
    }

    // Find the document in database
    const document = await prisma.userDocument.findFirst({
      where: {
        id: documentId,
        userId: userId,
        deletedAt: null
      }
    });

    if (!document) {
      return NextResponse.json({ 
        success: false, 
        error: 'Document not found' 
      }, { status: 404 });
    }

    // Check cache first
    const cacheKey = getCacheKey(documentId, document.filePath);
    const cachedResult = getCachedContent(cacheKey);
    if (cachedResult) {
      return NextResponse.json({
        success: true,
        content: cachedResult.content,
        extractionMethod: `${cachedResult.method}_cached`
      });
    }

    // For text files, read directly
    if (document.fileType === 'text/plain') {
      try {
        const textContent = await readFile(document.filePath, 'utf-8');
        setCachedContent(cacheKey, textContent, 'direct_text');
        return NextResponse.json({
          success: true,
          content: textContent,
          extractionMethod: 'direct_text'
        });
      } catch {
        return NextResponse.json({
          success: false,
          error: 'Failed to read text file'
        }, { status: 500 });
      }
    }

    // For PDFs, use the existing Python PDF processing system
    if (document.fileType === 'application/pdf') {
      try {
        const content = await extractPDFContent(document.filePath, document.filePassword);
        setCachedContent(cacheKey, content, 'pdf_processing');
        return NextResponse.json({
          success: true,
          content: content,
          extractionMethod: 'pdf_processing'
        });
      } catch (error) {
        console.error('PDF extraction error:', error);
        return NextResponse.json({
          success: false,
          error: 'Failed to extract PDF content'
        }, { status: 500 });
      }
    }

    // For images, use OCR
    if (document.fileType.startsWith('image/')) {
      try {
        const content = await extractImageContent(document.filePath);
        setCachedContent(cacheKey, content, 'image_ocr');
        return NextResponse.json({
          success: true,
          content: content,
          extractionMethod: 'image_ocr'
        });
      } catch (error) {
        console.error('Image OCR error:', error);
        return NextResponse.json({
          success: false,
          error: 'Failed to extract text from image'
        }, { status: 500 });
      }
    }

    // For DOCX files
    if (document.fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      try {
        const content = await extractDocxContent(document.filePath);
        setCachedContent(cacheKey, content, 'docx_processing');
        return NextResponse.json({
          success: true,
          content: content,
          extractionMethod: 'docx_processing'
        });
      } catch (error) {
        console.error('DOCX extraction error:', error);
        return NextResponse.json({
          success: false,
          error: 'Failed to extract DOCX content'
        }, { status: 500 });
      }
    }

    // For other file types
    return NextResponse.json({
      success: false,
      error: `File type ${document.fileType} is not supported for content extraction`
    }, { status: 400 });

  } catch (error) {
    console.error('Content extraction error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}

async function extractDocxContent(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const pythonCommand = process.env.PYTHON_PATH || 'python';
    const scriptPath = join(process.cwd(), 'python', 'extract_pdf_content.py');
    
    const args = [scriptPath, filePath, '--docx-mode'];

    console.log('Executing DOCX command:', pythonCommand, args); // Debug logging
    
    const childProcess = spawn(pythonCommand, args, {
      cwd: process.cwd(),
      env: {
        ...process.env,
        PYTHONIOENCODING: 'utf-8',
        PYTHONUTF8: '1'
      }
    });
    
    let output = '';
    let errorOutput = '';

    childProcess.stdout.on('data', (data) => {
      output += data.toString();
    });

    childProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    childProcess.on('close', (code) => {
      console.log('DOCX extraction exit code:', code); // Debug logging
      if (code === 0) {
        try {
          const result = JSON.parse(output);
          if (result.success) {
            resolve(result.content);
          } else {
            reject(new Error(result.error || 'DOCX extraction failed'));
          }
        } catch {
          reject(new Error('Failed to parse DOCX extraction result'));
        }
      } else {
        reject(new Error(`DOCX extraction failed with code ${code}: ${errorOutput}`));
      }
    });

    childProcess.on('error', (error) => {
      reject(new Error(`Failed to start Python process: ${error.message}`));
    });
  });
}

async function extractImageContent(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const pythonCommand = process.env.PYTHON_PATH || 'python';
    const scriptPath = join(process.cwd(), 'python', 'extract_pdf_content.py');
    
    const args = [scriptPath, filePath, '--image-mode'];

    console.log('Executing image command:', pythonCommand, args); // Debug logging
    
    const childProcess = spawn(pythonCommand, args, {
      cwd: process.cwd(),
      env: {
        ...process.env,
        PYTHONIOENCODING: 'utf-8',
        PYTHONUTF8: '1'
      }
    });
    
    let output = '';
    let errorOutput = '';

    childProcess.stdout.on('data', (data) => {
      output += data.toString();
    });

    childProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    childProcess.on('close', (code) => {
      console.log('Image OCR exit code:', code); // Debug logging
      if (code === 0) {
        try {
          const result = JSON.parse(output);
          if (result.success) {
            resolve(result.content);
          } else {
            reject(new Error(result.error || 'Image OCR failed'));
          }
        } catch {
          reject(new Error('Failed to parse image OCR result'));
        }
      } else {
        reject(new Error(`Image OCR failed with code ${code}: ${errorOutput}`));
      }
    });

    childProcess.on('error', (error) => {
      reject(new Error(`Failed to start Python process: ${error.message}`));
    });
  });
}

async function extractPDFContent(filePath: string, password?: string | null): Promise<string> {
  return new Promise((resolve, reject) => {
    // Since the environment is already activated, use direct python call
    const pythonCommand = process.env.PYTHON_PATH || 'python';
    const scriptPath = join(process.cwd(), 'python', 'extract_pdf_content.py');
    
    // Build arguments array properly
    const args = [scriptPath, filePath];
    if (password) {
      args.push('--password', password);
    }

    console.log('Executing command:', pythonCommand, args); // Debug logging
    
    const childProcess = spawn(pythonCommand, args, {
      cwd: process.cwd(),
      env: {
        ...process.env,
        PYTHONIOENCODING: 'utf-8',
        PYTHONUTF8: '1'
      }
    });
    
    let output = '';
    let errorOutput = '';

    childProcess.stdout.on('data', (data) => {
      output += data.toString();
    });

    childProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    childProcess.on('close', (code) => {
      console.log('Python process exit code:', code); // Debug logging
      console.log('Python stdout:', output.substring(0, 500)); // Debug logging (truncated)
      console.log('Python stderr:', errorOutput.substring(0, 500)); // Debug logging (truncated)
      
      if (code === 0) {
        try {
          const result = JSON.parse(output);
          if (result.success) {
            resolve(result.content);
          } else {
            reject(new Error(result.error || 'PDF extraction failed'));
          }
        } catch {
          console.error('Raw output:', output);
          reject(new Error('Failed to parse PDF extraction result'));
        }
      } else {
        reject(new Error(`PDF extraction failed with code ${code}: ${errorOutput}`));
      }
    });

    childProcess.on('error', (error) => {
      console.error('Spawn error:', error);
      reject(new Error(`Failed to start Python process: ${error.message}`));
    });
  });
}
