import argparse
from weasyprint import HTML
import os
import shutil
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def copy_resources(result_dir):
    """Copy required resource files to the result directory"""
    current_working_directory = os.getcwd()
    templates_dir = os.path.join(current_working_directory, "templates")
    
    files_to_copy = ["style.css", "point_red.png", "logo.png", "bloc.png"]
    for file_name in files_to_copy:
        source = os.path.join(templates_dir, file_name)
        destination = os.path.join(result_dir, file_name)
        if os.path.exists(source):
            shutil.copy(source, destination)
            logger.info(f"Copied {file_name} from templates to result directory")
        else:
            logger.warning(f"Warning: {file_name} is missing in the templates directory")

def main():
    parser = argparse.ArgumentParser(description='Generate PDF from HTML')
    parser.add_argument('filename', type=str, help='filename without extension')
    args = parser.parse_args()

    try:
        # Define paths
        current_working_directory = os.getcwd()
        result_dir = os.path.join(current_working_directory, "uploads", "animalAnalysis", args.filename, "result")
        
        # Input HTML and output PDF paths
        html_path = os.path.join(result_dir, f"data_{args.filename}.html")
        pdf_path = os.path.join(result_dir, f"{args.filename}.pdf")
        
        # Check if HTML file exists
        if not os.path.exists(html_path):
            raise FileNotFoundError(f"HTML file not found: {html_path}")
        
        logger.info(f"Reading HTML from: {html_path}")
        logger.info(f"Will write PDF to: {pdf_path}")
        
        # Copy resource files
        copy_resources(result_dir)
        
        try:
            # Generate PDF
            HTML(html_path).write_pdf(pdf_path)
            logger.info("PDF generated successfully!")
        except Exception as e:
            logger.error(f"Failed to generate PDF: {str(e)}")
            raise
            
    except Exception as e:
        logger.error(f"Error in PDF generation process: {str(e)}")
        raise

if __name__ == "__main__":
    main() 