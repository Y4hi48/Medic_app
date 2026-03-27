#!/usr/bin/env python3
"""
PDF/Document Content Extraction Script for AI DiagMe
Leverages existing PDF processing infrastructure
"""

import os
import sys
import json
import argparse
import logging
from pathlib import Path
from typing import Optional, Dict, Any

# Force UTF-8 encoding for Windows compatibility
if sys.platform == "win32":
    # Reconfigure stdout and stderr to use UTF-8
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')

# Import existing PDF processing tools
from pdfminer.high_level import extract_text
import pdfplumber
from pdf2image import convert_from_path
import pytesseract
from PIL import Image
import cv2
import numpy as np

# For DOCX support
try:
    from docx import Document
    DOCX_AVAILABLE = True
except ImportError:
    DOCX_AVAILABLE = False

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configure tesseract path for Windows
import platform
if platform.system() == "Windows":
    # Try to find tesseract executable
    import shutil
    tesseract_path = shutil.which('tesseract')
    if tesseract_path:
        pytesseract.pytesseract.tesseract_cmd = tesseract_path
        logger.info(f"Tesseract found at: {tesseract_path}")
    else:
        logger.warning("Tesseract not found in PATH")

if not DOCX_AVAILABLE:
    logger.warning("python-docx not available. DOCX support disabled.")

def extract_text_pdfminer(file_path: str, password: Optional[str] = None) -> str:
    """Extract text using pdfminer (handles most text-based PDFs)"""
    try:
        return extract_text(file_path, password=password)
    except Exception as e:
        logger.warning(f"pdfminer extraction failed: {e}")
        return ""

def extract_text_pdfplumber(file_path: str, password: Optional[str] = None) -> str:
    """Extract text using pdfplumber (better for structured documents)"""
    try:
        text = ""
        with pdfplumber.open(file_path, password=password) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        return text
    except Exception as e:
        logger.warning(f"pdfplumber extraction failed: {e}")
        return ""

def extract_text_ocr(file_path: str, password: Optional[str] = None) -> str:
    """Extract text using OCR for image-based PDFs"""
    try:
        # Check if tesseract is available
        try:
            import subprocess
            result = subprocess.run(['tesseract', '--version'], 
                                  capture_output=True, text=True, timeout=5)
            if result.returncode != 0:
                raise FileNotFoundError("tesseract command failed")
        except (FileNotFoundError, subprocess.TimeoutExpired, Exception):
            logger.warning("Tesseract OCR is not available. Skipping OCR extraction.")
            return ""
        
        # Convert PDF to images
        images = convert_from_path(file_path, dpi=300)
        
        text = ""
        for i, image in enumerate(images):
            # Convert PIL image to numpy array for OpenCV processing
            image_np = np.array(image)
            
            # Enhance image for better OCR
            gray = cv2.cvtColor(image_np, cv2.COLOR_RGB2GRAY)
            
            # Apply preprocessing for better OCR results
            # Gaussian blur to reduce noise
            blurred = cv2.GaussianBlur(gray, (1, 1), 0)
            
            # Threshold to get black and white image
            _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
            
            # Convert back to PIL Image for pytesseract
            processed_image = Image.fromarray(thresh)
            
            # Extract text using OCR
            page_text = pytesseract.image_to_string(
                processed_image, 
                lang='eng+fra+spa+ita+por',  # Support multiple languages
                config='--psm 1 --oem 3'     # Page segmentation and OCR engine modes
            )
            
            if page_text.strip():
                text += f"--- Page {i+1} ---\n{page_text}\n"
        
        return text
    except Exception as e:
        logger.warning(f"OCR extraction failed: {e}")
        return ""

def extract_pdf_content(file_path: str, password: Optional[str] = None) -> Dict[str, Any]:
    """
    Extract content from PDF using multiple methods
    Returns the best available content
    """
    
    if not os.path.exists(file_path):
        return {"success": False, "error": "File not found"}
    
    # Try different extraction methods in order of preference
    extraction_methods = [
        ("pdfminer", extract_text_pdfminer),
        ("pdfplumber", extract_text_pdfplumber),
        ("ocr", extract_text_ocr)
    ]
    
    best_content = ""
    successful_method = None
    
    for method_name, extraction_func in extraction_methods:
        try:
            logger.info(f"Trying {method_name} extraction...")
            content = extraction_func(file_path, password)
            
            if content and len(content.strip()) > 50:  # Minimum viable content
                logger.info(f"Successfully extracted content using {method_name}")
                best_content = content
                successful_method = method_name
                break
            elif content:
                # Keep shorter content as fallback
                if len(content.strip()) > len(best_content.strip()):
                    best_content = content
                    successful_method = method_name
                    
        except Exception as e:
            logger.warning(f"Method {method_name} failed: {e}")
            continue
    
    if best_content:
        return {
            "success": True,
            "content": best_content.strip(),
            "extraction_method": successful_method,
            "content_length": len(best_content.strip())
        }
    else:
        return {
            "success": False,
            "error": "Could not extract readable text from PDF. The document may be image-based or corrupted.",
            "extraction_attempts": [method[0] for method in extraction_methods]
        }

def extract_docx_content(file_path: str) -> Dict[str, Any]:
    """Extract text from DOCX files"""
    try:
        if not DOCX_AVAILABLE:
            return {
                "success": False,
                "error": "python-docx package not available. Please install: pip install python-docx",
                "method": "docx_extraction",
                "file_path": file_path
            }
        
        doc = Document(file_path)
        text = ""
        
        # Extract text from paragraphs
        for paragraph in doc.paragraphs:
            text += paragraph.text + "\n"
        
        # Extract text from tables
        for table in doc.tables:
            for row in table.rows:
                row_text = []
                for cell in row.cells:
                    row_text.append(cell.text.strip())
                text += " | ".join(row_text) + "\n"
        
        if text.strip():
            return {
                "success": True,
                "content": text.strip(),
                "method": "docx_extraction",
                "file_path": file_path
            }
        else:
            return {
                "success": False,
                "error": "No text content found in DOCX file",
                "method": "docx_extraction",
                "file_path": file_path
            }
            
    except Exception as e:
        logger.error(f"DOCX content extraction failed: {e}")
        return {
            "success": False,
            "error": f"DOCX processing error: {str(e)}",
            "method": "docx_extraction",
            "file_path": file_path
        }

def extract_image_content(file_path: str) -> Dict[str, Any]:
    """Extract text from image files using OCR"""
    try:
        # Load image
        image = Image.open(file_path)
        
        # Convert to RGB if necessary
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # Enhance image for better OCR (same preprocessing as PDF OCR)
        cv_image = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
        
        # Convert to grayscale
        gray = cv2.cvtColor(cv_image, cv2.COLOR_BGR2GRAY)
        
        # Apply Gaussian blur
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        
        # Apply thresholding
        _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        
        # Convert back to PIL Image
        processed_image = Image.fromarray(thresh)
        
        # Perform OCR with multiple languages
        languages = ['eng', 'fra', 'spa', 'deu', 'ita', 'por']  # English, French, Spanish, German, Italian, Portuguese
        best_text = ""
        
        for lang in languages:
            try:
                text = pytesseract.image_to_string(processed_image, lang=lang, config='--psm 3')
                if len(text.strip()) > len(best_text.strip()):
                    best_text = text
            except Exception:
                continue
        
        # If no language worked well, try the original image
        if len(best_text.strip()) < 50:
            try:
                best_text = pytesseract.image_to_string(image, config='--psm 3')
            except Exception as e:
                logger.error(f"Direct image OCR failed: {e}")
        
        if best_text.strip():
            return {
                "success": True,
                "content": best_text.strip(),
                "method": "image_ocr",
                "file_path": file_path
            }
        else:
            return {
                "success": False,
                "error": "No text could be extracted from the image",
                "method": "image_ocr",
                "file_path": file_path
            }
            
    except Exception as e:
        logger.error(f"Image content extraction failed: {e}")
        return {
            "success": False,
            "error": f"Image processing error: {str(e)}",
            "method": "image_ocr",
            "file_path": file_path
        }

def main():
    """Main function for command line usage"""
    parser = argparse.ArgumentParser(description='Extract content from PDF, DOCX, and image files')
    parser.add_argument('file_path', help='Path to the file (PDF, DOCX, or image)')
    parser.add_argument('--password', help='Password for encrypted PDFs', default=None)
    parser.add_argument('--image-mode', action='store_true', help='Force image processing mode for image files')
    parser.add_argument('--docx-mode', action='store_true', help='Force DOCX processing mode')
    
    args = parser.parse_args()
    
    # Determine file type and processing mode
    file_ext = Path(args.file_path).suffix.lower()
    image_extensions = {'.png', '.jpg', '.jpeg', '.gif', '.bmp', '.tiff', '.tif', '.webp'}
    
    if args.docx_mode or file_ext == '.docx':
        result = extract_docx_content(args.file_path)
    elif args.image_mode or file_ext in image_extensions:
        result = extract_image_content(args.file_path)
    else:
        result = extract_pdf_content(args.file_path, args.password)
    
    # Clean the content to handle Unicode issues
    if result.get("success") and "content" in result:
        # Replace problematic Unicode characters
        content = result["content"]
        # Replace non-breaking hyphen and other problematic chars
        content = content.replace('\u2011', '-')  # non-breaking hyphen
        content = content.replace('\u2013', '-')  # en dash  
        content = content.replace('\u2014', '-')  # em dash
        content = content.replace('\u2018', "'")  # left single quotation mark
        content = content.replace('\u2019', "'")  # right single quotation mark
        content = content.replace('\u201c', '"')  # left double quotation mark
        content = content.replace('\u201d', '"')  # right double quotation mark
        content = content.replace('\u2026', '...')  # horizontal ellipsis
        result["content"] = content
    
    # Output JSON for Node.js consumption with ASCII encoding to avoid Unicode issues
    try:
        print(json.dumps(result, ensure_ascii=True, indent=None))
    except UnicodeEncodeError as e:
        # Fallback: create error response if JSON encoding still fails
        error_result = {
            "success": False,
            "error": f"Unicode encoding error: {str(e)}",
            "method": "encoding_fallback"
        }
        print(json.dumps(error_result, ensure_ascii=True, indent=None))
        sys.exit(1)
    
    # Exit with appropriate code
    sys.exit(0 if result["success"] else 1)

if __name__ == "__main__":
    main()
