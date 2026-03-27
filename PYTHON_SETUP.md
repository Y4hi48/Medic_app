# Python Environment Setup Guide

This project supports multiple Python environment setups. Choose the option that best fits your deployment needs.

## Option 1: Virtual Environment (venv) - RECOMMENDED

Virtual environments provide better isolation and are easier to deploy.

### Windows Setup:
```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
venv\Scripts\activate

# Upgrade pip
python -m pip install --upgrade pip

# Install dependencies
pip install -r requirements.txt
```

### Linux/Mac Setup:
```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
source venv/bin/activate

# Upgrade pip
python -m pip install --upgrade pip

# Install dependencies
pip install -r requirements.txt
```

### Environment Configuration:
Update your `.env` file with the correct Python path:

**Windows:**
```
PYTHON_PATH="C:/path/to/your/project/venv/Scripts/python.exe"
```

**Linux/Mac:**
```
PYTHON_PATH="/path/to/your/project/venv/bin/python"
```

## Option 2: Conda Environment

If you prefer using conda:

```bash
# Create conda environment
conda create -n aidiagme python=3.11

# Activate environment
conda activate aidiagme

# Install dependencies
pip install -r requirements.txt
```

### Environment Configuration:
```
PYTHON_PATH="conda run -n aidiagme python"
```

Or use the full path:
```
PYTHON_PATH="C:/Users/username/miniconda3/envs/aidiagme/python.exe"
```

## Required Python Packages

The `requirements.txt` file includes all necessary packages:

- **PDF Processing**: pdfminer.six, PyPDF2, pdfplumber, PyMuPDF
- **Document Processing**: python-docx
- **Image Processing**: Pillow, opencv-python-headless
- **OCR**: pytesseract
- **AI Services**: anthropic, google-generativeai
- **Web Scraping**: requests
- **PDF Generation**: weasyprint
- **Database**: psycopg2-binary
- **Utilities**: python-dotenv, PyYAML, numpy

## Deployment Notes

1. **Always use virtual environments** in production for better dependency isolation
2. **Pin package versions** (as done in requirements.txt) for reproducible deployments
3. **Test the Python environment** before deploying by running a simple document processing test
4. **Ensure pytesseract** has access to tesseract-ocr binary if using OCR features

## Troubleshooting

### Common Issues:

1. **Import errors**: Make sure all packages from requirements.txt are installed
2. **Path issues**: Use absolute paths in PYTHON_PATH environment variable
3. **Permission errors**: Ensure the Python executable has necessary permissions
4. **Missing system dependencies**: Some packages may require system libraries (e.g., tesseract for OCR)

### Testing Your Setup:

```python
# Test script to verify Python environment
import sys
print(f"Python path: {sys.executable}")
print(f"Python version: {sys.version}")

# Test key packages
try:
    import pdfminer.six
    import PIL
    import cv2
    import anthropic
    print("✅ All required packages are available")
except ImportError as e:
    print(f"❌ Missing package: {e}")
```
