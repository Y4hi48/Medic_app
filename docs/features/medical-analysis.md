# Medical Analysis System Documentation

AI DiagMe provides comprehensive AI-powered medical analysis for both humans and animals, utilizing advanced AI models to process symptoms, medical history, and document uploads to generate detailed diagnostic insights.

## Human Medical Analysis

### Analysis Workflow (`/api/survey/traitment`)

The human medical analysis system processes comprehensive health questionnaires and optional document uploads:

#### Data Collection Process

1. **Personal Information**: Basic demographics and contact details
2. **Physical Characteristics**: Age, gender, weight, height with unit preferences
3. **Lifestyle Factors**: Alcohol consumption, smoking habits, physical activity
4. **Medical History**: Previous conditions, allergies, current medications
5. **Current Symptoms**: Detailed symptom description and analysis
6. **Family History**: Hereditary conditions and genetic predispositions
7. **Document Upload**: Optional medical documents, test results, or images

#### Comprehensive Data Structure

```typescript
interface HumanSurveyData {
  survey_id: string;
  email?: string;
  age?: string;
  sexe?: string; // Gender
  poids?: string; // Weight
  taille?: string; // Height
  unit_poids?: string; // Weight unit (kg/lbs)
  unit_taille?: string; // Height unit (cm/ft)
  alcool?: string; // Alcohol consumption
  allergie?: string; // Allergies
  fume?: string; // Smoking habits
  physique?: string; // Physical activity
  regime?: string; // Diet information
  antecedents_medicaux?: string; // Medical history
  medicament_en_cours?: string; // Current medications
  symptomes_actuels?: string; // Current symptoms
  antecedents_familiaux?: string; // Family history
  raison?: string; // Reason for consultation
  lang?: string; // Preferred language
  skipEmails?: boolean; // Email preference
  server?: string; // Server configuration
}
```

### AI Processing Pipeline

#### Multi-Provider AI System

The system supports multiple AI providers with intelligent fallback:

1. **OpenRouter Models**: Primary AI provider with 50+ model options

   - Anthropic Claude models for medical reasoning
   - OpenAI GPT models for comprehensive analysis
   - Meta Llama models for specialized medical tasks
   - Automatic model ranking and failover

2. **Google Gemini**: Advanced document and image analysis

   - PDF medical document processing
   - Medical image interpretation
   - Multi-modal analysis capabilities

3. **Anthropic Claude**: Specialized medical reasoning
   - Complex symptom analysis
   - Drug interaction checking
   - Differential diagnosis generation

#### Processing Stages

```python
# Python script execution flow
1. Data Validation and Sanitization
2. Medical Document Processing (if uploaded)
3. AI Model Selection and Configuration
4. Prompt Template Assembly
5. AI Analysis Request
6. Response Processing and Validation
7. Report Generation
8. Database Storage
9. Email Notification
```

### Document Processing

#### PDF Analysis Capabilities

- **Medical Reports**: Lab results, imaging reports, doctor notes
- **Test Results**: Blood work, urine analysis, imaging studies
- **Prescription Records**: Medication lists and dosage information
- **Medical Images**: X-rays, MRIs, CT scans (converted to images)

#### File Processing Pipeline

```typescript
// PDF upload and processing
1. Secure File Upload (/api/pdf/uploadSingleFile)
2. File Validation and Security Scanning
3. PDF to Image Conversion (pdf_to_images.py)
4. OCR Text Extraction
5. Medical Content Recognition
6. AI Analysis Integration
7. Structured Data Extraction
8. Report Integration
```

> **📋 Note**: PDF processing requires poppler-utils to be installed on the server. See [PDF Processing System](../technical/pdf-processing.md) for detailed setup instructions and troubleshooting.

## Veterinary Analysis System

### Animal Medical Analysis (`/api/animal-survey/traitment`)

Specialized diagnostic system for animals with species-specific considerations:

#### Animal-Specific Data Collection

```typescript
interface AnimalSurveyData {
  survey_id: string;
  email?: string;
  animal?: string; // Species (dog, cat, etc.)
  race?: string; // Breed information
  reason?: string; // Reason for consultation
  sex?: string; // Animal gender
  age?: number; // Animal age
  weight?: number; // Animal weight
  unit_weight?: string; // Weight unit
  lifestyle?: string; // Indoor/outdoor, activity level
  activity?: string; // Exercise and activity patterns
  diet?: string; // Feeding habits and diet type
  medicalHistory?: string; // Previous veterinary care
  medications?: string; // Current treatments
  symptoms?: string; // Observed symptoms
  allergies?: string; // Known allergies
  lang?: string; // Preferred language
}
```

#### Veterinary AI Processing

- **Species-Specific Analysis**: Tailored prompts for different animals
- **Breed Considerations**: Genetic predispositions and common conditions
- **Age-Appropriate Assessment**: Life stage specific health concerns
- **Behavioral Analysis**: Symptom interpretation based on animal behavior

### Processing Architecture

#### Background Processing System

Both human and animal analyses use a sophisticated background processing system:

```typescript
// Processing registry to prevent duplicates
export const processingRegistry = new Set<string>();

// Background processing workflow
1. Initial Survey Validation
2. Payment Verification
3. Background Job Scheduling
4. AI Provider Selection
5. Document Processing (if applicable)
6. AI Analysis Execution
7. Result Processing and Storage
8. Email Notification
9. Cleanup and Logging
```

#### Real-time Status Updates

- **WebSocket Integration**: Live processing status updates
- **Progress Tracking**: Multi-stage progress indication
- **Error Handling**: Graceful error recovery and user notification
- **Retry Mechanisms**: Automatic retry for transient failures

## AI Model Configuration

### Dynamic Model Selection

The system intelligently selects AI models based on:

#### Selection Criteria

- **Analysis Type**: Human vs. animal analysis
- **Document Type**: PDF, image, or text-only analysis
- **Language Requirements**: Multi-language model support
- **Performance Metrics**: Model success rates and response times
- **Cost Optimization**: Balance between accuracy and cost

#### Fallback Hierarchy

```typescript
// Model selection priority
1. Primary Model (highest accuracy)
2. Secondary Model (balanced performance/cost)
3. Fallback Model (reliability focused)
4. Emergency Model (always available)

// Automatic failover triggers
- API rate limits exceeded
- Model temporarily unavailable
- Response quality below threshold
- Timeout or connection errors
```

### Prompt Management System

#### Dynamic Prompt Assembly

- **Base Templates**: Core medical analysis prompts
- **Language Variants**: Localized prompts for each supported language
- **Contextual Variables**: Dynamic content based on user data
- **Medical Specialization**: Specific prompts for different medical domains

#### Prompt Structure Example

```python
# Medical analysis prompt template
medical_prompt = f"""
You are an experienced medical AI assistant specializing in {analysis_type}.

Patient Information:
- Age: {age}
- Gender: {gender}
- Current Symptoms: {symptoms}
- Medical History: {medical_history}
- Current Medications: {medications}

Analysis Requirements:
1. Symptom Assessment
2. Potential Differential Diagnoses
3. Recommended Next Steps
4. Risk Factors
5. Lifestyle Recommendations

Please provide a comprehensive analysis while emphasizing that this is preliminary guidance and professional medical consultation is recommended.
"""
```

## Analysis Results and Reporting

### Result Processing

The system generates comprehensive medical reports including:

#### Report Components

1. **Executive Summary**: Key findings and recommendations
2. **Symptom Analysis**: Detailed symptom interpretation
3. **Potential Conditions**: Differential diagnosis considerations
4. **Risk Assessment**: Health risk factors identified
5. **Recommendations**: Lifestyle and medical recommendations
6. **Next Steps**: Suggested follow-up actions
7. **Disclaimers**: Medical and legal disclaimers

#### Multi-format Output

- **PDF Reports**: Professionally formatted medical reports
- **HTML Reports**: Web-viewable analysis results
- **Email Summaries**: Condensed findings via email
- **Mobile-Optimized**: Responsive design for mobile viewing

### Quality Assurance

#### Analysis Validation

- **Response Completeness**: Ensure all analysis components are present
- **Medical Accuracy**: Validate against medical knowledge bases
- **Language Quality**: Grammar and clarity verification
- **Safety Checks**: Flag potentially dangerous recommendations

#### Performance Monitoring

- **Analysis Success Rates**: Track completion percentages
- **User Satisfaction**: Feedback collection and analysis
- **Response Times**: Monitor processing performance
- **Error Tracking**: Comprehensive error logging and analysis

## Integration Features

### Email Integration

- **Analysis Completion Notifications**: Immediate delivery of results
- **Follow-up Communications**: Scheduled health check-ins
- **Educational Content**: Relevant health information delivery
- **Feedback Requests**: User satisfaction surveys

### Payment Integration

- **Secure Payment Processing**: Stripe integration for analysis fees
- **Multi-currency Support**: Global payment acceptance
- **Subscription Options**: Recurring analysis packages
- **Refund Processing**: Automated refund handling

### Database Integration

- **Comprehensive Logging**: All analysis activities tracked
- **User History**: Complete analysis history per user
- **Performance Metrics**: System performance data collection
- **Audit Trails**: Complete activity logging for compliance

This medical analysis system provides comprehensive, AI-powered diagnostic assistance with robust processing capabilities, multi-provider AI integration, and professional-grade reporting for both human and veterinary medical applications.
