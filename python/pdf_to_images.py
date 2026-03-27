import os
import argparse
import logging
from typing import List
from PyPDF2 import PdfReader, PdfWriter
from pdf2image import convert_from_path
from PIL import Image
import cv2
import pytesseract
from pytesseract import Output

# Configuration du logger
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler("pdf_to_images.log"),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Make the path configurable
PDF_BASE_DIR = os.environ.get("PDF_BASE_DIR", "uploads/patientAnalysis/")

def names_var(names_list: List[str]) -> List[str]:
    """Generate variations of names for better anonymization detection"""
    variations = set()
    for name in names_list:
        if not name.strip():
            continue
        variations.update([
            name, name.lower(), name.upper(),
            name.capitalize(), name.title()
        ])
        
        split_names = name.split()
        if len(split_names) > 1:
            variations.update([
                name.replace(" ", ""),
                name.replace(" ", "-"),
                name.replace(" ", "_")
            ])
            for part in split_names:
                variations.update([
                    part, part.lower(),
                    part.upper(), part.capitalize()
                ])
    return sorted(variations, key=len, reverse=True)

def blur_names(image_path: str, names_list: List[str]) -> Image:
    """Floute les noms spécifiés et toute leur ligne, retourne l'image PIL"""
    try:
        img_cv = cv2.imread(image_path)
        if img_cv is None:
            raise ValueError("Could not read image file")
            
        all_name_variations = names_var(names_list)
        data = pytesseract.image_to_data(img_cv, config=r'--oem 3 --psm 6 -l fra+eng', output_type=Output.DICT)
        
        # Dictionnaire pour stocker les lignes où des noms ont été détectés
        lines_to_blur = set()
        
        # D'abord, identifier toutes les lignes contenant des noms
        for i in range(len(data['text'])):
            text = data['text'][i].strip()
            if len(text) < 2:
                continue
                
            for name_variant in all_name_variations:
                if name_variant and name_variant in text:
                    # Ajouter le numéro de ligne à blurrer
                    lines_to_blur.add(data['line_num'][i])
                    break
        
        # Ensuite, flouter toutes les zones de ces lignes
        for i in range(len(data['text'])):
            if data['line_num'][i] in lines_to_blur:
                x, y, w, h = data['left'][i], data['top'][i], data['width'][i], data['height'][i]
                padding = 5
                x, y = max(0, x-padding), max(0, y-padding)
                w, h = min(w+2*padding, img_cv.shape[1]-x), min(h+2*padding, img_cv.shape[0]-y)
                if w > 0 and h > 0:
                    img_cv[y:y+h, x:x+w] = cv2.GaussianBlur(img_cv[y:y+h, x:x+w], (25,25), 30)
        
        # Convertir de OpenCV à PIL
        img_cv = cv2.cvtColor(img_cv, cv2.COLOR_BGR2RGB)
        return Image.fromarray(img_cv)
        
    except Exception as e:
        logger.error(f"Erreur dans blur_names: {str(e)}")
        raise

def process_image(image: Image, output_path: str, quality: int = 50, max_width: int = 800) -> str:
    """Compresse et redimensionne une image"""
    try:
        # Redimensionnement
        if max_width:
            image.thumbnail((max_width, max_width), Image.Resampling.LANCZOS)
        
        # Compression et sauvegarde
        image.save(output_path, "JPEG", 
                 quality=quality,
                 optimize=True,
                 progressive=True)
        
        logger.info(f"Image traitée sauvegardée: {output_path}")
        return output_path
        
    except Exception as e:
        logger.error(f"Erreur dans process_image: {str(e)}")
        raise

def convert_pdf_to_images(file_path: str, password: str = "", names_to_blur: List[str] = None) -> List[str]:
    """Convertit un PDF en images avec floutage et compression"""
    if names_to_blur is None:
        names_to_blur = []
    
    # Initialize these variables to avoid the UnboundLocalError if exceptions occur
    temp_images = []
    final_images = []
    
    try:
        logger.info(f"Conversion du PDF: {file_path} - Mot de passe: {password} - Noms à flouter: {names_to_blur}")
        id = file_path
        current_working_directory = os.getcwd()
        # Change this line to use patientAnalysis in the path
        sub_dir_file = PDF_BASE_DIR
        filename = id + ".pdf"
        file_path = os.path.join(current_working_directory, sub_dir_file + id, filename)
        decrypted_pdf_path = os.path.join(current_working_directory, sub_dir_file + id, 'dec' + filename)

        # Add debugging logs and path verification
        logger.info(f"Attempting to open file at path: {file_path}")
        logger.info(f"File exists: {os.path.exists(file_path)}")
        logger.info(f"Directory exists: {os.path.exists(os.path.dirname(file_path))}")
        
        # Check if the file exists and log the result
        if not os.path.exists(file_path):
            logger.error(f"File not found at path: {file_path}")
            return []

        # Ouvrir et décrypter le PDF
        with open(file_path, "rb") as file:
            reader = PdfReader(file)
            if reader.is_encrypted:
                reader.decrypt(password)

            # Créer une copie décryptée du PDF
            with open(decrypted_pdf_path, 'wb') as outfile:
                writer = PdfWriter()
                for page in reader.pages:
                    writer.add_page(page)
                writer.write(outfile)

        # Chemins des fichiers
        #pdf_path = f"{file_path}.pdf"
        
        # Conversion PDF en images
        images = convert_from_path(decrypted_pdf_path, dpi=250)
        
        for i, img in enumerate(images):
            # Sauvegarde temporaire
            temp_path = f"temp_page_{i+1}.png"
            img.save(temp_path, "PNG")
            temp_images.append(temp_path)
            
            # Floutage si nécessaire
            if names_to_blur:
                img = blur_names(temp_path, names_to_blur)
            else:
                img = Image.open(temp_path)
            
            # Compression et sauvegarde finale
            final_path = f"{file_path}_{i+1}.jpg"
            process_image(img, final_path, quality=60, max_width=1200)
            final_images.append(final_path)
            
            # Nettoyage
            os.remove(temp_path)
        
        return final_images
        
    except Exception as e:
        logger.error(f"Erreur dans convert_pdf_to_images: {str(e)}")
        # Nettoyage en cas d'erreur
        for f in temp_images + final_images:
            if os.path.exists(f):
                os.remove(f)
        return []  # Return empty list instead of raising to avoid UnboundLocalError

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description='Convert PDF to images with blur and compression')
    parser.add_argument('file_path', help='PDF file path without extension')
    parser.add_argument('--password', default="", help='PDF password')
    parser.add_argument('--blur_names', nargs='+', default=[], help='Names to blur')
    args = parser.parse_args()
    
    try:
        results = convert_pdf_to_images(
            args.file_path,
            args.password,
            args.blur_names
        )
        print(f"Images créées: {results}")
    except Exception as e:
        logger.error(f"Erreur principale: {str(e)}")
        # exit(1)
