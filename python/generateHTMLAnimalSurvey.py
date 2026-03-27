import json
import os
import argparse
from datetime import datetime
import shutil
from dotenv import load_dotenv
import psycopg2

# Load environment variables
load_dotenv()

def load_json(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        return json.load(f)

def load_template_from_db(lang: str, category: str = "animal") -> str:
    """Load HTML template from database"""
    try:
        # Get database connection
        conn = psycopg2.connect(os.getenv('DATABASE_URL'))
        cur = conn.cursor()
        
        # Get active template version
        query = """
            SELECT tv.content 
            FROM "TemplateVersion" tv
            JOIN "Template" t ON tv."templateId" = t.id
            WHERE t.language = %s 
                AND t.category = %s 
                AND t.type = 'HTML'
                AND t."isActive" = true
                AND tv."isActive" = true
            ORDER BY tv."createdAt" DESC
            LIMIT 1
        """
        
        cur.execute(query, (lang, category))
        result = cur.fetchone()
        
        cur.close()
        conn.close()
        
        if result:
            print(f"Loaded HTML template for {lang} from database")
            return result[0]
        else:
            # Fallback to file if no template in DB
            print(f"No HTML template found in database for {lang}, using file fallback")
            return load_template_from_file(lang)
            
    except Exception as e:
        print(f"Error loading template from DB: {e}")
        # Fallback to file
        print(f"Using file fallback for HTML template")
        return load_template_from_file(lang)

def load_template_from_file(lang: str) -> str:
    """Fallback function to load template from file"""
    # Normalize language code to remove any country part (e.g., 'fr-fr' -> 'fr')
    base_lang = lang.split('-')[0].lower()
    
    current_working_directory = os.getcwd()
    
    # Go up one directory if we're in the python directory
    if os.path.basename(current_working_directory) == 'python':
        project_root = os.path.dirname(current_working_directory)
    else:
        project_root = current_working_directory
        
    template_path = os.path.join(project_root, "templates", "animal", f"animal.{base_lang}.html")
    try:
        with open(template_path, 'r', encoding='utf-8') as f:
            return f.read()
    except Exception as e:
        print(f"Warning: Could not load template for language {base_lang}: {e}")
        # Fallback to French template
        fallback_path = os.path.join(project_root, "templates", "animal", "animal.fr.html")
        with open(fallback_path, 'r', encoding='utf-8') as f:
            return f.read()

def load_css_from_db(lang: str, category: str = "animal") -> str:
    """Load CSS template from database"""
    try:
        # Get database connection
        conn = psycopg2.connect(os.getenv('DATABASE_URL'))
        cur = conn.cursor()
        
        # Get active CSS template version (CSS is global, so use language="all")
        query = """
            SELECT tv.content 
            FROM "TemplateVersion" tv
            JOIN "Template" t ON tv."templateId" = t.id
            WHERE t.language = 'all'
                AND t.category = %s 
                AND t.type = 'CSS'
                AND t."isActive" = true
                AND tv."isActive" = true
            ORDER BY tv."createdAt" DESC
            LIMIT 1
        """
        
        cur.execute(query, (category,))
        result = cur.fetchone()
        
        cur.close()
        conn.close()
        
        if result:
            return result[0]
        else:
            # Fallback to file
            return load_css_from_file()
            
    except Exception as e:
        print(f"Error loading CSS from DB: {e}")
        # Fallback to file
        return load_css_from_file()

def load_css_from_file() -> str:
    """Fallback function to load CSS from file"""
    current_working_directory = os.getcwd()
    
    # Go up one directory if we're in the python directory
    if os.path.basename(current_working_directory) == 'python':
        project_root = os.path.dirname(current_working_directory)
    else:
        project_root = current_working_directory
        
    css_path = os.path.join(project_root, "templates", "animal", "animal.style.css")
    
    if os.path.exists(css_path):
        with open(css_path, 'r', encoding='utf-8') as f:
            return f.read()
    return ""

def load_section_template_from_db(section_name: str, category: str = "animal") -> str:
    """Load a specific section template from database"""
    try:
        # Get database connection
        conn = psycopg2.connect(os.getenv('DATABASE_URL'))
        cur = conn.cursor()
        
        # Get active template version for the section
        query = """
            SELECT tv.content 
            FROM "TemplateVersion" tv
            JOIN "Template" t ON tv."templateId" = t.id
            WHERE t.name = %s 
                AND t.category = %s 
                AND t.type = 'HTML'
                AND t."isActive" = true
                AND tv."isActive" = true
            ORDER BY tv."createdAt" DESC
            LIMIT 1
        """
        
        cur.execute(query, (section_name, category))
        result = cur.fetchone()
        
        cur.close()
        conn.close()
        
        if result:
            print(f"Loaded section template {section_name} from database")
            return result[0]
        else:
            # Return empty template if not found
            print(f"No section template found in database for {section_name}")
            return ""
            
    except Exception as e:
        print(f"Error loading section template from DB: {e}")
        return ""

def ensure_templates_exist_in_db():
    """Check if section templates exist in the database"""
    try:
        # Get database connection
        conn = psycopg2.connect(os.getenv('DATABASE_URL'))
        cur = conn.cursor()
        
        # Define the template sections we need
        sections = [
            # Section name, category, type, language
            ("analysis_results", "animal", "HTML", "all"),
            ("synthesis", "animal", "HTML", "all"),
            ("wellness_advice", "animal", "HTML", "all"),
            ("veterinarian_questions", "animal", "HTML", "all"),
            ("animal_profile", "animal", "HTML", "all"),
            ("stylesheet", "animal", "CSS", "all")
        ]
        
        # Check if each template exists
        for section_name, category, template_type, language in sections:
            # Check if template exists
            query = """
                SELECT t.id 
                FROM "Template" t
                WHERE t.name = %s 
                    AND t.category = %s 
                    AND t.type = %s
                    AND t."isActive" = true
            """
            cur.execute(query, (section_name, category, template_type))
            template_result = cur.fetchone()
            
            if not template_result:
                print(f"Warning: Template for {section_name} in category {category} does not exist in database")
        
        # Close connection
        cur.close()
        conn.close()
        print("Template check complete")
        
    except Exception as e:
        print(f"Error checking templates: {e}")

def ensure_main_template_exists_in_db():
    """Check if the main HTML template exists in the database"""
    try:
        # Get database connection
        conn = psycopg2.connect(os.getenv('DATABASE_URL'))
        cur = conn.cursor()
        
        # For each language we want to support
        for lang in ['fr', 'en']:
            # Check if template exists
            query = """
                SELECT t.id 
                FROM "Template" t
                WHERE t.language = %s 
                    AND t.category = 'animal' 
                    AND t.type = 'HTML'
                    AND t."isActive" = true
                    AND t.name = 'animal'
            """
            cur.execute(query, (lang,))
            template_result = cur.fetchone()
            
            if not template_result:
                print(f"Warning: Main HTML template for language {lang} does not exist in database")
        
        # Close the connection
        cur.close()
        conn.close()
        print("Main template check complete")
        
    except Exception as e:
        print(f"Error checking main template: {e}")

def generate_html(data):
    """Generate HTML content from JSON data"""
    metadata = data.get('metadata', {})
    
    # Get language and normalize it (remove country code if present)
    full_lang = metadata.get('language', 'fr').lower()
    lang = full_lang.split('-')[0]  # Extract base language like 'fr' from 'fr-fr'
    
    # Load the language-specific template
    template = load_template(lang)
    
    # Generate HTML sections
    profile_html = generate_animal_profile(data.get('animal_profile', {}), lang)
    analysis_results_html = generate_analysis_results(data.get('analysis_results', []), lang)
    synthesis_html = generate_synthesis(data.get('synthesis', []), lang)
    wellness_html = generate_wellness_advice(data.get('wellness_advice', []))
    questions_html = generate_veterinarian_questions(data.get('veterinarian_questions', []))
    
    # Replace section placeholders in main template
    # Check for both direct placeholders and loop-based placeholders
    if '{{animal_profile}}' in template:
        template = template.replace('{{animal_profile}}', profile_html)
    elif '{{#profile_items}}' in template:
        # Find the profile section and replace it
        start = template.find('{{#profile_items}}')
        end = template.find('{{/profile_items}}') + len('{{/profile_items}}')
        if start >= 0 and end > start:
            template = template[:start] + profile_html + template[end:]
    
    if '{{analysis_results}}' in template:
        template = template.replace('{{analysis_results}}', analysis_results_html)
    elif '{{#result_rows}}' in template:
        # Find the results section and replace it
        start = template.find('{{#result_rows}}')
        end = template.find('{{/result_rows}}') + len('{{/result_rows}}')
        if start >= 0 and end > start:
            template = template[:start] + analysis_results_html + template[end:]
    
    if '{{synthesis}}' in template:
        template = template.replace('{{synthesis}}', synthesis_html)
    elif '{{#synthesis_items}}' in template:
        # Find the synthesis section and replace it
        start = template.find('{{#synthesis_items}}')
        end = template.find('{{/synthesis_items}}') + len('{{/synthesis_items}}')
        if start >= 0 and end > start:
            template = template[:start] + synthesis_html + template[end:]
    
    if '{{wellness_advice}}' in template:
        template = template.replace('{{wellness_advice}}', wellness_html)
    elif '{{#wellness_items}}' in template:
        # Find the wellness section and replace it
        start = template.find('{{#wellness_items}}')
        end = template.find('{{/wellness_items}}') + len('{{/wellness_items}}')
        if start >= 0 and end > start:
            template = template[:start] + wellness_html + template[end:]
    
    if '{{veterinarian_questions}}' in template:
        template = template.replace('{{veterinarian_questions}}', questions_html)
    elif '{{#question_items}}' in template:
        # Find the questions section and replace it
        start = template.find('{{#question_items}}')
        end = template.find('{{/question_items}}') + len('{{/question_items}}')
        if start >= 0 and end > start:
            template = template[:start] + questions_html + template[end:]
    
    # Update date if needed
    date_str = metadata.get('date', datetime.now().isoformat())
    try:
        date_obj = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
        formatted_date = date_obj.strftime('%d/%m/%Y')
    except (ValueError, TypeError):
        formatted_date = datetime.now().strftime('%d/%m/%Y')
    
    if '{{date}}' in template:
        template = template.replace('{{date}}', formatted_date)
    
    # Add analysis ID if needed
    if '{{analysis_id}}' in template:
        template = template.replace('{{analysis_id}}', metadata.get('analysis_id', ''))
    
    return template

def main():
    parser = argparse.ArgumentParser(description='Generate HTML from JSON analysis')
    parser.add_argument('filename', type=str, help='filename without extension')
    args = parser.parse_args()

    try:
        # Ensure templates exist in database
        ensure_templates_exist_in_db()
        
        # Ensure main template exists
        ensure_main_template_exists_in_db()
        
        current_working_directory = os.getcwd()
        result_dir = os.path.join(current_working_directory, "uploads", "animalAnalysis", args.filename, "result")
        
        # Input JSON file
        json_path = os.path.join(result_dir, f"data_{args.filename}.json")
        
        # Output HTML file
        html_path = os.path.join(result_dir, f"data_{args.filename}.html")
        
        # Check if JSON file exists
        if not os.path.exists(json_path):
            raise FileNotFoundError(f"JSON file not found: {json_path}")
        
        print(f"Reading JSON from: {json_path}")
        # Read JSON and generate HTML
        data = load_json(json_path)
        html_content = generate_html(data)
        
        print(f"Writing HTML to: {html_path}")
        # Write HTML file
        with open(html_path, 'w', encoding='utf-8') as f:
            f.write(html_content)
        
        # Copy required resources and get language
        lang = data.get('metadata', {}).get('language', 'fr').lower().split('-')[0]
        print("Copying resources...")
        copy_resources(result_dir, lang)
        
        print("HTML file generated successfully!")
    except Exception as e:
        print(f"Error generating HTML: {e}")
        raise

if __name__ == "__main__":
    main() 