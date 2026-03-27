import argparse
from weasyprint import HTML
import os
import shutil
import logging
import sys

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def copy_resources(templates_dir, result_dir):
    """Copy required resource files to the result directory only if they don't already exist"""
    # Define paths for different resource types
    common_dir = os.path.join(os.path.dirname(templates_dir), "common")
    patient_dir = os.path.join(templates_dir, "patient")
    
    # Define files and their source directories
    resources = [
        {"name": "patient.style.css", "dir": patient_dir, "dest_name": "patient.style.css"},
        {"name": "point_red.png", "dir": common_dir, "dest_name": "point_red.png"},
        {"name": "logo.png", "dir": common_dir, "dest_name": "logo.png"},
        {"name": "bloc.png", "dir": common_dir, "dest_name": "bloc.png"}
    ]
    
    for resource in resources:
        destination = os.path.join(result_dir, resource["dest_name"])
        
        # Skip if file already exists in result directory
        if os.path.exists(destination):
            logger.info(f"File {resource['dest_name']} already exists in result directory, skipping copy")
            continue
            
        # Copy file if it doesn't exist in result directory
        source = os.path.join(resource["dir"], resource["name"])
        if os.path.exists(source):
            shutil.copy(source, destination)
            logger.info(f"Copied {resource['name']} from {resource['dir']} to result directory as {resource['dest_name']}")
        else:
            logger.warning(f"Warning: {resource['name']} is missing in the {resource['dir']} directory")

def main():
    parser = argparse.ArgumentParser(description='Generate PDF from HTML')
    parser.add_argument('filename', type=str, help='filename without extension')
    args = parser.parse_args()

    # Define paths
    current_working_directory = os.getcwd()
    templates_dir = os.path.join(current_working_directory, "templates")
    result_dir = os.path.join(current_working_directory, "uploads", "patientAnalysis", args.filename, "result")
    
    # Input HTML and output PDF paths
    html_path = os.path.join(result_dir, f"data_{args.filename}.html")
    pdf_path = os.path.join(result_dir, f"{args.filename}.pdf")
    
    # Check if HTML file exists
    if not os.path.exists(html_path):
        logger.error(f"HTML file not found: {html_path}")
        raise FileNotFoundError(f"HTML file not found: {html_path}")
    
    # Get HTML file size for debugging
    html_size = os.path.getsize(html_path) / 1024  # Size in KB
    logger.info(f"HTML file size: {html_size:.2f} KB")
    
    # Copy resource files from templates
    copy_resources(templates_dir, result_dir)
    
    try:
        # Generate PDF with increased timeout and memory
        logger.info(f"Starting PDF generation from {html_path}")
        HTML(html_path).write_pdf(pdf_path)
        
        # Verify PDF was created and log its size
        if os.path.exists(pdf_path):
            pdf_size = os.path.getsize(pdf_path) / 1024  # Size in KB
            logger.info(f"PDF generated successfully! Size: {pdf_size:.2f} KB")
        else:
            logger.error("PDF file not created even though no exception was raised")
            sys.exit(1)
    except Exception as e:
        logger.error(f"Failed to generate PDF: {str(e)}")
        raise

if __name__ == "__main__":
    main()
