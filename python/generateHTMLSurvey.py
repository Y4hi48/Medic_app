import json
import os
import argparse
import shutil
from datetime import datetime
import re
from dotenv import load_dotenv
import psycopg2
import tempfile
import sys
import traceback

# Load environment variables
load_dotenv()

# Determine if we're running on EU or US server
def get_server_location(server_arg: str = None):
    """Determine server location from arg or fallback to env var."""
    if server_arg and server_arg.upper() in ['EU', 'US']:
        print(f"Using server location from argument: {server_arg}")
        return server_arg.upper()
    
    server_location = os.environ.get('NEXT_PUBLIC_APP_SERVER_CONFIG', 'EU')
    print(f"Using server location from environment: {server_location}")
    return server_location.upper()

def load_json(filepath):
    """Load JSON from file"""
    with open(filepath, 'r', encoding='utf-8') as f:
        return json.load(f)

def load_template_from_db(lang: str, category: str = "patient", server_config: str = None) -> str:
    """Load HTML template from database"""
    try:
        server_location = get_server_location(server_config)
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
                AND t.server = %s
                AND t."isActive" = true
                AND tv."isActive" = true
            ORDER BY tv."createdAt" DESC
            LIMIT 1
        """
        
        cur.execute(query, (lang, category, server_location))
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
    current_working_directory = os.getcwd()
    template_path = os.path.join(current_working_directory, "templates", "patient", f"patient.{lang}.html")
    
    if not os.path.exists(template_path):
        template_path = os.path.join(current_working_directory, "templates", "patient", "patient.fr.html")
    
    with open(template_path, 'r', encoding='utf-8') as f:
        return f.read()

def load_css_from_db(lang: str, category: str = "patient", server_config: str = None) -> str:
    """Load CSS template from database"""
    try:
        server_location = get_server_location(server_config)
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
                AND t.server = %s
                AND t."isActive" = true
                AND tv."isActive" = true
            ORDER BY tv."createdAt" DESC
            LIMIT 1
        """
        
        cur.execute(query, (category, server_location))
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
    css_path = os.path.join(current_working_directory, "templates", "patient", "patient.style.css")
    
    if os.path.exists(css_path):
        with open(css_path, 'r', encoding='utf-8') as f:
            return f.read()
    return ""

def load_section_template_from_db(section_name: str, category: str = "patient", server_config: str = None) -> str:
    """Load a specific section template from database"""
    try:
        server_location = get_server_location(server_config)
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
                AND t.server = %s
                AND t."isActive" = true
                AND tv."isActive" = true
            ORDER BY tv."createdAt" DESC
            LIMIT 1
        """
        
        cur.execute(query, (section_name, category, server_location))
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
        server_location = get_server_location()
        # Get database connection
        conn = psycopg2.connect(os.getenv('DATABASE_URL'))
        cur = conn.cursor()
        
        # Define the template sections we need
        sections = [
            # Section name, category, type, language
            ("analysis_results", "patient", "HTML", "all"),
            ("synthesis", "patient", "HTML", "all"),
            ("wellness_advice", "patient", "HTML", "all"),
            ("action_plan", "patient", "HTML", "all"),
            ("doctor_questions", "patient", "HTML", "all"),
            ("profile", "patient", "HTML", "all"),
            ("stylesheet", "patient", "CSS", "all")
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
                    AND t.server = %s
                    AND t."isActive" = true
            """
            cur.execute(query, (section_name, category, template_type, server_location))
            template_result = cur.fetchone()
            
            if not template_result:
                print(f"Warning: Template for {section_name} in category {category} does not exist in database")
        
        # Close connection
        cur.close()
        conn.close()
        print("Template check complete")
        
    except Exception as e:
        print(f"Error checking templates: {e}")

# NOTE: The following functions still generate HTML for individual items, but the overall structure
# comes from the database templates. This is a transitional approach where we:
# 1. Load the section template structure from the database
# 2. Prepare the data objects with all necessary attributes
# 3. Generate only the minimal HTML needed for each item
# 4. Insert the generated items into the template placeholders
#
# In the future, this could be further improved by:
# 1. Having more granular templates for individual items
# 2. Using a proper templating engine instead of string replacement
# 3. Moving all HTML generation entirely to the templates

def load_template(lang: str, server_config: str = None) -> str:
    """Load template - wrapper function for backward compatibility"""
    return load_template_from_db(lang, server_config=server_config)

def load_dictionary(lang: str) -> dict:
    """Load dictionary based on language"""
    # Normalize language code
    base_lang = lang.split('-')[0].lower()
    
    # Use default (en) if unsupported language
    if base_lang not in ['fr', 'en', 'es', 'it', 'pt']:
        base_lang = 'en'
    
    # Get path to dictionary
    dict_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'lib', 'lang', 'dictionaries')
    dict_path = os.path.join(dict_dir, f'{base_lang}.json')
    
    # Load dictionary
    return load_json(dict_path)

def copy_resources(result_dir, lang="fr", server_config: str = None):
    """Copy CSS and images to result directory"""
    try:
        # Get CSS content from database if available
        css_content = load_css_from_db(lang, server_config=server_config)
        
        # If not available in the database, use the file from the templates directory
        if not css_content:
            print("No CSS found in database, using file from templates directory")
            css_path_template = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'templates', 'patient', 'patient.style.css')
            if os.path.exists(css_path_template):
                with open(css_path_template, 'r', encoding='utf-8') as f:
                    css_content = f.read()
            
        # Write CSS file
        css_path = os.path.join(result_dir, "patient.style.css")
        with open(css_path, 'w', encoding='utf-8') as f:
            f.write(css_content)
        print(f"Generated patient.style.css in {result_dir}")
        
        # Common image files location
        templates_common_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'templates', 'common')
        
        # Image files to copy from common directory
        common_files = [
            'bloc.png',
            'logo.png',
            'point_red.png'
        ]
        
        # Copy images from common directory
        for file_name in common_files:
            source_path = os.path.join(templates_common_dir, file_name)
            dest_path = os.path.join(result_dir, file_name)
            
            try:
                shutil.copy2(source_path, dest_path)
                print(f"Copied {file_name} to result directory")
            except Exception as e:
                print(f"Error copying {file_name}: {e}")
    except Exception as e:
        print(f"Error in copy_resources: {e}")

def get_profile_mapping(lang: str) -> dict:
    """Get language-specific profile field mappings from dictionary"""
    # Normalize language code
    base_lang = lang.split('-')[0].lower()
    
    # Load dictionary
    dictionary = load_dictionary(base_lang)
    
    # Extract profile field mappings
    mappings = {
        'reason': dictionary.get('pdf', {}).get('profil', {}).get('reason', ''),
        'sex': dictionary.get('pdf', {}).get('profil', {}).get('sex', ''),
        'age': dictionary.get('pdf', {}).get('profil', {}).get('age', ''),
        'height': dictionary.get('pdf', {}).get('profil', {}).get('height', ''),
        'weight': dictionary.get('pdf', {}).get('profil', {}).get('weight', ''),
        'smoking': dictionary.get('pdf', {}).get('profil', {}).get('tobacco', ''),
        'alcohol': dictionary.get('pdf', {}).get('profil', {}).get('alcohol', ''),
        'physical_activity': dictionary.get('pdf', {}).get('profil', {}).get('activity', ''),
        'diet': dictionary.get('pdf', {}).get('profil', {}).get('diet', ''),
        'medical_history': dictionary.get('pdf', {}).get('profil', {}).get('medical_history', ''),
        'family_history': dictionary.get('pdf', {}).get('profil', {}).get('family_history', ''),
        'current_medications': dictionary.get('pdf', {}).get('profil', {}).get('medications', ''),
        'current_symptoms': dictionary.get('pdf', {}).get('profil', {}).get('symptoms', ''),
        'allergies': dictionary.get('pdf', {}).get('profil', {}).get('allergy', '')
    }
    
    # Default English mappings if dictionary entries not found
    default_mappings = {
        'reason': 'Reason for analysis',
        'sex': 'Sex',
        'age': 'Age',
        'height': 'Height',
        'weight': 'Weight',
        'smoking': 'Tobacco use',
        'alcohol': 'Alcohol consumption',
        'physical_activity': 'Physical activity',
        'diet': 'Diet',
        'medical_history': 'Medical history',
        'family_history': 'Family medical history',
        'current_medications': 'Current medications',
        'current_symptoms': 'Current symptoms',
        'allergies': 'Allergies'
    }
    
    # Replace empty values with defaults
    for key, value in mappings.items():
        if not value:
            mappings[key] = default_mappings.get(key, key.capitalize())
    
    return mappings

def get_priority_translation(priority: str, lang: str) -> str:
    """Get translated priority label from dictionary"""
    # Normalize language code
    base_lang = lang.split('-')[0].lower()
    
    # Load dictionary
    dictionary = load_dictionary(base_lang)
    
    # Priority key mapping
    priority_key_map = {
        'high': 'high',
        'medium': 'medium', 
        'low': 'low',
        'haute': 'high',
        'elevee': 'high',
        'moyenne': 'medium',
        'basse': 'low',
        'faible': 'low',
        'alta': 'high',
        'media': 'medium',
        'baja': 'low'
    }
    
    # Get standardized priority key
    std_priority = priority_key_map.get(priority.lower(), priority.lower())
    
    # Extract translation from dictionary
    priorities = dictionary.get('pdf', {}).get('priority', {})
    translation = priorities.get(std_priority)
    
    if translation:
        return translation
    
    # Default translations if not found in dictionary
    default_translations = {
        'high': 'High',
        'medium': 'Medium',
        'low': 'Low'
    }
    
    return default_translations.get(std_priority, priority.capitalize())

def format_status_text(status, text, lang):
    """Format status text based on language and status from dictionary"""
    # Normalize language code
    base_lang = lang.split('-')[0].lower()
    
    # Load dictionary
    dictionary = load_dictionary(base_lang)
    
    # Get status indicator labels from dictionary
    status_indicators = dictionary.get('pdf', {}).get('status', {})
    
    # Default indicators if not found in dictionary
    default_indicators = {
        'normal': 'Normal',
        'warning': 'Warning',
        'alert': 'Requires medical follow-up',
        'attention': 'Warning',
        'excellent': 'Excellent'
    }
    
    # Get the indicator for this status
    indicator = status_indicators.get(status, default_indicators.get(status, default_indicators['normal']))
    # Remove trailing colons and spaces for comparison
    indicator_clean = indicator.rstrip(' :')
    
    # Normalize alternative status phrases to the preferred label
    normalization_map = {
        'Necessitates medical follow-up': 'Requires medical follow-up',
        'Requires medical attention': 'Requires medical follow-up',
        # Add more mappings as needed
    }
    for alt, preferred in normalization_map.items():
        text = text.replace(alt, preferred)
    
    # Remove any existing status indicators (in any language) from the start of the text
    # Build a list of all possible indicators (from all supported languages)
    all_indicators = set()
    for lang_code in ['fr', 'en', 'es', 'it', 'pt']:
        d = load_dictionary(lang_code)
        for v in d.get('pdf', {}).get('status', {}).values():
            all_indicators.add(v.rstrip(' :'))
    for v in default_indicators.values():
        all_indicators.add(v.rstrip(' :'))
    
    # Remove any indicator at the start of the text (case-insensitive)
    pattern = re.compile(rf"^({'|'.join(re.escape(ind) for ind in all_indicators)})\s*:?\s*", re.IGNORECASE)
    cleaned_text = pattern.sub('', text).strip()
    
    # Return cleaned text - templates will handle formatting based on status attribute
    return cleaned_text

def generate_analysis_results(results, lang, server_config=None):
    """Generate analysis results section using template from database"""
    # Load template from database
    template = load_section_template_from_db("analysis_results", "patient", server_config=server_config)
    
    # If template not found, return empty string
    if not template:
        return ""
    
    # Prepare data for template - no HTML generation
    formatted_results = []
    for result in results:
        status = result.get('interpretation', {}).get('status', 'normal')
        explanation = result.get('interpretation', {}).get('explanation', '')
        formatted_explanation = format_status_text(status, explanation, lang)
        
        # Create a data object with all necessary attributes
        formatted_results.append({
            'status': status,
            'marker': result.get('marker', ''),
            'definition': result.get('definition', ''),
            'result': result.get('result', ''),
            'reference_values': result.get('reference_values', ''),
            'interpretation': {
                'status': status,
                'status_text': formatted_explanation
            }
        })
    
    # Convert template to have loop tags
    if "{{#result_rows}}" in template and "{{/result_rows}}" in template:
        # Get the template for a single row
        row_start = template.find('{{#result_rows}}') + len('{{#result_rows}}')
        row_end = template.find('{{/result_rows}}')
        row_template = template[row_start:row_end].strip()
        
        # Generate all rows by replacing placeholders in the row template
        rows_html = ""
        for result in formatted_results:
            # Create a copy of the row template
            row_html = row_template
            
            # Replace placeholders with data
            row_html = row_html.replace('{{status}}', result['status'])
            row_html = row_html.replace('{{marker}}', result['marker'])
            row_html = row_html.replace('{{definition}}', result['definition'])
            row_html = row_html.replace('{{result}}', result['result'].replace('\n', '<br><br>'))
            row_html = row_html.replace('{{reference_values}}', result['reference_values'])
            row_html = row_html.replace('{{interpretation}}', result['interpretation']['status_text'])
            
            # Add to total HTML
            rows_html += row_html
        
        # Replace the placeholder section with the generated rows
        template = template[:row_start-len('{{#result_rows}}')] + rows_html + template[row_end+len('{{/result_rows}}'):]
    
    return template

def generate_synthesis(synthesis_points, lang, server_config=None):
    """Generate synthesis section using template from database"""
    # Load template from database
    template = load_section_template_from_db("synthesis", "patient", server_config=server_config)
    
    # If template not found, return empty string
    if not template:
        return ""
    
    # Prepare data for template - no HTML generation
    formatted_synthesis = []
    for point in synthesis_points:
        status = point.get('status', 'normal')
        formatted_synthesis.append({
            'status': status,
            'title': point.get('title', ''),
            'description': point.get('description', '')
        })
    
    # Convert template to have loop tags
    if "{{#synthesis_items}}" in template and "{{/synthesis_items}}" in template:
        # Get the template for a single item
        item_start = template.find('{{#synthesis_items}}') + len('{{#synthesis_items}}')
        item_end = template.find('{{/synthesis_items}}')
        item_template = template[item_start:item_end].strip()
        
        # Generate all items by replacing placeholders in the item template
        items_html = ""
        for point in formatted_synthesis:
            # Create a copy of the item template
            item_html = item_template
            
            # Replace placeholders with data
            item_html = item_html.replace('{{status}}', point['status'])
            item_html = item_html.replace('{{title}}', point['title'])
            item_html = item_html.replace('{{description}}', point['description'])
            
            # Add to total HTML
            items_html += item_html
        
        # Replace the placeholder section with the generated items
        template = template[:item_start-len('{{#synthesis_items}}')] + items_html + template[item_end+len('{{/synthesis_items}}'):]
    
    return template

def generate_wellness_advice(advice_list, server_config=None):
    """Generate wellness advice section using template from database"""
    # Load template from database
    template = load_section_template_from_db("wellness_advice", "patient", server_config=server_config)
    
    # If template not found, return empty string
    if not template:
        return ""
    
    # Prepare data for template - no HTML generation
    formatted_advice = []
    for advice in advice_list:
        formatted_advice.append({
            'title': advice.get('title', ''),
            'content': advice.get('content', '')
        })
    
    # Convert template to have loop tags
    if "{{#wellness_items}}" in template and "{{/wellness_items}}" in template:
        # Get the template for a single item
        item_start = template.find('{{#wellness_items}}') + len('{{#wellness_items}}')
        item_end = template.find('{{/wellness_items}}')
        item_template = template[item_start:item_end].strip()
        
        # Generate all items by replacing placeholders in the item template
        items_html = ""
        for advice in formatted_advice:
            # Create a copy of the item template
            item_html = item_template
            
            # Replace placeholders with data
            item_html = item_html.replace('{{title}}', advice['title'])
            item_html = item_html.replace('{{content}}', advice['content'])
            
            # Add to total HTML
            items_html += item_html
        
        # Replace the placeholder section with the generated items
        template = template[:item_start-len('{{#wellness_items}}')] + items_html + template[item_end+len('{{/wellness_items}}'):]
    
    return template

def generate_action_plan(plan_items, lang, server_config=None):
    """Generate action plan section using template from database"""
    # Load template from database
    template = load_section_template_from_db("action_plan", "patient", server_config=server_config)
    
    # If template not found, return empty string
    if not template:
        return ""
    
    # Prepare data for template - no HTML generation
    formatted_actions = []
    for item in plan_items:
        priority = item.get('priority', '').lower()
        translated_priority = get_priority_translation(priority, lang)
        
        formatted_actions.append({
            'priority': priority,
            'priority_label': translated_priority,
            'action': item.get('action', ''),
            'details': item.get('details', ''),
            'objectives': item.get('health_objectives', '') or item.get('health_goals', '')
        })
    
    # Convert template to have loop tags
    if "{{#action_rows}}" in template and "{{/action_rows}}" in template:
        # Get the template for a single row
        row_start = template.find('{{#action_rows}}') + len('{{#action_rows}}')
        row_end = template.find('{{/action_rows}}')
        row_template = template[row_start:row_end].strip()
        
        # Generate all rows by replacing placeholders in the row template
        rows_html = ""
        for item in formatted_actions:
            # Create a copy of the row template
            row_html = row_template
            
            # Replace placeholders with data
            row_html = row_html.replace('{{priority}}', item['priority'])
            row_html = row_html.replace('{{priority_label}}', item['priority_label'])
            row_html = row_html.replace('{{action}}', item['action'])
            row_html = row_html.replace('{{details}}', item['details'])
            row_html = row_html.replace('{{objectives}}', item['objectives'])
            
            # Add to total HTML
            rows_html += row_html
        
        # Replace the placeholder section with the generated rows
        template = template[:row_start-len('{{#action_rows}}')] + rows_html + template[row_end+len('{{/action_rows}}'):]
    
    return template

def generate_doctor_questions(questions, server_config=None):
    """Generate doctor questions section using template from database"""
    # Load template from database
    template = load_section_template_from_db("doctor_questions", "patient", server_config=server_config)
    
    # If template not found, return empty string
    if not template:
        return ""
    
    # Prepare data for template - no HTML generation
    formatted_questions = []
    for question in questions:
        formatted_questions.append({
            'title': question.get('category', ''),
            'content': question.get('question', '')
        })
    
    # Convert template to have loop tags
    if "{{#question_items}}" in template and "{{/question_items}}" in template:
        # Get the template for a single item
        item_start = template.find('{{#question_items}}') + len('{{#question_items}}')
        item_end = template.find('{{/question_items}}')
        item_template = template[item_start:item_end].strip()
        
        # Generate all items by replacing placeholders in the item template
        items_html = ""
        for question in formatted_questions:
            # Create a copy of the item template
            item_html = item_template
            
            # Replace placeholders with data
            item_html = item_html.replace('{{title}}', question['title'])
            item_html = item_html.replace('{{content}}', question['content'])
            
            # Add to total HTML
            items_html += item_html
        
        # Replace the placeholder section with the generated items
        template = template[:item_start-len('{{#question_items}}')] + items_html + template[item_end+len('{{/question_items}}'):]
    
    return template

def generate_html(data, survey_id, server_config=None):
    """Generate HTML from JSON data"""
    metadata = data.get('metadata', {})
    lang = metadata.get('language', 'fr').lower()
    
    # Get server configuration
    server_location = get_server_location(server_config)
    
    # Load language-specific template
    template = load_template(lang, server_config=server_location)
    
    # Build a context dictionary for template rendering
    context = {}
    
    # Add metadata
    date_str = metadata.get('date', datetime.now().isoformat())
    try:
        date_obj = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
        formatted_date = date_obj.strftime('%d/%m/%Y')
    except (ValueError, TypeError):
        formatted_date = datetime.now().strftime('%d/%m/%Y')
    
    context['date'] = formatted_date
    context['analysis_id'] = metadata.get('analysis_id', '')
    
    # Process profile items
    profile_data = data.get('patient_profile', {})
    profile_mapping = get_profile_mapping(lang)
    
    # Define field name mappings for alternate field names
    field_name_mappings = {
        'medications': 'current_medications',
        'symptoms': 'current_symptoms',
        'medicament_en_cours': 'current_medications',
        'symptomes_actuels': 'current_symptoms'
    }
    
    # Prepare profile items data
    profile_items = []
    for key, label in profile_mapping.items():
        # Try the original key first
        value = profile_data.get(key)
        
        # If not found, try alternate field names
        if not value and key in field_name_mappings:
            alternate_key = field_name_mappings.get(key)
            value = profile_data.get(alternate_key)
        
        # Also try the reverse mapping
        if not value:
            for alt_key, mapped_key in field_name_mappings.items():
                if mapped_key == key and not value:
                    value = profile_data.get(alt_key)
        
        # If we have a value or it's "No", add to items
        if value:
            if value == 'No':
                value = 'Non'  # Ensure it's just "No" (not AI's summary)
            
            profile_items.append({'label': label, 'value': value})
    
    # Add BMI if present
    bmi = profile_data.get('bmi', {})
    if bmi and bmi.get('value'):
        label = 'IMC' if lang == 'fr' else 'BMI'
        value = f"{bmi.get('value')} - {bmi.get('category', '')}"
        profile_items.append({'label': label, 'value': value})
    
    context['profile_items'] = profile_items
    
    # Process analysis results
    results = []
    for result in data.get('analysis_results', []):
        status = result.get('interpretation', {}).get('status', 'normal')
        explanation = result.get('interpretation', {}).get('explanation', '')
        
        # Format the explanation using the existing function
        formatted_explanation = format_status_text(status, explanation, lang)
        
        # # Get status text for display based on server configuration
        # if server_location == 'EU':
        #     # EU mode: Just a bullet point, no colon needed
        #     status_text = '●'
        # else:
        #     # US mode: Normal text followed by colon
        #     status_mapping = {
        #         'normal': 'Normal:',
        #         'warning': 'À surveiller:',
        #         'alert': 'Nécessite un suivi médical:',
        #         'excellent': 'Excellent:'
        #     }
        #     status_text = status_mapping.get(status, 'Normal:')

        # when back to different EU/US servers => uncomment the code above and remove the code below
        status_mapping = {
            'normal': 'Normal:',
            'warning': 'À surveiller:',
            'alert': 'Nécessite un suivi médical:',
            'excellent': 'Excellent:'
        }
        status_text = status_mapping.get(status, 'Normal:')
        
        # Create a structure matching what the template expects
        results.append({
            'marker': result.get('marker', ''),
            'definition': result.get('definition', ''),
            'result': result.get('result', '').replace('\n', '<br><br>'),
            'reference_values': result.get('reference_values', ''),
            'interpretation': {
                'status': status,
                'status_text': status_text,
                'explanation': formatted_explanation
            }
        })
    
    context['results'] = results
    
    # Process synthesis items
    synthesis = []
    for item in data.get('synthesis', []):
        synthesis.append({
            'title': item.get('title', ''),
            'content': item.get('description', ''),  # Template expects 'content', but data has 'description'
            'status': item.get('status', 'normal')
        })
    
    context['synthesis_items'] = synthesis
    
    # Process wellness advice
    wellness = []
    for item in data.get('wellness_advice', []):
        wellness.append({
            'title': item.get('title', ''),
            'content': item.get('content', '')
        })
    
    context['wellness_items'] = wellness
    
    # Process action plan
    action_plan = []
    for item in data.get('action_plan', []):
        priority = item.get('priority', 'medium').lower()
        translated_priority = get_priority_translation(priority, lang)
        action_plan.append({
            'priority': translated_priority,
            'priority_class': f"priority_{priority}",
            'action': item.get('action', ''),
            'details': item.get('details', ''),
            'objectives': item.get('health_objectives', '') or item.get('health_goals', '')  # Template uses 'objectives'
        })
    
    context['action_items'] = action_plan
    
    # Process doctor questions
    questions = []
    for item in data.get('doctor_questions', []):
        questions.append({
            'title': item.get('category', ''),  # Template expects 'title', but data has 'category'
            'content': item.get('question', '')  # Template expects 'content', but data has 'question'
        })
    
    context['question_items'] = questions
    
    # Process exploration plan
    exploration_plan = []
    for item in data.get('exploration_tracks', []):
        exploration_plan.append({
            'domain': item.get('domain', ''),
            'perspectives': item.get('perspectives', ''),
            'potential_benefits': item.get('potential_benefits', '')
        })
    
    context['exploration_items'] = exploration_plan

    # Process educational resources
    educational_resources = []
    for item in data.get('educational_resources', []):
        resource_text = item.get('resource', '')
        cleaned_resource = resource_text.replace('**', '')
        educational_resources.append({
            'resource': cleaned_resource,
            'description': item.get('description', ''),
            'website': item.get('website', '')
        })
    
    context['educational_items'] = educational_resources
    
    # Add all other metadata to context
    for key, value in metadata.items():
        if key not in context:
            context[key] = value
    
    # Render the template with our context
    html_content = simple_template_render(template, context)
    
    # Use the result directory to save the HTML
    current_working_directory = os.getcwd()
    result_dir = os.path.join(current_working_directory, "uploads", "patientAnalysis", survey_id, "result")
    html_path = os.path.join(result_dir, f"data_{survey_id}.html")
    
    # Create the result directory if it doesn't exist
    os.makedirs(result_dir, exist_ok=True)
    
    # Write the HTML to file
    with open(html_path, 'w', encoding='utf-8') as f:
        f.write(html_content)
    
    # Also copy resources
    copy_resources(result_dir, lang, server_config=server_location)
    
    print(f"HTML generated successfully: {html_path}")
    return 0

def simple_template_render(template, context):
    """Simple template rendering without any HTML generation in Python"""
    import re
    import json
    
    # Replace simple variables first
    for key, value in context.items():
        if isinstance(value, str):
            template = template.replace('{{' + key + '}}', value)
    
    # Process sections with mustache syntax ({{#section}}...{{/section}})
    # Find all sections in the template
    processed_template = template
    for key, value in context.items():
        if not isinstance(value, list):
            continue
            
        # Look for section tags
        section_start_tag = f'{{{{#{key}}}}}'
        section_end_tag = f'{{{{/{key}}}}}'
        
        if section_start_tag in processed_template and section_end_tag in processed_template:
            # Extract the section template
            start_pos = processed_template.find(section_start_tag)
            end_tag_pos = processed_template.find(section_end_tag)
            if start_pos != -1 and end_tag_pos != -1:
                # Get the template part between the tags
                template_part = processed_template[start_pos + len(section_start_tag):end_tag_pos].strip()
                
                # Generate content for each item in the list
                rendered_items = []
                for item in value:
                    item_content = template_part
                    
                    # Replace simple fields
                    for item_key, item_value in item.items():
                        if isinstance(item_value, (str, int, float, bool)):
                            item_content = item_content.replace('{{' + item_key + '}}', str(item_value))
                    
                    # Handle nested objects recursively (e.g., {{interpretation.status}})
                    def replace_nested_field(content, prefix, obj):
                        if isinstance(obj, dict):
                            for k, v in obj.items():
                                field_name = f"{prefix}.{k}" if prefix else k
                                if isinstance(v, (str, int, float, bool)):
                                    content = content.replace('{{' + field_name + '}}', str(v))
                                else:
                                    content = replace_nested_field(content, field_name, v)
                        return content
                    
                    # Apply the recursive replacement for all nested objects
                    for item_key, item_value in item.items():
                        if isinstance(item_value, dict):
                            item_content = replace_nested_field(item_content, item_key, item_value)
                    
                    rendered_items.append(item_content)
                
                # Replace the entire section with rendered items
                section_content = ''.join(rendered_items)
                processed_template = (
                    processed_template[:start_pos] + 
                    section_content + 
                    processed_template[end_tag_pos + len(section_end_tag):]
                )
    
    # Handle any remaining nested fields in the main template
    # Recursively replace nested fields
    def replace_main_nested_fields(content, context):
        # Find all nested placeholders
        nested_placeholders = re.findall(r'{{([^{}]+\.[^{}]+)}}', content)
        for placeholder in nested_placeholders:
            parts = placeholder.split('.')
            if len(parts) >= 2:
                parent = parts[0]
                child = '.'.join(parts[1:])
                if parent in context and isinstance(context[parent], dict):
                    parent_obj = context[parent]
                    # Navigate to the nested value
                    value = parent_obj
                    for part in parts[1:]:
                        if isinstance(value, dict) and part in value:
                            value = value[part]
                        else:
                            value = None
                            break
                    if value is not None:
                        content = content.replace('{{' + placeholder + '}}', str(value))
        return content
    
    processed_template = replace_main_nested_fields(processed_template, context)
    
    return processed_template

def generate_profile_section(profile_items, server_config=None):
    """Generate profile section HTML"""
    # Load template from database
    template = load_section_template_from_db("profile", "patient", server_config=server_config)
    
    # If template not found, return empty string
    if not template:
        return ""
    
    # Convert template to have loop tags
    if "{{#profile_items}}" in template and "{{/profile_items}}" in template:
        # Get the template for a single item
        item_start = template.find('{{#profile_items}}') + len('{{#profile_items}}')
        item_end = template.find('{{/profile_items}}')
        item_template = template[item_start:item_end].strip()
        
        # Generate all items by replacing placeholders in the item template
        items_html = ""
        for item in profile_items:
            # Create a copy of the item template
            item_html = item_template
            
            # Replace placeholders with data
            item_html = item_html.replace('{{key}}', item['key'])
            item_html = item_html.replace('{{label}}', item['label'])
            item_html = item_html.replace('{{value}}', item['value'])
            
            # Add to total HTML
            items_html += item_html
        
        # Replace the placeholder section with the generated items
        template = template[:item_start-len('{{#profile_items}}')] + items_html + template[item_end+len('{{/profile_items}}'):]
    
    return template

def ensure_main_template_exists_in_db():
    """Check if the main HTML template exists in the database"""
    try:
        server_location = get_server_location()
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
                    AND t.category = 'patient' 
                    AND t.type = 'HTML'
                    AND t."isActive" = true
                    AND t.name = 'patient'
                    AND t.server = %s
            """
            cur.execute(query, (lang, server_location))
            template_result = cur.fetchone()
            
            if not template_result:
                print(f"Warning: Main HTML template for language {lang} does not exist in database")
        
        # Close the connection
        cur.close()
        conn.close()
        print("Main template check complete")
        
    except Exception as e:
        print(f"Error checking main template: {e}")

def main():
    """Main function to process JSON and generate HTML"""
    parser = argparse.ArgumentParser(description="Generate HTML Survey from JSON data.")
    parser.add_argument("survey_id", help="The ID of the survey to process.")
    parser.add_argument("--server", help="Optional server configuration (EU or US).", required=False)
    args = parser.parse_args()

    survey_id = args.survey_id
    server_config = args.server
    
    # Construct the path to the JSON file
    current_working_directory = os.getcwd()
    result_dir = os.path.join(current_working_directory, "uploads", "patientAnalysis", survey_id, "result")
    json_file = os.path.join(result_dir, f"data_{survey_id}.json")
    
    # Check if the JSON file exists
    if not os.path.exists(json_file):
        print(f"File not found: {json_file}")
        return 1
    
    try:
        # Read JSON data
        with open(json_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        # Generate HTML
        return generate_html(data, survey_id, server_config)
        
    except json.JSONDecodeError:
        print(f"Error: Invalid JSON file: {json_file}")
        return 1
    except Exception as e:
        print(f"Error: {str(e)}")
        traceback.print_exc()
        return 1

if __name__ == "__main__":
    exit(main()) 