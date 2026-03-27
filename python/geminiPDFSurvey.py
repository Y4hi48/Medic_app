import google.generativeai as genai
import os
import argparse
from pdfminer.high_level import extract_text
import unicodedata
import re
import base64
from pathlib import Path
from typing import List, Dict, Union
from dotenv import load_dotenv
import logging
from dataclasses import dataclass
from pdf_to_images import convert_pdf_to_images
import pdfplumber
import json
import datetime
import psycopg2
from psycopg2.extras import Json
from urllib.parse import urlparse
from utils.ai_config import AIConfigManager
from google.api_core.exceptions import DeadlineExceeded
import time

# Configure logging
log_directory = os.getcwd()
log_file = os.path.join(log_directory, "../logs/geminipdfsurvey.log")

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(log_file),
        logging.StreamHandler()
    ]
)

logger = logging.getLogger(__name__)

@dataclass
class PatientProfile:
    """Data class to store patient profile information"""
    filename: str
    age: str
    sexe: str
    poids: str
    taille: str
    alcool: str
    allergie: str
    fume: str
    physique: str
    regime: str
    antecedents_medicaux: str
    medicament_en_cours: str
    symptomes_actuels: str
    histoire_familiale: str
    password: str
    nomprenom: str
    raison: str
    lang: str
    prompt: str = ""
    header: str = ""
    footer: str = ""

    def get_normalized_lang(self) -> str:
        """Return the normalized language code (e.g., 'fr-FR' -> 'fr')"""
        return self.lang.split('-')[0].lower()

class MedicalSurveyProcessor:
    def __init__(self, api_key: str, model: str, temperature: float = 0, top_p: float = 0.7):
        """Initialize the processor with API credentials and model settings"""
        genai.configure(api_key=api_key)
        self.model = genai.GenerativeModel(model_name=model,
                                         generation_config=genai.types.GenerationConfig(
                                             temperature=temperature,
                                             top_p=top_p,
                                             max_output_tokens=65536
                                         ))
        self.conversation_history = []
        self.result = []

    def convertPdfToImages(self, pdf_filename: str, pdf_password: str, nomprenom: str) -> List[str]:
        """Convert PDF pages to images and return a list of image paths"""
        try:
            logger.info(f"convertPdfToImages to {pdf_filename} - {pdf_password} - {nomprenom}")
            image_paths = convert_pdf_to_images(pdf_filename, pdf_password, [nomprenom])
            logger.info(f"image_paths= {image_paths}")
            return image_paths
        except Exception as e:
            logger.error(f"Failed to convert PDF to images: {e}")
            raise

    def extract_text_from_pdf(self, pdf_path: Path, password: str = None, nomprenom: str = None) -> str:
        """Extract text from PDF file with error handling"""
        try:
            text = extract_text(pdf_path, password)
            
            # Save debug output
            debug_path = pdf_path.parent / f"debugtext_{pdf_path.stem}.txt"
            with open(debug_path, 'w', encoding='utf-8') as f:
                f.write(text)
                
            # Clean and anonymize text
            anonymized_text = self.replace_names(text, self.names_var([nomprenom]))
            
            # Save cleaned text
            clean_path = pdf_path.parent / f"text_{pdf_path.stem}.txt"
            with open(clean_path, 'w', encoding='utf-8') as f:
                f.write(anonymized_text)
                
            return anonymized_text
        except Exception as e:
            logger.error(f"Failed to extract text from PDF: {e}")
            return ""

    def extract_text_and_tables_from_pdf(self, pdf_path: Path, password: str = None, nomprenom: str = None) -> str:
        """Extract text and tables from PDF file with error handling"""
        try:
            all_text = ""

            with pdfplumber.open(pdf_path, password=password) as pdf:
                for page_number, page in enumerate(pdf.pages):
                    page_text = page.extract_text()
                    if page_text:
                        all_text += f"=== Page {page_number + 1} ===\n{page_text}\n\n"

                    tables = page.extract_tables()
                    if tables:
                        all_text += f"=== Tables from page {page_number + 1} ===\n"
                        for i, table in enumerate(tables):
                            all_text += f"Table {i + 1}:\n"
                            for row in table:
                                all_text += f"{row}\n"
                            all_text += "\n"

            logger.info(f"Successfully extracted {len(all_text)} characters from PDF")

            # Save debug output
            debug_path = pdf_path.parent / f"debugtext_{pdf_path.stem}.txt"
            with open(debug_path, 'w', encoding='utf-8') as f:
                f.write(all_text)

            # Anonymize text
            anonymized_text = self.replace_names(all_text, self.names_var([nomprenom]))

            # Save cleaned text
            clean_path = pdf_path.parent / f"text_{pdf_path.stem}.txt"
            with open(clean_path, 'w', encoding='utf-8') as f:
                f.write(anonymized_text)            

            return anonymized_text

        except Exception as e:
            logger.error(f"Failed to extract text and tables from PDF: {e}")
            return ""

    def normalize_text(self, text):
        """Normalize text by removing accents and non-ASCII characters"""
        return unicodedata.normalize('NFD', text).encode('ascii', 'ignore').decode('utf-8').lower()

    def replace_names(self, text: str, names_list: List[str]) -> str:
        """Replace all variations of names in the text with [Anonymized]"""
        for old_name in names_list:
            text = re.sub(re.escape(old_name), "[Anonymized]", text, flags=re.IGNORECASE)

        text = re.sub(r"(?<=\s)(Dr|Mr|Mme|Prof)\s+[A-ZÀ-ÿa-z\-]+", "[Anonymized]", text, flags=re.IGNORECASE)
        return text

    def names_var(self, names_list: List[str]) -> List[str]:
        """Generate variations of names for anonymization"""
        variations = []
        for name in names_list:
            split_names = name.split()
            for split_name in split_names:
                variations.extend([
                    split_name.capitalize(),
                    split_name.upper(),
                    split_name.lower(),
                    split_name.title(),
                    split_name.swapcase()
                ])
            variations.append(name.replace(" ", ""))
            variations.append(name.lower().replace(" ", ""))
        return variations

    def generate_detail_prompt(self, profile: PatientProfile, text: str) -> str:
        """Generate the detail prompt with minimal structure"""
        base_prompt = f"""
        Patient Profile:
        - Reason for analysis: {profile.raison}
        - Sex: {profile.sexe}
        - Age: {profile.age}
        - Height: {profile.taille} 
        - Weight: {profile.poids} 
        - Tobacco use: {profile.fume}
        - Alcohol consumption: {profile.alcool}
        - Physical activity: {profile.physique}
        - Diet: {profile.regime}
        - Medical history: {profile.antecedents_medicaux}
        - Current medications: {profile.medicament_en_cours}
        - Current symptoms: {profile.symptomes_actuels}
        - Family medical history: {profile.histoire_familiale}
        - Allergies: {profile.allergie}
        
        <document>
        {text}
        </document>
        """
        return base_prompt

    def send_messages_to_gemini(self, prompt_template: str, content: Dict) -> str:
        """Send messages to Gemini API and handle responses with retry logic."""
        self.conversation_history.append(content)
        # Combine prompt template and content
        full_prompt = f"{prompt_template}\n\n{content['content']}"
        max_retries = 3
        for attempt in range(1, max_retries + 1):
            try:
                # Send request to Gemini with extended timeout
                response = self.model.generate_content(
                    full_prompt,
                    request_options={"timeout": 300}
                )
                # Parse response
                response_data = response.text
                self.result.append(response_data)
                # Append assistant response to conversation history
                self.conversation_history.append({"role": "assistant", "content": response_data})
                break
            except DeadlineExceeded as e:
                logger.warning(f"Deadline exceeded on attempt {attempt}/{max_retries}, retrying...")
                if attempt < max_retries:
                    time.sleep(2 ** attempt)
                    continue
                else:
                    logger.error(f"Exceeded maximum retries for Gemini: {e}")
                    raise
            except Exception as e:
                logger.error(f"Failed to send message to Gemini: {e}")
                raise
        return "".join(self.result)

    def send_messages_to_gemini_image(self, prompt_template: str, content: Dict) -> str:
        """Send messages with images to Gemini API and handle responses with retry logic."""
        self.conversation_history.append(content)
        # Extract images and text from content
        images = []
        text_parts = []
        for part in content['content']:
            if part['type'] == 'image':
                # Convert base64 to image for Gemini
                image_data = base64.b64decode(part['source']['data'])
                images.append(image_data)
            elif part['type'] == 'text':
                text_parts.append(part['text'])
        # Combine prompt template and text content
        full_prompt = f"{prompt_template}\n\n{''.join(text_parts)}"
        max_retries = 3
        for attempt in range(1, max_retries + 1):
            try:
                # Send request to Gemini with images and extended timeout
                response = self.model.generate_content(
                    [*images, full_prompt],
                    request_options={"timeout": 300}
                )
                # Parse response
                response_data = response.text
                self.result.append(response_data)
                # Append assistant response to conversation history
                self.conversation_history.append({"role": "assistant", "content": response_data})
                break
            except DeadlineExceeded as e:
                logger.warning(f"Deadline exceeded on attempt {attempt}/{max_retries} for images, retrying...")
                if attempt < max_retries:
                    time.sleep(2 ** attempt)
                    continue
                else:
                    logger.error(f"Exceeded maximum retries for Gemini with images: {e}")
                    raise
            except Exception as e:
                logger.error(f"Failed to send message to Gemini with images: {e}")
                raise
        return "".join(self.result)

    async def process_survey(self, profile: PatientProfile) -> dict:
        """Main processing function that coordinates the entire workflow"""
        try:
            current_working_directory = os.getcwd()
            sub_dir_file = "uploads/"
            pdf_path = Path(f"{current_working_directory}/{sub_dir_file}patientAnalysis/{profile.filename}/{profile.filename}.pdf")
            text = self.extract_text_and_tables_from_pdf(pdf_path, profile.password, profile.nomprenom)

            # Generate simple profile data prompt
            detail_prompt = self.generate_detail_prompt(profile, text)
            content = {"role": "user", "content": detail_prompt}
            
            # Use the complete prompt template from the database
            prompt_template = profile.prompt
            if not prompt_template:
                raise Exception(f"Empty prompt template provided for language {profile.get_normalized_lang()}")
            
            # Flag to track if we're using OCR mode
            using_ocr = False
            image_paths = []
            
            # Handle OCR if text extraction insufficient
            if len(text) < 200:
                logger.info("Text extraction insufficient, switching to OCR")
                using_ocr = True
                image_paths = self.convertPdfToImages(profile.filename, profile.password, profile.nomprenom)
                
                if not image_paths or len(image_paths) == 0:
                    logger.warning("Failed to extract images from PDF, falling back to direct prompt")
                    enhanced_prompt = f"""
                    IMPORTANT: The PDF could not be properly read or converted to images. 
                    This appears to be a scanned document that our system couldn't process correctly.
                    Please generate a complete analysis with all sections based on the available profile information.
                    
                    {detail_prompt}
                    """
                    content = {"role": "user", "content": enhanced_prompt}
                    response = self.send_messages_to_gemini(prompt_template, content)
                else:
                    # Process with images
                    content_with_images = []
                    for image_url in image_paths:
                        image_url = image_url.replace(" ", "")
                        try:
                            with open(image_url, "rb") as file:
                                image_data = base64.b64encode(file.read()).decode("utf-8")                         
                                content_with_images.append({
                                    "type": "text",
                                    "text": f"Image from PDF:"
                                })
                                content_with_images.append({
                                    "type": "image",
                                    "source": {
                                        "type": "base64",
                                        "media_type": "image/jpeg",
                                        "data": image_data,
                                    },
                                })
                        except Exception as e:
                            logger.error(f"Error processing image {image_url}: {e}")
                    
                    content_with_images.append({
                        "type": "text",
                        "text": detail_prompt
                    })
                    
                    image_content = {
                        "role": "user",
                        "content": content_with_images
                    }
                    response = self.send_messages_to_gemini_image(prompt_template, image_content)
            else:    
                response = self.send_messages_to_gemini(prompt_template, content)
            
            # Parse JSON response
            try:
                json_match = re.search(r'```json\s*(.*?)\s*```', response, re.DOTALL)
                if json_match:
                    json_str = json_match.group(1)
                else:
                    json_str = response

                json_content = json.loads(json_str)
                
                if 'metadata' not in json_content:
                    json_content['metadata'] = {
                        'analysis_id': profile.filename,
                        'date': datetime.datetime.now().isoformat(),
                        'language': profile.get_normalized_lang()
                    }
                
                required_sections = [
                    "patient_profile", 
                    "analysis_results",
                    "synthesis",
                    "wellness_advice",
                    "action_plan",
                    "doctor_questions"
                ]
                
                missing_sections = [section for section in required_sections if section not in json_content or not json_content[section]]
                
                if missing_sections:
                    logger.warning(f"JSON response missing required sections: {missing_sections}")
                    
                    if "analysis_results" in missing_sections:
                        logger.error("Critical section 'analysis_results' is missing - regenerating response")
                        
                        enhanced_prompt = f"""
                        IMPORTANT: Your previous response was missing the required section 'analysis_results' and possibly other required sections: {missing_sections}.
                        
                        Please generate a COMPLETE response with ALL required sections:
                        - patient_profile
                        - analysis_results (this is critical and must not be empty)
                        - synthesis
                        - wellness_advice
                        - action_plan
                        - doctor_questions
                        
                        {detail_prompt}
                        """
                        
                        content = {"role": "user", "content": enhanced_prompt}
                        
                        if using_ocr and image_paths:
                            content_with_images = []
                            for image_url in image_paths:
                                try:
                                    image_url = image_url.replace(" ", "")
                                    with open(image_url, "rb") as file:
                                        image_data = base64.b64encode(file.read()).decode("utf-8")                         
                                        content_with_images.append({
                                            "type": "text",
                                            "text": f"Image from PDF:"
                                        })
                                        content_with_images.append({
                                            "type": "image",
                                            "source": {
                                                "type": "base64",
                                                "media_type": "image/jpeg",
                                                "data": image_data,
                                            },
                                        })
                                except Exception as e:
                                    logger.error(f"Error processing image on retry {image_url}: {e}")
                            
                            content_with_images.append({
                                "type": "text",
                                "text": enhanced_prompt
                            })
                            
                            image_content = {
                                "role": "user",
                                "content": content_with_images
                            }
                            response = self.send_messages_to_gemini_image(prompt_template, image_content)
                        else:
                            response = self.send_messages_to_gemini(prompt_template, content)
                            
                        json_match = re.search(r'```json\s*(.*?)\s*```', response, re.DOTALL)
                        if json_match:
                            json_str = json_match.group(1)
                        else:
                            json_str = response
                        
                        json_content = json.loads(json_str)
                        
                        if 'metadata' not in json_content:
                            json_content['metadata'] = {
                                'analysis_id': profile.filename,
                                'date': datetime.datetime.now().isoformat(),
                                'language': profile.get_normalized_lang()
                            }
                            
                        still_missing = [section for section in required_sections if section not in json_content or not json_content[section]]
                        if still_missing:
                            logger.warning(f"JSON response STILL missing sections after retry: {still_missing}")
                            for section in still_missing:
                                json_content[section] = {} if section != "analysis_results" else []
                
                self.save_outputs(profile, json_content, detail_prompt)
                
                return json_content
            except json.JSONDecodeError as e:
                logger.error(f"Failed to parse JSON response: {e}")
                logger.error(f"Response content: {response}")
                
                fallback_json = {
                    'metadata': {
                        'analysis_id': profile.filename,
                        'date': datetime.datetime.now().isoformat(),
                        'language': profile.get_normalized_lang()
                    },
                    'patient_profile': {
                        'reason': profile.raison,
                        'sex': profile.sexe,
                        'age': profile.age,
                        'height': profile.taille,
                        'weight': profile.poids,
                    },
                    'analysis_results': [],
                    'synthesis': {},
                    'wellness_advice': {},
                    'action_plan': {},
                    'doctor_questions': {}
                }
                
                logger.info("Created fallback JSON response due to parsing failure")
                self.save_outputs(profile, fallback_json, detail_prompt)
                return fallback_json

        except Exception as e:
            logger.error(f"Survey processing failed: {e}")
            raise

    def save_outputs(self, profile: PatientProfile, json_content: dict, prompt_content: str):
        """Save the generated outputs to files"""
        base_lang = profile.get_normalized_lang()
        
        current_working_directory = os.getcwd()
        result_dir = f"{current_working_directory}/uploads/patientAnalysis/{profile.filename}/result"
            
        json_path = f"{result_dir}/data_{profile.filename}.json"    
        with open(json_path, 'w', encoding='utf-8') as f:
            if 'metadata' in json_content:
                json_content['metadata']['language'] = base_lang
            json.dump(json_content, f, ensure_ascii=False, indent=2)
        
        prompt_path = f"{result_dir}/prompt_{profile.filename}.txt"
        with open(prompt_path, 'w', encoding='utf-8') as f:
            f.write("\n".join(map(str, self.conversation_history)))
        
        save_analysis_to_db(profile.filename, json_content)

def get_db_connection():
    """Create a database connection using environment variables"""
    try:
        db_url = urlparse(os.getenv('DATABASE_URL'))
        conn = psycopg2.connect(
            dbname=db_url.path[1:],
            user=db_url.username,
            password=db_url.password,
            host=db_url.hostname,
            port=db_url.port
        )
        return conn
    except Exception as e:
        logger.error(f"Failed to connect to database: {e}")
        raise

def save_analysis_to_db(survey_id: str, analysis_data: dict):
    """Save the analysis result to the database"""
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        
        cur.execute("SELECT id FROM surveys WHERE survey_id = %s", (survey_id,))
        result = cur.fetchone()
        if not result:
            raise Exception(f"Survey not found with survey_id: {survey_id}")
        
        survey_internal_id = result[0]
        
        transformed_data = {
            "metadata": analysis_data.get("metadata", {}),
            "patient_profile": analysis_data.get("patient_profile", {}),
            "analysis_results": analysis_data.get("analysis_results", {}),
            "synthesis": analysis_data.get("synthesis", {}),
            "wellness_advice": analysis_data.get("wellness_advice", {}),
            "action_plan": analysis_data.get("action_plan", {}),
            "doctor_questions": analysis_data.get("doctor_questions", {})
        }
        
        cur.execute("""
            INSERT INTO analysis_results (
                id, survey_id, metadata, patient_profile, analysis_results,
                synthesis, wellness_advice, action_plan, doctor_questions,
                created_at, updated_at
            )
            VALUES (
                gen_random_uuid(), %s, %s, %s, %s, %s, %s, %s, %s,
                CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
            )
            ON CONFLICT (survey_id)
            DO UPDATE SET
                metadata = EXCLUDED.metadata,
                patient_profile = EXCLUDED.patient_profile,
                analysis_results = EXCLUDED.analysis_results,
                synthesis = EXCLUDED.synthesis,
                wellness_advice = EXCLUDED.wellness_advice,
                action_plan = EXCLUDED.action_plan,
                doctor_questions = EXCLUDED.doctor_questions,
                updated_at = CURRENT_TIMESTAMP
        """, (
            survey_internal_id,
            Json(transformed_data["metadata"]),
            Json(transformed_data["patient_profile"]),
            Json(transformed_data["analysis_results"]),
            Json(transformed_data["synthesis"]),
            Json(transformed_data["wellness_advice"]),
            Json(transformed_data["action_plan"]),
            Json(transformed_data["doctor_questions"])
        ))
        
        conn.commit()
        logger.info(f"Successfully saved analysis result for survey {survey_id}")
        
    except Exception as e:
        logger.error(f"Failed to save analysis result to database: {e}")
        raise
    finally:
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()

def get_active_prompt_from_db(survey_id: str, lang: str, conn) -> str:
    """Fetch the active prompt content from the database."""
    cur = None
    try:
        base_language = lang.split('-')[0].lower()
        prompt_type = 'patient' # As used in route.ts

        cur = conn.cursor()
        # Query based on Prisma schema inspection
        query = """
            SELECT pv.content
            FROM "Prompt" p
            JOIN "PromptVersion" pv ON p.id = pv."promptId"
            WHERE p.type = %s
              AND p.language = %s
              AND p."isActive" = TRUE
              AND pv."isActive" = TRUE
            ORDER BY pv."createdAt" DESC
            LIMIT 1;
        """
        cur.execute(query, (prompt_type, base_language))
        result = cur.fetchone()

        if not result:
            error_message = f"No active prompt found for type: {prompt_type} and language: {base_language} and survey_id: {survey_id}"
            logger.error(error_message)
            raise ValueError(error_message)

        return result[0]
    except Exception as e:
        logger.error(f"Error fetching prompt from DB for survey_id {survey_id}, lang {lang}: {e}")
        raise
    finally:
        if cur:
            cur.close()

def main():
    """Main entry point for the script"""
    load_dotenv()
    
    config_manager = AIConfigManager()
    active_config = config_manager.get_active_config()
    
    if not active_config or active_config['provider_name'] != 'Google':
        raise ValueError("No active Google configuration found")
    
    # Parse command line arguments
    parser = argparse.ArgumentParser(description='Medical Survey Processor')
    parser.add_argument('filename', type=str, help='Filename')
    parser.add_argument('age', type=str, help='Age')
    parser.add_argument('sexe', type=str, help='Sexe')
    parser.add_argument('poids', type=str, help='Poids')
    parser.add_argument('taille', type=str, help='Taille')
    parser.add_argument('alcool', type=str, help='Alcool')
    parser.add_argument('allergie', type=str, help='Allergie')
    parser.add_argument('fume', type=str, help='Fume')
    parser.add_argument('physique', type=str, help='Activité physique')
    parser.add_argument('regime', type=str, help='Régime alimentaire')
    parser.add_argument('antecedentsMedicaux', type=str, help='Antécédents Médicaux')
    parser.add_argument('medicamentEnCours', type=str, help='Médicaments En Cours')
    parser.add_argument('symptomesActuels', type=str, help='Symptômes Actuels')
    parser.add_argument('histoireFamiliale', type=str, help='Histoire Familiale')
    parser.add_argument('password', type=str, help='Password')
    parser.add_argument('nomprenom', type=str, help='Nom et Prénom')
    parser.add_argument('raison', type=str, help='Raison de l\'analyse')
    parser.add_argument('lang', type=str, help='Langue')
    args = parser.parse_args()

    # Create processor instance with Gemini settings
    processor = MedicalSurveyProcessor(
        api_key=active_config['api_key'],
        model=active_config['model_name'],
        temperature=0,
        top_p=0.7
    )

    # Create profile from args
    profile = PatientProfile(
        filename=args.filename,
        age=args.age,
        sexe=args.sexe,
        poids=args.poids,
        taille=args.taille,
        alcool=args.alcool,
        allergie=args.allergie,
        fume=args.fume,
        physique=args.physique,
        regime=args.regime,
        antecedents_medicaux=args.antecedentsMedicaux,
        medicament_en_cours=args.medicamentEnCours,
        symptomes_actuels=args.symptomesActuels,
        histoire_familiale=args.histoireFamiliale,
        password=args.password,
        nomprenom=args.nomprenom,
        raison=args.raison,
        lang=args.lang,
        header="",
        footer=""
    )

    # Fetch prompt from DB and assign to profile.prompt
    conn = None
    try:
        conn = get_db_connection()
        prompt_content = get_active_prompt_from_db(profile.filename, profile.lang, conn)
        profile.prompt = prompt_content
    except Exception as e:
        logger.error(f"Failed to initialize/fetch prompt for survey {profile.filename}. Error: {e}")
        # Depending on requirements, you might want to exit or use a default prompt
        raise # Or handle more gracefully
    finally:
        if conn:
            conn.close()

    # Process the survey
    import asyncio
    result = asyncio.run(processor.process_survey(profile))
    
    logger.info("Survey processing completed successfully")

if __name__ == "__main__":
    main() 