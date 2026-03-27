import json
import os
import argparse
from datetime import datetime
import shutil
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

def load_json(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        return json.load(f)

def load_template(lang: str) -> str:
    """Load a language-specific template file"""
    current_working_directory = os.getcwd()
    template_path = os.path.join(current_working_directory, "templates", f"index.{lang}.html")
    try:
        with open(template_path, 'r', encoding='utf-8') as f:
            return f.read()
    except Exception as e:
        print(f"Warning: Could not load template for language {lang}: {e}")
        # Fallback to French template
        fallback_path = os.path.join(current_working_directory, "templates", "index.fr.html")
        with open(fallback_path, 'r', encoding='utf-8') as f:
            return f.read()

def copy_resources(result_dir):
    """Copy required resources to the result directory"""
    current_working_directory = os.getcwd()
    resources = ['style.css', 'point_red.png', 'logo.png', 'bloc.png']
    
    for resource in resources:
        src = os.path.join(current_working_directory, 'html', resource)
        dst = os.path.join(result_dir, resource)
        try:
            shutil.copy2(src, dst)
            print(f"Copied {resource} to result directory")
        except Exception as e:
            print(f"Warning: Could not copy {resource}: {e}")

def get_profile_mapping(lang: str) -> dict:
    """Get language-specific profile field mappings"""
    mappings = {
        'it': {
            'reason': 'Motivo dell\'analisi',
            'sex': 'Sesso',
            'age': 'Età',
            'height': 'Altezza',
            'weight': 'Peso',
            'smoking': 'Consumo di tabacco',
            'alcohol': 'Consumo di alcol',
            'physical_activity': 'Attività fisica',
            'diet': 'Regime alimentare',
            'medical_history': 'Precedenti medici',
            'family_history': 'Precedenti familiari',
            'current_medications': 'Farmaci in corso',
            'current_symptoms': 'Sintomi attuali',
            'allergies': 'Allergie'
        },
        'fr': {
            'reason': 'Raison de l\'analyse',
            'sex': 'Sexe',
            'age': 'Âge',
            'height': 'Taille',
            'weight': 'Poids',
            'smoking': 'Consommation de tabac',
            'alcohol': 'Consommation d\'alcool',
            'physical_activity': 'Activité physique',
            'diet': 'Régime alimentaire',
            'medical_history': 'Antécédents médicaux',
            'family_history': 'Antécédents familiaux',
            'current_medications': 'Médicaments en cours',
            'current_symptoms': 'Symptômes actuels',
            'allergies': 'Allergies'
        },
        'es': {
            'reason': 'Motivo del análisis',
            'sex': 'Sexo',
            'age': 'Edad',
            'height': 'Altura',
            'weight': 'Peso',
            'smoking': 'Consumo de tabaco',
            'alcohol': 'Consumo de alcohol',
            'physical_activity': 'Actividad física',
            'diet': 'Régimen alimentario',
            'medical_history': 'Antecedentes médicos',
            'family_history': 'Antecedentes familiares',
            'current_medications': 'Medicamentos actuales',
            'current_symptoms': 'Síntomas actuales',
            'allergies': 'Alergias'
        }
    }
    return mappings.get(lang, mappings['fr'])

def get_priority_translation(priority: str, lang: str) -> str:
    """Get language-specific priority translation"""
    translations = {
        'it': {
            'high': 'alta',
            'medium': 'media',
            'low': 'bassa'
        },
        'fr': {
            'high': 'haute',
            'medium': 'moyenne',
            'low': 'basse'
        },
        'es': {
            'high': 'alta',
            'medium': 'media',
            'low': 'baja'
        },
        'en': {
            'high': 'high',
            'medium': 'medium',
            'low': 'low'
        }
    }
    lang_dict = translations.get(lang, translations['fr'])
    return lang_dict.get(priority.lower(), priority)

def format_explanation_with_status(status, explanation):
    """Format explanation based on server configuration and status"""
    # Get server configuration
    server_config = os.getenv('NEXT_PUBLIC_APP_SERVER_CONFIG', 'EU')
    
    # Check server configuration - for EU, use bullet points instead of text
    if server_config == 'EU':
        # Return bullet point with CSS class for styling
        return f'<span class="status-{status}">●</span> {explanation}'
    else:
        # Return explanation as-is for US format
        return explanation

def generate_patient_profile(profile):
    html = """
                <div class="title_icon_profil">
                    <img src="bloc.png" alt="Profil du patient" class="icon">
                    <h2>Profil du patient</h2>
                </div>
                <ul>
    """
    
    profile_items = [
        ('Raison de l\'analyse', profile.get('reason', '')),
        ('Sexe', profile.get('sex', '')),
        ('Âge', profile.get('age', '')),
        ('Taille', profile.get('height', '')),
        ('Poids', profile.get('weight', '')),
        ('IMC', f"{profile.get('bmi', {}).get('value', '')} - {profile.get('bmi', {}).get('category', '')}"),
        ('Consommation de tabac', profile.get('smoking', '')),
        ('Consommation d\'alcool', profile.get('alcohol', '')),
        ('Activité physique', profile.get('physical_activity', '')),
        ('Régime alimentaire', profile.get('diet', '')),
        ('Antécédents médicaux', profile.get('medical_history', '')),
        ('Antécédents familiaux', profile.get('family_history', '')),
        ('Médicaments en cours', profile.get('current_medications', '')),
        ('Symptômes actuels', profile.get('current_symptoms', '')),
        ('Allergies', profile.get('allergies', ''))
    ]
    
    for label, value in profile_items:
        if value:
            html += f"""                    <li>{label}: {value}</li>\n"""
    
    html += """                </ul>"""
    return html

def generate_analysis_results(results):
    html = """
                <div class="title_icon_resultats">
                    <img src="bloc.png" alt="Profil resultats" class="icon">
                    <h2>Lecture éclairée des résultats :</h2>
                </div>
                <div class="table_container">
                    <table>
                        <thead>
                            <tr>
                                <th>Marqueur</th>
                                <th>Définition</th>
                                <th>Résultat</th>
                                <th>Valeurs de référence</th>
                                <th>Lecture éclairée</th>
                            </tr>
                        </thead>
                        <tbody>
    """
    
    for result in results:
        status_class = result.get('interpretation', {}).get('status', 'normal')
        explanation = result.get('interpretation', {}).get('explanation', '')
        formatted_explanation = format_explanation_with_status(status_class, explanation)
        html += f"""
                            <tr class="{status_class}">
                                <td>{result.get('marker', '')}</td>
                                <td>{result.get('definition', '')}</td>
                                <td>{result.get('result', '')}</td>
                                <td>{result.get('reference_values', '')}</td>
                                <td>{formatted_explanation}</td>
                            </tr>"""
    
    html += """
                        </tbody>
                    </table>
                </div>"""
    return html

def generate_synthesis(synthesis_points):
    html = """
                <div class="title_icon_profil">
                    <img src="bloc.png" alt="Synthèse éclairée" class="icon">
                    <h3>Synthèse éclairée</h3>
                </div>
                <ul>
    """
    
    for point in synthesis_points:
        status_class = point.get('status', 'normal')
        html += f"""
                    <li class="{status_class}">
                        <strong>{point.get('title', '')}</strong>
                        <p>{point.get('description', '')}</p>
                    </li>"""
    
    html += """
                </ul>"""
    return html

def generate_wellness_advice(advice_list):
    html = """
                <div class="title_icon_profil">
                    <img src="bloc.png" alt="Conseils bien-être" class="icon">
                    <h3>Conseils bien-être</h3>
                </div>
                <ul>
    """
    
    for advice in advice_list:
        html += f"""
                    <li>
                        <strong>{advice.get('title', '')}</strong>
                        <p>{advice.get('content', '')}</p>
                    </li>"""
    
    html += """
                </ul>"""
    return html

def generate_action_plan(plan_items):
    html = """
                <div class="title_icon_profil">
                    <img src="bloc.png" alt="Plan d'action" class="icon">
                    <h3>Plan d'action</h3>
                </div>
                <div class="table_container">
                    <table>
                        <thead>
                            <tr>
                                <th>Priorité</th>
                                <th>Actions</th>
                                <th>Détails</th>
                                <th>Objectifs santé</th>
                            </tr>
                        </thead>
                        <tbody>
    """
    
    for item in plan_items:
        priority = item.get('priority', '').lower()
        html += f"""
                            <tr class="priority_{priority}">
                                <td class="priority_label">{item.get('priority', '')}</td>
                                <td>{item.get('action', '')}</td>
                                <td>{item.get('details', '')}</td>
                                <td>{item.get('health_objectives', '')}</td>
                            </tr>"""
    
    html += """
                        </tbody>
                    </table>
                </div>"""
    return html

def generate_doctor_questions(questions):
    html = """
                <div class="title_icon_profil">
                    <img src="bloc.png" alt="Questions suggérées" class="icon">
                    <h3>Questions suggérées pour un échange constructif avec votre médecin</h3>
                </div>
                <ul>
    """
    
    for question in questions:
        html += f"""
                    <li>
                        <strong>{question.get('category', '')}</strong>
                        <p>{question.get('question', '')}</p>
                    </li>"""
    
    html += """
                </ul>"""
    return html

def generate_html(data):
    metadata = data.get('metadata', {})
    lang = metadata.get('language', 'fr').lower()
    
    # Load the language-specific template
    template = load_template(lang)
    
    # Get language-specific profile mappings
    profile_mapping = get_profile_mapping(lang)
    
    # Prepare profile items
    profile_items = []
    patient_profile = data.get('patient_profile', {})
    for key, label in profile_mapping.items():
        value = patient_profile.get(key)
        if value:
            profile_items.append({'label': label, 'value': value})
    
    # Add BMI if present
    bmi = patient_profile.get('bmi', {})
    if bmi:
        bmi_value = bmi.get('value')
        bmi_category = bmi.get('category')
        if bmi_value and bmi_category:
            profile_items.append({'label': 'IMC' if lang == 'fr' else 'IMC', 'value': f"{bmi_value} - {bmi_category}"})
    
    # Replace profile items
    profile_items_html = ""
    for item in profile_items:
        profile_items_html += f'<li>{item["label"]}: {item["value"]}</li>\n'
    template = template.replace('{{#profile_items}}\n        <li>{{label}}: {{value}}</li>\n        {{/profile_items}}', profile_items_html)
    
    # Replace analysis results
    results_html = ""
    for result in data.get('analysis_results', []):
        status_class = result.get('interpretation', {}).get('status', 'normal')
        explanation = result.get('interpretation', {}).get('explanation', '')
        results_html += f'''
            <tr class="{status_class}">
                <td>{result.get('marker', '')}</td>
                <td>{result.get('definition', '')}</td>
                <td>{result.get('result', '')}</td>
                <td>{result.get('reference_values', '')}</td>
                <td>{explanation}</td>
            </tr>'''
    template = template.replace('{{#results}}\n            <tr class="{{status}}">\n              <td>{{marker}}</td>\n              <td>{{definition}}</td>\n              <td>{{result}}</td>\n              <td>{{reference_values}}</td>\n              <td>{{interpretation}}</td>\n            </tr>\n            {{/results}}', results_html)
    
    # Replace synthesis items
    synthesis_html = ""
    for item in data.get('synthesis', []):
        status_class = item.get('status', 'normal')
        synthesis_html += f'''
        <li class="{status_class}">
            <strong>{item.get('title', '')}</strong>
            <p>{item.get('description', '')}</p>
        </li>'''
    template = template.replace('{{#synthesis_items}}\n        <li class="{{status}}">\n          <strong>{{title}}</strong>\n          <p>{{content}}</p>\n        </li>\n        {{/synthesis_items}}', synthesis_html)
    
    # Replace wellness items
    wellness_html = ""
    for item in data.get('wellness_advice', []):
        wellness_html += f'''
        <li>
            <strong>{item.get('title', '')}</strong>
            <p>{item.get('content', '')}</p>
        </li>'''
    template = template.replace('{{#wellness_items}}\n        <li>\n          <strong>{{title}}</strong>\n          <p>{{content}}</p>\n        </li>\n        {{/wellness_items}}', wellness_html)
    
    # Replace action items
    action_html = ""
    for item in data.get('action_plan', []):
        priority = item.get('priority', '').lower()
        translated_priority = get_priority_translation(priority, lang)
        action_html += f'''
            <tr class="priority_{priority}">
                <td class="priority_label">{translated_priority}</td>
                <td>{item.get('action', '')}</td>
                <td>{item.get('details', '')}</td>
                <td>{item.get('health_objectives', '')}</td>
            </tr>'''
    template = template.replace('{{#action_items}}\n            <tr class="priority_{{priority}}">\n              <td class="priority_label">{{priority}}</td>\n              <td>{{action}}</td>\n              <td>{{details}}</td>\n              <td>{{objectives}}</td>\n            </tr>\n            {{/action_items}}', action_html)
    
    # Replace doctor questions
    questions_html = ""
    for item in data.get('doctor_questions', []):
        questions_html += f'''
        <li>
            <strong>{item.get('category', '')}</strong>
            <p>{item.get('question', '')}</p>
        </li>'''
    template = template.replace('{{#question_items}}\n        <li>\n          <strong>{{title}}</strong>\n          <p>{{content}}</p>\n        </li>\n        {{/question_items}}', questions_html)
    
    return template

def main():
    parser = argparse.ArgumentParser(description='Generate HTML from JSON analysis')
    parser.add_argument('filename', type=str, help='filename without extension')
    args = parser.parse_args()

    current_working_directory = os.getcwd()
    result_dir = os.path.join(current_working_directory, "uploads", args.filename, "result")
    
    # Input JSON file
    json_path = os.path.join(result_dir, f"data_{args.filename}.json")
    
    # Output HTML file
    html_path = os.path.join(result_dir, f"data_{args.filename}.html")
    
    # Read JSON and generate HTML
    data = load_json(json_path)
    html_content = generate_html(data)
    
    # Write HTML file
    with open(html_path, 'w', encoding='utf-8') as f:
        f.write(html_content)
    
    # Copy required resources
    copy_resources(result_dir)
    
    print("HTML file generated successfully!")

if __name__ == "__main__":
    main() 