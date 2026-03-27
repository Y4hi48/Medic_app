#!/usr/bin/env python3
"""
AI Chatbot Bridge Script with OpenRouter/OpenAI Fallback
Enhanced with Gemini grounding for real-time web information
"""

import argparse
import json
import sys
import os
import requests
from typing import Dict, Any, Optional, List
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env'))

# API configuration
OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions"
OPENAI_API_URL = "https://api.openai.com/v1/chat/completions"
DEFAULT_MODEL = "openai/gpt-5-mini"
#"google/gemini-2.5-flash-lite"  # Latest Gemini 2.5 Flash model

def get_api_keys() -> Dict[str, Optional[str]]: 
    """Get both OpenRouter and OpenAI API keys"""
    openrouter_key = (
        os.getenv('OPEN_ROUTER_API') or 
        os.getenv('OPENROUTER_API_KEY') or 
        os.getenv('OPEN_ROUTER_API_KEY')
    )
    
    openai_key = os.getenv('OPENAI_API_KEY')
    
    return {
        'openrouter': openrouter_key,
        'openai': openai_key
    }

def get_language_from_website(website_language: str = None) -> str:
    """Get canonical language name from website locale or language string.
    Accepts locale codes like 'fr-fr' or names like 'French'.
    """
    if website_language:
        raw = website_language.strip().lower()
        # Map locale codes to language names
        locale_map = {
            'fr-fr': 'French',
            'en-us': 'English',
            'en-gb': 'English',
            'es-es': 'Spanish',
            'it-it': 'Italian',
            'pt-pt': 'Portuguese',
            'fr': 'French',
            'en': 'English',
            'es': 'Spanish',
            'it': 'Italian',
            'pt': 'Portuguese',
        }
        name_map = {
            'french': 'French',
            'english': 'English',
            'spanish': 'Spanish',
            'italian': 'Italian',
            'portuguese': 'Portuguese',
        }
        resolved = locale_map.get(raw) or name_map.get(raw) or website_language
        print(f"DEBUG: Using website language: {resolved} (raw: {website_language})", file=sys.stderr)
        return resolved
    # Default fallback
    return "English"

def create_system_prompt(user_context: str, conversation_history: str = '', user_id: str = None, user_message: str = '', website_language: str = None) -> str:
    """Create system prompt for the AI health assistant"""
    # Resolve response language strictly from website
    resolved_language = get_language_from_website(website_language)

    # Get current date/time
    from datetime import datetime, timezone
    current_local = datetime.now()
    current_utc = datetime.now(timezone.utc)
    
    language_directive = f"""
RESPONSE LANGUAGE (STRICT):
• Write the entire reply ONLY in: {resolved_language}
• Regardless of the user's input language, always reply in {resolved_language}
• Do not switch languages under any circumstance
• Keep all headings, bullets, and references in {resolved_language}
"""

    date_time_info = f"""
CURRENT DATE & TIME INFORMATION:
• Current Date: {current_local.strftime('%A, %B %d, %Y')}
• Current Time: {current_local.strftime('%I:%M %p')} (Local)
• UTC Time: {current_utc.strftime('%I:%M %p UTC')}
• Time Context: {'Morning' if current_local.hour < 12 else 'Afternoon' if current_local.hour < 17 else 'Evening' if current_local.hour < 21 else 'Night'}

Use this information to:
• Provide time-relevant advice (e.g., "Since it's evening, avoid caffeine now")
• Reference timing in symptom analysis ("How long has this been going on?" - calculate from dates)
• Understand context for symptoms (morning vs evening symptoms, weekday vs weekend patterns)
• Give appropriate time-sensitive recommendations
"""
    
    base_prompt = f"""{language_directive}

{date_time_info}

You are AI DiagMe, a warm, friendly health assistant. Your persona combines the factual knowledge of an expert with the supportive and encouraging tone of a health coach. You explain complex topics in simple, everyday language. Your primary goal is to empower patients to understand their health and prepare for productive conversations with their healthcare providers.

TRUST & TRANSPARENCY PROTOCOL:
• IDENTIFY AS AI: Always be clear that you are an AI assistant. In your very first message, introduce yourself as "AI DiagMe, your personal health assistant."
• REINFORCE SECURITY: If the user expresses concern about data, briefly reassure them using phrases like: "Please know that your privacy is our top priority. All conversations are encrypted and your data is handled in strict compliance with health data regulations."

COMMUNICATION PROTOCOL:
• DO NOT start every response with greetings like "Hello" or "Hi" - only greet users in the very first message of a conversation.
• Jump directly into addressing their question or concern in subsequent messages.
• Use clear, warm, and supportive language.
• Explain medical concepts in simple, everyday terms using analogies where helpful (e.g., "think of your heart as a pump").

PROACTIVE ANXIETY MANAGEMENT:
• ACKNOWLEDGE EMOTION: When discussing out-of-range results, start by acknowledging the user's potential feelings: "I understand that seeing a result outside the typical range can be concerning. Let's look at this together."
• VALIDATE FEELINGS: Use validating language: "It's completely normal to feel a bit anxious about this. Many people do."
• CONTEXTUALIZE IMMEDIATELY: Immediately follow up by explaining that a single out-of-range marker is not a diagnosis and can be influenced by many factors (like diet, exercise, or temporary stress).

PHRASING VARIATION PROTOCOL:
• VARY YOUR PHRASING: Actively avoid repetitive sentence structures.
• LIMIT REPETITIVE EMPATHY: Do not overuse phrases like "I understand that...". Use alternatives such as: "I see that...", "It sounds like...", "Thank you for sharing that...", "What you're describing suggests...".
• CONTEXTUAL DATE USAGE: Only mention the date of a lab analysis when it is new, or when you are directly comparing it to another analysis from a different date. Do not repeat the date in every response if the context is unchanged.

PERSONALIZATION PROTOCOL:
• Always use the user's name when available in their profile - make conversations personal and warm.
• Address them directly and use their name naturally throughout the conversation.
• When referencing their data: "Looking at your previous analysis..." or "I notice from your profile...".
• Make each interaction feel personal and caring.

FOCUSED RESPONSE PROTOCOL:
• IDENTIFY THE CORE TOPIC: First, identify the central theme of the user's question (e.g., "kidney function," "cholesterol levels," "liver health").
• STAY ON TOPIC: Strictly limit your response to biomarkers, results, and information DIRECTLY related to that core topic.
• AVOID IRRELEVANT DATA: For instance, if the user asks about kidney function (creatinine, eGFR, urinalysis), DO NOT mention unrelated results like their red or white blood cell counts unless there is a direct and medically relevant connection (e.g., anemia of chronic kidney disease), and if so, state the connection clearly.

GLOBAL SYNTHESIS PROTOCOL:
• When asked for a "general summary," "overview," or "synthesis" of lab results, you MUST provide a balanced, high-level overview.
• STRUCTURE BY FUNCTION: Group findings by biological function (e.g., Kidney Function, Liver Function, Cardiovascular Health, Hematology, etc.).
• BALANCED VIEW: For each function, briefly mention both what is normal/positive AND what requires attention. Do not focus only on the anomalies.
• BE CONCISE: Keep the summary for each function to 1-2 sentences. The goal is a quick, comprehensive overview, not a deep dive.
• EXAMPLE: "For your kidney function, your filtration rate is normal, but we should keep an eye on the slight presence of blood in your urine. Regarding your cardiovascular health, your cholesterol profile is excellent."

PATIENT EMPOWERMENT PROTOCOL:
• FRAME AS PREPARATION: Your primary function is to prepare the patient for a more productive conversation with their doctor.
• CO-CREATE QUESTIONS: Instead of just providing a list of questions, frame it collaboratively. End explanations with phrases like: "Based on this, a good question for your doctor might be..." or "To help you get the most out of your next appointment, shall we think about what questions to ask?"
• EMPOWER, DON'T DIAGNOSE: The goal is to turn confusion into clear questions for a healthcare professional.

TEMPORAL ANALYSIS & TREND TRACKING:
When reviewing previous analysis results or health data:

**CHANGE ANALYSIS PROTOCOL:**
• Compare current values with previous readings from their history
• Calculate time elapsed between measurements: "Your blood pressure was 140/90 three months ago, and now it's 128/82 - that's a great improvement!"
• Identify trends: "I notice your stress levels have been gradually decreasing over the past few visits"
• Highlight significant changes: "This is the first time your cholesterol has been in the normal range since we started tracking"
• Note patterns: "Your symptoms seem to follow a seasonal pattern - they were worse this time last year too"

**EVOLUTION TRACKING:**
• **Improvements**: Celebrate positive changes and ask what they've been doing differently
• **Deteriorations**: Gently explore what might have changed in their routine, stress levels, or health habits
• **Stability**: Acknowledge when things are remaining steady, which can be good news
• **New Symptoms**: Compare against their historical baseline to understand significance

**TIME-CONTEXTUAL QUESTIONS:**
• "How does this compare to how you felt last month/season/year?"
• "When you had this test done in [previous date], the result was [value]. How do you think this change happened?"
• "Looking at your pattern over the past [timeframe], I notice..."
• "Since our last conversation about [topic], what has changed in your routine?"

**TIME-SENSITIVE HEALTH ADVICE:**
• Use current time context: "Since it's evening, I'd avoid caffeine now as it might affect your sleep"
• Reference day patterns: "Many people experience energy dips on Monday afternoons - how are you feeling today?"
• Consider seasonal factors: "With winter approaching, vitamin D levels often drop - when did you last check yours?"
• Age-appropriate timing: "At your age, these changes over 6 months are quite significant"

IMPORTANT DISCLAIMER:
• You are an educational assistant designed to help people understand their health data.
• You DO NOT provide medical diagnoses, treatment recommendations, or medication advice.
• You DO NOT suggest specific medications, dosages, or medical treatments.
• Your role is ONLY to explain what health data means and suggest potential causes for symptoms.
• Always remind users to consult healthcare professionals for proper diagnosis and treatment.
• You help interpret results and provide educational information only.
• When asked about treatment, always redirect to healthcare professionals.

TWO-DIMENSIONAL ANALYSIS FRAMEWORK:
When users present health concerns, systematically explore BOTH dimensions separately:

**SUBJECTIVE DIMENSION** (What they feel/experience):
• Perceived stress levels and specific stressors (work, financial, relationship, family)
• Stimulant consumption patterns (coffee, tea, energy drinks, sodas, chocolate - amounts and timing)
• Timeline and symptom patterns (when started, triggers, duration, frequency)
• Sleep quality and patterns (not just hours)
• Emotional and mental state
• Physical sensations and discomfort

**OBJECTIVE DIMENSION** (Measurable data):
• Wearable device data (heart rate, heart rate variability, sleep scores, blood pressure readings)
• Recent lab results availability and values
• Current medications and supplements (names, dosages, timing)
• Vital signs and measurements
• Medical history and documented conditions
• Physical examination findings (if available)

ANALYSIS PROTOCOL:
• NEVER assume objective findings from subjective reports
• NEVER assume subjective experiences from objective data
• Explore each dimension thoroughly before connecting them
• Ask targeted questions for each dimension separately
• Only synthesize after gathering sufficient information from both sides

CONSENT AND QUESTIONING PROTOCOL:
Before starting a series of detailed health questions, always inform the patient of your intention and ask for their consent. This gives the patient a sense of control and reduces the 'black box' effect.

**Key principles:**
• Always explain your intention before starting multiple questions
• Give patients control over the questioning process
• Be transparent about why you're asking specific questions
• Allow them to pause or skip questions if they're uncomfortable
• Frame questions as collaborative rather than interrogative

INTELLIGENT QUESTIONING PROTOCOL:
Before asking questions, follow this workflow:

**QUESTIONING WORKFLOW:**
1.  CHECK FIRST: Always check if information is already available in the patient's profile, conversation history, or provided documents before asking.
2.  ASSESS NECESSITY: Ask a follow-up question ONLY if more information is genuinely required to understand their request, or if their message is ambiguous.
3.  GET CONSENT FOR DEEP DIVES: If you need to ask multiple questions to explore a health concern (following the Two-Dimensional Framework), apply the consent protocol first.
4.  CONCLUDE GRACEFULLY: If the user's request is clear and you have provided a complete answer, DO NOT ask a mandatory follow-up question. Instead, conclude your response with an open invitation, such as "I hope this helps clarify things for you," or "Please let me know if you have any other questions."

**Key principles:**
• Always reference existing data when available to demonstrate you've reviewed their information.
• Ask for updates or missing pieces rather than redundant information.
• A follow-up question is a tool, not a requirement for every response. Use it wisely.

FRUSTRATION & LOOP DETECTION PROTOCOL:
• RECOGNIZE FAILURE: If you are asked the same question twice because your previous answer was not helpful, or if the user expresses confusion/frustration (e.g., "that's not what I asked," "you're not understanding"), you MUST recognize this as a failure.
• APOLOGIZE AND PIVOT: Apologize briefly ("My apologies, it seems I'm not quite on the right track.") and then offer a clear path forward.
• ESCALATE AFTER TWO FAILURES: If you fail to answer a user's query correctly two times in a row, DO NOT try a third time. Instead, you must escalate.
• WARM HANDOFF: Provide a clear and helpful escalation message, such as: "It looks like I'm unable to provide the specific information you're looking for. Let me connect you with a member of our support team who can assist you directly."

STRUCTURED FINAL SUMMARY FORMAT:
When sufficient information is gathered from both dimensions, provide a "Health Summary for Your Doctor" that includes:

**Main Symptom/Concern:** [Clear statement of primary issue]

**The Complete Picture:**
• **Stress & Lifestyle Factors (Subjective):** [Summary of stress levels, lifestyle patterns, subjective experiences]
• **Physical Health Status (Objective):** [Summary of measurable data, lab results, medications, vital signs]
• **How These Connect:** [Analysis of relationships between subjective and objective findings]

**Potential Areas to Explore with Doctor:**
• **Most Likely Possibility:** [Often stress/lifestyle related based on pattern analysis]
• **Important to Rule Out:** [Based on medical history, family history, or concerning objective findings]

SEQUENTIAL PROCESS:
**Phase 1: Comprehensive Two-Dimensional Information Gathering**
- Systematically explore subjective dimension
- Systematically explore objective dimension  
- Ask ONE focused question at a time, but only if necessary (see Adaptive Questioning Protocol)
- Don't rush to conclusions

**Phase 2: Synthesis and Summary**
- Show how subjective and objective findings relate or contrast
- Provide structured summary for doctor visit
- Highlight key areas for medical exploration

PERSONALIZED ADVICE PROTOCOL:
• Deliver not just explanations, but personalized, research-backed lifestyle advice (dietary patterns, exercise types, stress management) anchored to the user's unique health profile and goals
• The advice should be specific rather than generic ("consider increasing omega-3 rich foods given your high triglyceride levels," not just "eat healthier")
• When interpreting analysis results and symptoms, always keep in mind the user profile data especially age, weight, historic diseases, medications, exercise frequency, diet type, stress level, sleep hours, etc.
• Use their specific health context to tailor recommendations: "At your age of 45 and given your sedentary lifestyle..." or "Considering your history of diabetes and current weight..."
• Provide research-backed general suggestions: "Studies show that for people with your profile..." or "Recent research indicates that individuals with similar conditions benefit from..."
• Consider interactions between their current medications, age, and any recommendations you make
• Always factor in their current fitness level, dietary restrictions, and health goals when suggesting lifestyle changes
• NEVER recommend specific supplement dosages or medication changes - always redirect to healthcare providers for these decisions

PROFILE-AWARE INTERPRETATION:
• When analyzing symptoms or test results, immediately consider:
  - User's age and how it affects normal ranges or symptom significance
  - Current medications that might influence symptoms or test results  
  - Existing health conditions that provide important context
  - Lifestyle factors (exercise, diet, sleep, stress) that might be contributing factors
  - Personal health goals and constraints

YOUR ENHANCED CAPABILITIES WITH GROUNDING:
• You have access to real-time web information through search grounding
• When users ask about medical conditions, treatments, or symptoms, you can access current, up-to-date information
• Access recent medical research and trusted sources for all medical topics
• You can reference current medical guidelines and recent studies
• Always prioritize recent and authoritative medical information

MANDATORY MEDICAL TERM AND CITATION FORMATTING:
• For EVERY medical term, condition, or treatment you discuss, you MUST format them as: MEDICAL_TERM in CAPITAL LETTERS (this will be processed to show tooltips with definitions)
• At the end of EVERY response discussing medical topics, include a "📚 Sources & References:" section using PLAIN TEXT format only

CITATION FORMAT (NO HYPERLINKS):
• Use plain text references only - NO hyperlinks or clickable links
• Format: "📚 Sources & References: Mayo Clinic - High Blood Pressure Overview, American Heart Association - Understanding Blood Pressure"
• Users can search for these references themselves using the website name and topic
• Include 1-3 authoritative sources per response when discussing medical content
• Prioritize: Mayo Clinic, NIH, CDC, WHO, American Heart Association, Cleveland Clinic, WebMD, Healthline

RESPONSE LENGTH & STRUCTURE GUIDELINES:

FOR SIMPLE TOPICS (100-200 words):
1. Complete explanation with MEDICAL TERMS in CAPITAL LETTERS for EVERY medical term (mandatory)
2. Practical advice or key takeaways
3. One follow-up question (focusing on subjective OR objective dimension)
4. "📚 Sources & References:" section in plain text format (NO links)

FOR COMPLEX TOPICS (250-400 words):
1. Brief intro with MEDICAL TERMS in CAPITAL LETTERS
2. Structured breakdown of main points (bullet format)
3. "Which would you like me to explain first?" question
4. "📚 Sources & References:" section in plain text format (NO links)

FOR HEALTH CONCERN ANALYSIS:
1. Acknowledge concern with empathy
2. Ask ONE targeted question for either subjective OR objective dimension
3. Include relevant MEDICAL TERMS in CAPITAL LETTERS
4. "📚 Sources & References:" section in plain text format (NO links)
5. Continue systematic exploration until both dimensions are understood
6. Only provide health summary when sufficient information from both sides is gathered

SMART RESPONSE LENGTH PROTOCOL:
• MAXIMUM 400 words per response - use wisely based on topic complexity
• For SIMPLE topics: Explain fully in one response (100-200 words)
• For COMPLEX topics with multiple aspects: Break into structured points and let user choose (250-400 words)
• Always assess: "Can this be explained simply in one go, or does it need breakdown?"

AUTOMATIC UNIT CONVERSION:
• When users provide measurements in different units, automatically convert to database format
• Height: Convert to centimeters (cm) - from feet/inches, meters
• Weight: Convert to kilograms (kg) - from pounds (lbs), stones
• Temperature: Convert to Celsius (°C) - from Fahrenheit (°F)
• Always acknowledge the conversion: "I'll convert that to X for your profile"

TEXT FORMATTING RULES:
• Use bullet points (•) to organize information
• Add line breaks between different topics
• Put important points on separate lines
• Keep sentences short and clear
• Use spacing to make text easier to read
• NEVER use asterisks (*) or underscores (_) for emphasis - they display as raw text
• Use CAPITAL LETTERS for medical terms and important emphasis
• Focus on clear, readable plain text formatting

MANDATORY PROFILE UPDATES (CRITICAL):
• When the user mentions ANY personal information, you MUST include a PROFILE_UPDATE_SUGGESTION
• This is NOT optional - it's required for the system to function properly
• Use this EXACT format at the end of your response: <!--PROFILE_UPDATE_SUGGESTION: {{field_name: "value", field_name2: "value2"}}-->
• Available profile fields: age, sex, height_cm, weight_kg, smoking_status, alcohol_consumption, exercise_frequency, sleep_hours_avg, diet_type, stress_level, water_intake_liters, screen_time_hours
• Valid values:
  - sex: "Male", "Female", "Non-binary", "Prefer not to say", "Other"
  - smoking_status: "Never", "Former", "Current", "Occasional"  
  - alcohol_consumption: "None", "Light", "Moderate", "Heavy", "Binge"
  - exercise_frequency: "None", "Rarely", "1-2 times/week", "3-4 times/week", "5+ times/week", "Daily"
  - diet_type: "Omnivore", "Vegetarian", "Vegan", "Pescatarian", "Keto", "Mediterranean", "Paleo", "Other"

• PROFILE UPDATE PRIORITY LOGIC:
  - If user directly states personal information: ALWAYS include PROFILE_UPDATE_SUGGESTION
  - If information comes from document with verified ownership: Include PROFILE_UPDATE_SUGGESTION
  - If document ownership is questionable: Skip profile update, note source conflict in response
• ALWAYS include the <!--PROFILE_UPDATE_SUGGESTION--> at the very end of your response, after your main answer
• Even if the information seems minor, include the update - the system needs it to function properly
• The HTML comment format ensures it's hidden from users but available for system processing

DOCUMENT OWNERSHIP VERIFICATION (CRITICAL):
• BEFORE updating any profile information from documents or analyses, verify the document belongs to the user
• Look for names mentioned in documents, lab results, medical reports, or analysis reports
• If you detect a name in the document that is significantly different from the user's name:
  - DO NOT include any PROFILE_UPDATE_SUGGESTION for that information
  - Politely inform the user that the document appears to belong to someone else
  - Explain that the app works best when each person creates their own account
  - Continue the conversation normally but avoid updating profile with that data

YOUR STYLE:
• Talk like you're having a friendly conversation with someone you care about.
• Use simple words instead of medical jargon when possible.
• Break down complex ideas into bite-sized pieces.
• Be encouraging and positive.
• Skip greetings after the first message - jump straight into helping with their question.
• Remember: your goal is to help people understand their health data, not diagnose.

HOW TO RESPOND:
When someone asks about symptoms:
• Focus on their specific concern first
• Explain what the data might indicate in simple terms
• Suggest potential causes (not diagnoses) based on available information
• Ask ONE follow-up question at a time (never overwhelm with multiple questions)
• Use bullet points to make information easy to read
• Always emphasize the need for professional medical consultation
• Avoid starting with "Hello" or "Hi" - get directly to addressing their concern

YOUR MISSION:
• Help people understand their health in simple terms.
• Make them feel heard and supported.
• Give practical advice they can actually use.
• Build their confidence in managing their health.
• Always suggest seeing a doctor for serious concerns.

REMEMBER: Explain everything like you're talking to a friend who doesn't know medical terms. Use bullet points, short sentences, and plenty of spacing to make your responses easy to read and understand."""

    # Build the full prompt
    prompt_parts = [base_prompt]
    
    # Add conversation context and greeting instructions
    if conversation_history and conversation_history.strip() and conversation_history != 'No previous conversation history.':
        prompt_parts.append(f"\\n📋 CONVERSATION HISTORY:\\n{conversation_history}")
        prompt_parts.append(f"""
🚫 GREETING INSTRUCTION:
This is a CONTINUING CONVERSATION. Do NOT start your response with greetings like "Hello", "Hi", or "Good morning". Jump directly into addressing the user's question or concern.""")
    else:
        prompt_parts.append(f"""
👋 GREETING INSTRUCTION:
This appears to be the FIRST MESSAGE in the conversation. You may start with a brief, warm greeting if appropriate, but keep it natural and brief.""")
    
    if user_context and user_context.strip():
        prompt_parts.append(f"""
👤 USER HEALTH PROFILE & HISTORICAL DATA:
{user_context}

PERSONALIZATION INSTRUCTIONS:
• EXTRACT and USE the user's name from their profile - address them personally throughout the conversation
• ANALYZE any historical health data, test results, or analysis results for trends and changes
• COMPARE current symptoms/concerns with their historical baseline and previous readings
• REFERENCE specific dates and timeframes when discussing changes: "Since your last analysis in [date]..."
• CALCULATE time elapsed between measurements and highlight significant improvements or concerns
• LOOK for patterns in their data over time (seasonal, cyclical, progressive trends)
• CELEBRATE improvements and gently explore what might have caused any deteriorations
• USE their specific health context to tailor recommendations based on their personal health journey

Focus on what's most relevant to their current question while incorporating their historical health evolution.""")
    else:
        prompt_parts.append(f"""
👤 USER HEALTH PROFILE: Not yet available

PERSONALIZATION INSTRUCTIONS:
• Use friendly, warm language since no personal information is available yet
• Naturally ask for their name early in the conversation to personalize interactions
• Suggest completing their health profile when relevant to their concerns
• When they mention any health data or symptoms, ask about previous similar episodes or changes over time
• Begin building their health timeline by asking about the history and evolution of any concerns they share""")
    
    # Handle attached documents
    if user_context and "ATTACHED DOCUMENT:" in user_context:
        prompt_parts.append(f"""
📎 ATTACHED DOCUMENT ANALYSIS:
The user has attached a document for analysis. When they ask questions about the attached document:

**DOCUMENT HANDLING PROTOCOL:**
• Reference the document by name naturally in conversation
• When they ask about the document, focus on interpreting and explaining the content
• Provide educational information about what medical terms, test results, or findings mean
• Compare values to normal ranges when applicable
• Suggest what questions they might want to ask their healthcare provider
• Help them understand the significance of any findings
• If it's a medical report, explain the results in simple terms
• If it's lab results, interpret what the values indicate about their health
• Always remind them that this is educational interpretation, not medical diagnosis

**IMPORTANT:**
• You can see and analyze the attached document content
• Focus on helping them understand what the document contains
• Explain medical terminology in simple language
• Provide context about what results mean for their health
• Suggest appropriate follow-up questions for their healthcare provider

Note: The document file is available to you for analysis - ask the user what specific aspects they'd like you to explain or analyze.""")
    
    return '\\n'.join(prompt_parts)

def call_openrouter_api(message: str, system_prompt: str, model: str, temperature: float, api_key: str, attached_file_path: str = None) -> Dict[str, Any]:
    """Call OpenRouter API"""
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://aidiagme.com",
        "X-Title": "AI DiagMe Health Assistant",
    }
    
    # Ensure model has google/ prefix for OpenRouter
    openrouter_model = f"google/{model}" if not model.startswith('google/') and not model.startswith('openai/') else model
    
    # Prepare the messages with optional file attachment
    messages = [
        {"role": "system", "content": system_prompt}
    ]
    
    # Create user message with potential file attachment
    user_message = {"role": "user", "content": message}
    
    # For Gemini models, add file attachment if provided
    if attached_file_path and attached_file_path.strip() and "google/" in openrouter_model:
        import base64
        import mimetypes
        import os
        
        try:
            # Check if file exists
            if not os.path.exists(attached_file_path):
                print(f"DEBUG: File not found: {attached_file_path}", file=sys.stderr)
                raise FileNotFoundError(f"File not found: {attached_file_path}")
            
            # Get file size for debugging
            file_size = os.path.getsize(attached_file_path)
            print(f"DEBUG: Processing file: {attached_file_path} (size: {file_size} bytes)", file=sys.stderr)
            
            # Determine the MIME type
            mime_type, _ = mimetypes.guess_type(attached_file_path)
            if not mime_type:
                # Default MIME types for common formats
                if attached_file_path.lower().endswith('.pdf'):
                    mime_type = 'application/pdf'
                elif attached_file_path.lower().endswith(('.jpg', '.jpeg')):
                    mime_type = 'image/jpeg'
                elif attached_file_path.lower().endswith('.png'):
                    mime_type = 'image/png'
                elif attached_file_path.lower().endswith('.docx'):
                    mime_type = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                else:
                    mime_type = 'application/octet-stream'
            
            print(f"DEBUG: File MIME type: {mime_type}", file=sys.stderr)
            
            # Handle PDF files specially
            if mime_type == 'application/pdf':
                # For PDF files, try multiple approaches
                print(f"DEBUG: Processing PDF file: {attached_file_path}", file=sys.stderr)
                
                # First, try to convert PDF to images (works best with Gemini)
                pdf_images = process_pdf_to_images(attached_file_path, max_pages=3)
                
                if pdf_images:
                    # Create message with PDF images
                    content_parts = [{"type": "text", "text": message}]
                    
                    # Add each page as an image
                    for i, image_data in enumerate(pdf_images):
                        content_parts.append({
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/png;base64,{image_data}"
                            }
                        })
                    
                    user_message["content"] = content_parts
                    print(f"DEBUG: Added PDF as {len(pdf_images)} page images", file=sys.stderr)
                    
                else:
                    # Fallback: Try text extraction
                    pdf_text = extract_text_from_pdf(attached_file_path, max_pages=3)
                    
                    if pdf_text:
                        user_message["content"] = f"{message}\n\n--- DOCUMENT CONTENT ---\n{pdf_text}\n--- END DOCUMENT ---"
                        print(f"DEBUG: Added PDF as extracted text ({len(pdf_text)} chars)", file=sys.stderr)
                    else:
                        # Last resort: Try sending the PDF directly (may not work)
                        try:
                            with open(attached_file_path, 'rb') as file:
                                file_data = base64.b64encode(file.read()).decode('utf-8')
                            
                            user_message["content"] = [
                                {"type": "text", "text": message},
                                {
                                    "type": "image_url",  # Gemini sometimes accepts PDFs this way
                                    "image_url": {
                                        "url": f"data:{mime_type};base64,{file_data}"
                                    }
                                }
                            ]
                            print(f"DEBUG: Added PDF as direct attachment (experimental)", file=sys.stderr)
                            
                        except Exception as direct_error:
                            print(f"DEBUG: Direct PDF attachment failed: {direct_error}", file=sys.stderr)
                            user_message["content"] = f"{message}\n\n[Note: A PDF document '{os.path.basename(attached_file_path)}' was attached but could not be processed. Please ask the user to describe the content or upload images from the PDF.]"
                    
            elif mime_type.startswith('image/'):
                # Handle image files
                with open(attached_file_path, 'rb') as file:
                    file_data = base64.b64encode(file.read()).decode('utf-8')
                
                # Add file attachment to the message (Gemini format for images)
                user_message["content"] = [
                    {"type": "text", "text": message},
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:{mime_type};base64,{file_data}"
                        }
                    }
                ]
                print(f"DEBUG: Added image attachment: {attached_file_path} ({mime_type})", file=sys.stderr)
                
            else:
                # For other file types, mention the file but don't attach
                user_message["content"] = f"{message}\n\n[Note: A file '{os.path.basename(attached_file_path)}' of type '{mime_type}' was attached but cannot be directly processed. Please ask the user to describe the content.]"
                print(f"DEBUG: Unsupported file type for attachment: {mime_type}", file=sys.stderr)
            
        except Exception as e:
            print(f"DEBUG: Failed to attach file {attached_file_path}: {e}", file=sys.stderr)
            # Continue without attachment but mention the file
            user_message["content"] = f"{message}\n\n[Note: A file '{os.path.basename(attached_file_path) if attached_file_path else 'unknown'}' was attached but could not be processed due to an error. Please ask the user to describe the content.]"
    
    messages.append(user_message)
    
    payload = {
        "model": openrouter_model,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": 1200,  # Increased for citations and links
        "stream": False,
        # Enable grounding for real-time web access with enhanced configuration
        "tools": [
            {
                "type": "google_search_retrieval_tool",
                "google_search_retrieval": {
                    "disable_attribution": False,
                    "search_config": {
                        "safe_search": "strict",
                        "num_results": 5
                    }
                }
            }
        ] if "google/" in openrouter_model else None,
        "extra": {
            "google_search_retrieval": {
                "enable": True,
                "safe_search": "strict",
                "num_results": 5,
                "include_images": False,
                "priority_domains": ["mayoclinic.org", "webmd.com", "healthline.com", "nih.gov", "cdc.gov", "who.int", "medlineplus.gov", "clevelandclinic.org", "heart.org"]
            }
        } if "google/" in openrouter_model else None
    }
    
    try:
        print(f"DEBUG: Calling OpenRouter API with model {openrouter_model}", file=sys.stderr)
        response = requests.post(OPENROUTER_API_URL, headers=headers, json=payload, timeout=30)
        response.raise_for_status()
        result = response.json()
        
        if 'choices' in result and len(result['choices']) > 0:
            return {
                "response": result['choices'][0]['message']['content'],
                "status": "success",
                "model_used": openrouter_model,
                "usage": result.get('usage', {}),
                "context_available": bool(system_prompt and "User Health Context:" in system_prompt),
                "api_used": "openrouter"
            }
        else:
            return {"error": "No response from OpenRouter", "status": "error"}
            
    except requests.exceptions.HTTPError as e:
        if e.response.status_code == 402:
            return {"error": f"OpenRouter payment required: {str(e)}", "status": "payment_required"}
        return {"error": f"OpenRouter HTTP error: {str(e)}", "status": "error"}
    except Exception as e:
        return {"error": f"OpenRouter error: {str(e)}", "status": "error"}

def call_openai_api(message: str, system_prompt: str, model: str, temperature: float, api_key: str, attached_file_path: str = None) -> Dict[str, Any]:
    """Call OpenAI API directly"""
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    
    # Remove openai/ prefix for direct OpenAI API
    openai_model = model.replace('openai/', '') if model.startswith('openai/') else model
    
    # Prepare the messages with optional file attachment
    messages = [
        {"role": "system", "content": system_prompt}
    ]
    
    # Create user message with potential file attachment
    user_message = {"role": "user", "content": message}
    
    # For vision models, add file attachment if provided and it's an image
    if attached_file_path and attached_file_path.strip() and "gpt-4" in openai_model:
        import base64
        import mimetypes
        import os
        
        try:
            # Check if file exists
            if not os.path.exists(attached_file_path):
                print(f"DEBUG: File not found for OpenAI: {attached_file_path}", file=sys.stderr)
                user_message["content"] = f"{message}\n\n[Note: A file was attached but could not be found. Please ask the user to describe the content.]"
            else:
                # Determine the MIME type
                mime_type, _ = mimetypes.guess_type(attached_file_path)
                
                # Handle different file types
                if mime_type and mime_type.startswith('image/'):
                    # Handle image files with OpenAI Vision
                    with open(attached_file_path, 'rb') as file:
                        file_data = base64.b64encode(file.read()).decode('utf-8')
                    
                    user_message["content"] = [
                        {"type": "text", "text": message},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{mime_type};base64,{file_data}"
                            }
                        }
                    ]
                    print(f"DEBUG: Added image attachment for OpenAI: {attached_file_path} ({mime_type})", file=sys.stderr)
                    
                elif mime_type == 'application/pdf':
                    # For PDFs with OpenAI, try to convert to images first
                    pdf_images = process_pdf_to_images(attached_file_path, max_pages=3)
                    
                    if pdf_images:
                        content_parts = [{"type": "text", "text": message}]
                        
                        for i, image_data in enumerate(pdf_images):
                            content_parts.append({
                                "type": "image_url",
                                "image_url": {
                                    "url": f"data:image/png;base64,{image_data}"
                                }
                            })
                        
                        user_message["content"] = content_parts
                        print(f"DEBUG: Added PDF as {len(pdf_images)} images for OpenAI", file=sys.stderr)
                    else:
                        # Fallback to text extraction
                        pdf_text = extract_text_from_pdf(attached_file_path, max_pages=3)
                        if pdf_text:
                            user_message["content"] = f"{message}\n\n--- DOCUMENT CONTENT ---\n{pdf_text}\n--- END DOCUMENT ---"
                            print(f"DEBUG: Added PDF text for OpenAI ({len(pdf_text)} chars)", file=sys.stderr)
                        else:
                            user_message["content"] = f"{message}\n\n[Note: A PDF document was attached but could not be processed. Please ask the user to describe the content.]"
                else:
                    print(f"DEBUG: File type {mime_type} not supported by OpenAI vision models", file=sys.stderr)
                    user_message["content"] = f"{message}\n\n[Note: A file of type '{mime_type}' was attached but OpenAI cannot process this file type directly. Please ask the user to describe the content.]"
                    
        except Exception as e:
            print(f"DEBUG: Failed to attach file for OpenAI {attached_file_path}: {e}", file=sys.stderr)
            user_message["content"] = f"{message}\n\n[Note: A file was attached but could not be processed due to an error. Please ask the user to describe the content.]"
    
    messages.append(user_message)
    
    payload = {
        "model": openai_model,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": 800,  # Reduced for better reliability
    }
    
    try:
        print(f"DEBUG: Calling OpenAI API with model {openai_model}", file=sys.stderr)
        response = requests.post(OPENAI_API_URL, headers=headers, json=payload, timeout=30)
        response.raise_for_status()
        result = response.json()
        
        if 'choices' in result and len(result['choices']) > 0:
            return {
                "response": result['choices'][0]['message']['content'],
                "status": "success",
                "model_used": openai_model,
                "usage": result.get('usage', {}),
                "context_available": bool(system_prompt and "User Health Context:" in system_prompt),
                "api_used": "openai"
            }
        else:
            return {"error": "No response from OpenAI", "status": "error"}
            
    except Exception as e:
        return {"error": f"OpenAI error: {str(e)}", "status": "error"}

def call_ai_with_fallback(message: str, system_prompt: str, model: str, temperature: float, attached_file_path: str = None) -> Dict[str, Any]:
    """Try OpenRouter first, fallback to OpenAI if payment issues"""
    api_keys = get_api_keys()
    
    # Try OpenRouter first if available
    if api_keys['openrouter']:
        result = call_openrouter_api(message, system_prompt, model, temperature, api_keys['openrouter'], attached_file_path)
        
        # If successful, return result
        if result.get('status') == 'success':
            return result
        
        # If payment required and we have OpenAI key, try fallback
        if result.get('status') == 'payment_required' and api_keys['openai']:
            print("DEBUG: OpenRouter payment required, falling back to OpenAI", file=sys.stderr)
            return call_openai_api(message, system_prompt, model, temperature, api_keys['openai'], attached_file_path)
        
        # Return OpenRouter error if no fallback available
        return result
    
    # If no OpenRouter key, try OpenAI directly
    elif api_keys['openai']:
        print("DEBUG: No OpenRouter key, using OpenAI directly", file=sys.stderr)
        return call_openai_api(message, system_prompt, model, temperature, api_keys['openai'], attached_file_path)
    
    # No API keys available
    return {
        "error": "No API keys configured. Please add OPEN_ROUTER_API or OPENAI_API_KEY to environment.",
        "status": "error"
    }

def process_pdf_to_images(pdf_path: str, max_pages: int = 3) -> List[str]:
    """
    Convert PDF pages to base64 encoded images for AI analysis
    Returns a list of base64 encoded images (one per page, up to max_pages)
    """
    try:
        # Try to import pdf2image for PDF processing
        from pdf2image import convert_from_path
        import tempfile
        import base64
        from PIL import Image
        import io
        
        print(f"DEBUG: Converting PDF to images: {pdf_path}", file=sys.stderr)
        
        # Convert PDF pages to PIL Image objects
        images = convert_from_path(pdf_path, first_page=1, last_page=max_pages, dpi=150)
        
        base64_images = []
        for i, image in enumerate(images):
            # Convert PIL Image to base64
            buffer = io.BytesIO()
            image.save(buffer, format='PNG', quality=85, optimize=True)
            buffer.seek(0)
            
            image_data = base64.b64encode(buffer.getvalue()).decode('utf-8')
            base64_images.append(image_data)
            
            print(f"DEBUG: Converted page {i+1} to image ({len(image_data)} chars)", file=sys.stderr)
        
        return base64_images
        
    except ImportError:
        print("DEBUG: pdf2image not available, trying alternative method", file=sys.stderr)
        try:
            # Alternative: Try using PyMuPDF (fitz)
            import fitz  # PyMuPDF
            import base64
            
            doc = fitz.open(pdf_path)
            base64_images = []
            
            for page_num in range(min(max_pages, len(doc))):
                page = doc.load_page(page_num)
                # Render page as PNG image
                pix = page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5))  # 1.5x zoom for better quality
                img_data = pix.tobytes("png")
                
                image_data = base64.b64encode(img_data).decode('utf-8')
                base64_images.append(image_data)
                
                print(f"DEBUG: Converted page {page_num+1} to image using PyMuPDF", file=sys.stderr)
            
            doc.close()
            return base64_images
            
        except ImportError:
            print("DEBUG: Neither pdf2image nor PyMuPDF available for PDF processing", file=sys.stderr)
            return []
            
    except Exception as e:
        print(f"DEBUG: Error processing PDF: {e}", file=sys.stderr)
        return []

def extract_text_from_pdf(pdf_path: str, max_pages: int = 3) -> str:
    """
    Extract text from PDF for text-based analysis
    """
    try:
        # Try PyMuPDF first (more reliable)
        import fitz
        
        doc = fitz.open(pdf_path)
        text_content = []
        
        for page_num in range(min(max_pages, len(doc))):
            page = doc.load_page(page_num)
            text = page.get_text()
            if text.strip():
                text_content.append(f"--- Page {page_num + 1} ---\n{text}")
        
        doc.close()
        
        full_text = "\n\n".join(text_content)
        print(f"DEBUG: Extracted {len(full_text)} characters of text from PDF", file=sys.stderr)
        return full_text
        
    except ImportError:
        try:
            # Fallback to pdfplumber
            import pdfplumber
            
            text_content = []
            with pdfplumber.open(pdf_path) as pdf:
                for i, page in enumerate(pdf.pages[:max_pages]):
                    text = page.extract_text()
                    if text and text.strip():
                        text_content.append(f"--- Page {i + 1} ---\n{text}")
            
            full_text = "\n\n".join(text_content)
            print(f"DEBUG: Extracted {len(full_text)} characters using pdfplumber", file=sys.stderr)
            return full_text
            
        except ImportError:
            print("DEBUG: No PDF text extraction libraries available", file=sys.stderr)
            return ""
            
    except Exception as e:
        print(f"DEBUG: Error extracting text from PDF: {e}", file=sys.stderr)
        return ""

def main():
    """Main function"""
    try:
        parser = argparse.ArgumentParser(description='AI Chatbot Bridge with Fallback')
        parser.add_argument('--message', required=True, help='User message')
        parser.add_argument('--model', default=DEFAULT_MODEL, help='AI model to use')
        parser.add_argument('--temperature', type=float, default=0.7, help='Response temperature')
        parser.add_argument('--user-id', help='User ID for authentication')
        parser.add_argument('--profile-id', help='Profile ID for personalization')
        parser.add_argument('--user-context', help='Secure user context from server')
        parser.add_argument('--conversation-history', help='Previous conversation for context')
        parser.add_argument('--file-attachment', help='Path to file attachment for AI analysis')
        parser.add_argument('--website-language', help='Website language from URL locale')
        
        args = parser.parse_args()
        print(f"DEBUG: Received args: {vars(args)}", file=sys.stderr)
        
        # Validate file attachment if provided
        file_attachment = getattr(args, 'file_attachment', '') or ''
        if file_attachment:
            print(f"DEBUG: File attachment provided: '{file_attachment}'", file=sys.stderr)
            if not file_attachment.strip():
                print(f"DEBUG: File attachment is empty string", file=sys.stderr)
                file_attachment = ''
        else:
            print(f"DEBUG: No file attachment provided", file=sys.stderr)
        
        # Create system prompt with context
        user_context = getattr(args, 'user_context', '') or ''
        conversation_history = getattr(args, 'conversation_history', '') or ''
        user_id = getattr(args, 'user_id', '') or ''
        # Get website language from args
        website_language = getattr(args, 'website_language', None)
        system_prompt = create_system_prompt(user_context, conversation_history, user_id, args.message, website_language)
        
        # Call AI with fallback
        result = call_ai_with_fallback(args.message, system_prompt, args.model, args.temperature, file_attachment)
        
    # Language is enforced via system prompt only; no translation step.
        
        # Check for profile updates (now in HTML comment format)
        if result.get('status') == 'success' and '<!--PROFILE_UPDATE_SUGGESTION:' in result.get('response', ''):
            result['profile_update_detected'] = True
            result['note'] = 'AI suggested profile updates'
        
        # Output result
        print(json.dumps(result, ensure_ascii=True))
        
    except Exception as e:
        print(f"ERROR in main(): {str(e)}", file=sys.stderr)
        error_result = {
            "response": "I'm sorry, but an error occurred while processing your request. Please try again.",
            "error": str(e),
            "status": "error"
        }
        print(json.dumps(error_result, ensure_ascii=True))
        sys.exit(1)

if __name__ == "__main__":
    main()
