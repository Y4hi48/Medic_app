# External API Documentation

This document describes the external API endpoint for processing medical surveys.

## Authentication

The external API uses a simple API key authentication system. Include your API key in the request headers:

```
X-API-Key: your-api-key-here
```

Or using Authorization header:

```
Authorization: Bearer your-api-key-here
```

## Environment Setup

Add the following environment variable to your `.env` file:

```bash
EXTERNAL_API_KEY="your-secure-api-key-here"
```

## Endpoints

### POST /api/external/survey/process

Process a medical survey with PDF file and patient profile data. Returns JSON analysis results only (no HTML/PDF generation).

#### Request

**Content-Type:** `multipart/form-data`

**Form Fields:**

- `file` (required): PDF file containing medical documents
- `profile` (required): JSON string containing patient profile data

**Profile Data Structure:**

```json
{
  "age": "35",
  "sexe": "male",
  "poids": "75",
  "taille": "180",
  "alcool": "Occasional",
  "allergie": "None",
  "fume": "No",
  "physique": "Moderate",
  "regime": "Balanced",
  "antecedents_medicaux": "Hypertension",
  "medicament_en_cours": "Lisinopril 10mg daily",
  "symptomes_actuels": "Persistent headache and fatigue",
  "histoire_familiale": "Father had diabetes",
  "password": "optional-pdf-password",
  "nomprenom": "John Doe",
  "raison": "Routine checkup",
  "lang": "fr",
  "server": "EU"
}
```

**Required Fields:**

- `age`, `sexe`, `poids`, `taille`, `alcool`, `allergie`, `fume`, `physique`, `regime`
- `antecedents_medicaux`, `medicament_en_cours`, `symptomes_actuels`, `histoire_familiale`
- `nomprenom`, `raison`

**Optional Fields:**

- `password`: PDF password if the file is encrypted
- `lang`: Language code (default: "fr")
- `server`: Server configuration (default: "EU")

#### Response

**Success (200):**

```json
{
  "metadata": {
    "analysis_id": "uuid",
    "date": "2024-01-01T12:00:00Z",
    "language": "fr"
  },
  "patient_profile": {
    "reason": "Routine checkup",
    "sex": "male",
    "age": "35",
    "height": "180",
    "weight": "75"
  },
  "analysis_results": [
    {
      "marker": "Glucose",
      "definition": "Blood sugar level",
      "result": "95 mg/dL",
      "reference_values": "70-100 mg/dL",
      "interpretation": {
        "status": "normal",
        "explanation": "Normal blood glucose level"
      }
    }
  ],
  "synthesis": [
    {
      "title": "Overall Health",
      "description": "Patient shows good overall health",
      "status": "normal"
    }
  ],
  "wellness_advice": [
    {
      "title": "Diet Recommendations",
      "content": "Maintain balanced diet with regular exercise"
    }
  ],
  "action_plan": [
    {
      "priority": "medium",
      "action": "Schedule follow-up",
      "details": "Return in 6 months for routine checkup",
      "health_objectives": "Maintain current health status"
    }
  ],
  "doctor_questions": [
    {
      "category": "General Health",
      "question": "Any changes in symptoms since last visit?"
    }
  ]
}
```

**Error Responses:**

**401 Unauthorized:**

```json
{
  "error": "Unauthorized - Invalid API key"
}
```

**400 Bad Request:**

```json
{
  "error": "PDF file is required"
}
```

```json
{
  "error": "Missing required field: age"
}
```

**500 Internal Server Error:**

```json
{
  "error": "Failed to process analysis"
}
```

## Example Usage

### cURL

```bash
curl -X POST \
  -H "X-API-Key: your-api-key-here" \
  -F "file=@medical_report.pdf" \
  -F 'profile={"age":"35","sexe":"male","poids":"75","taille":"180","alcool":"Occasional","allergie":"None","fume":"No","physique":"Moderate","regime":"Balanced","antecedents_medicaux":"Hypertension","medicament_en_cours":"Lisinopril 10mg daily","symptomes_actuels":"Persistent headache and fatigue","histoire_familiale":"Father had diabetes","nomprenom":"John Doe","raison":"Routine checkup","lang":"fr"}' \
  https://your-domain.com/api/external/survey/process
```

### JavaScript/Fetch

```javascript
const formData = new FormData();
formData.append("file", pdfFile);
formData.append("profile", JSON.stringify(profileData));

const response = await fetch("/api/external/survey/process", {
  method: "POST",
  headers: {
    "X-API-Key": "your-api-key-here",
  },
  body: formData,
});

const result = await response.json();
```

## Notes

- The API processes files in temporary directories and automatically cleans up after processing
- All processing is done using the same AI models and prompts as the web interface
- The response format matches the internal analysis structure
- No HTML or PDF generation is performed - only JSON results are returned
- Files are processed asynchronously and results are returned when complete
