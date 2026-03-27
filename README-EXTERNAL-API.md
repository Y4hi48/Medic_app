# External API Setup

This document explains how to set up and use the external API for processing medical surveys.

## Setup

### 1. Environment Configuration

Add the following environment variable to your `.env` file:

```bash
EXTERNAL_API_KEY="your-secure-api-key-here"
```

**Important:** Choose a strong, secure API key. This key will be used by your external services to authenticate with the API.

### 2. API Endpoint

The external API endpoint is available at:

```
POST /api/external/survey/process
```

### 3. Authentication

Include your API key in the request headers:

```
X-API-Key: your-api-key-here
```

Or using Authorization header:

```
Authorization: Bearer your-api-key-here
```

## Usage

### Request Format

**Content-Type:** `multipart/form-data`

**Form Fields:**

- `file` (required): PDF file containing medical documents
- `profile` (required): JSON string containing patient profile data

### Profile Data Structure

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

### Response

The API returns JSON analysis results in the same format as the web interface, but without HTML or PDF generation.

## Testing

### Using the Test Script

1. Install dependencies:

```bash
pnpm add form-data
```

2. Set your API key:

```bash
export EXTERNAL_API_KEY="your-api-key-here"
```

3. Run the test:

```bash
node test-external-api.js
```

### Using cURL

```bash
curl -X POST \
  -H "X-API-Key: your-api-key-here" \
  -F "file=@medical_report.pdf" \
  -F 'profile={"age":"35","sexe":"male","poids":"75","taille":"180","alcool":"Occasional","allergie":"None","fume":"No","physique":"Moderate","regime":"Balanced","antecedents_medicaux":"Hypertension","medicament_en_cours":"Lisinopril 10mg daily","symptomes_actuels":"Persistent headache and fatigue","histoire_familiale":"Father had diabetes","nomprenom":"John Doe","raison":"Routine checkup","lang":"fr"}' \
  http://localhost:3000/api/external/survey/process
```

## Implementation Details

### Files Created/Modified

1. **`lib/utils/api-key.ts`** - API key validation utilities
2. **`python/openrouterPDFSurveyAPI.py`** - Modified Python script for JSON-only output
3. **`app/api/external/survey/process/route.ts`** - External API endpoint
4. **`docs/api/external-api.md`** - Detailed API documentation
5. **`test-external-api.js`** - Test script

### Key Features

- **Simple Authentication**: Single API key for all external services
- **JSON Only**: Returns analysis results in JSON format (no HTML/PDF generation)
- **File Cleanup**: Automatically cleans up temporary files after processing
- **Error Handling**: Comprehensive error handling and logging
- **Same AI Pipeline**: Uses the same AI models and prompts as the web interface

### Security Considerations

- API key is validated on every request
- Files are processed in temporary directories
- Automatic cleanup prevents file accumulation
- Input validation for all profile data
- Logging for audit trail

## Troubleshooting

### Common Issues

1. **401 Unauthorized**: Check that your API key is correct and the `EXTERNAL_API_KEY` environment variable is set
2. **400 Bad Request**: Verify that all required profile fields are provided
3. **500 Internal Server Error**: Check server logs for detailed error information

### Logs

External API requests are logged to:

- `logs/external-api-combined.log` - All requests
- `logs/external-api-error.log` - Error logs only

### Python Script Logs

The Python processing script logs to:

- `logs/openrouterpdfsurveyapi.log`

## Integration Examples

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

### Python/Requests

```python
import requests

files = {
    'file': open('medical_report.pdf', 'rb'),
    'profile': (None, json.dumps(profile_data))
}

headers = {
    'X-API-Key': 'your-api-key-here'
}

response = requests.post(
    'http://localhost:3000/api/external/survey/process',
    files=files,
    headers=headers
)

result = response.json()
```
