# AI DiagMe Chatbot Enhancement Documentation

## Overview
The AI DiagMe health assistant chatbot has been enhanced with advanced search capabilities, hyperlink integration, and personalized medical advice based on user health profiles.

## New Features Implemented

### 1. Internet Search Integration
- **Web Search Engine**: Uses DuckDuckGo (ddgs) for real-time medical information search
- **Trusted Sources**: Prioritizes medical websites like Mayo Clinic, WebMD, Healthline, NIH, CDC, WHO
- **Automatic Enhancement**: AI responses are automatically enhanced with relevant search results
- **Medical Term Detection**: Identifies medical/technical terms for additional information lookup

### 2. Hyperlink and Tooltip System
- **Medical Term Links**: Technical terms in responses become clickable hyperlinks
- **Hover Tooltips**: Mouse hover displays additional information and source details
- **Source Validation**: Displays trusted medical source indicators
- **External Links**: Direct links to reputable medical websites for further reading

### 3. Enhanced Personalized Advice
- **Profile-Aware Responses**: Uses age, weight, medical history, medications, lifestyle factors
- **Specific Recommendations**: Provides targeted advice rather than generic suggestions
- **Research-Backed**: Includes current medical research in recommendations
- **Context Integration**: Considers user's complete health profile when interpreting symptoms

### 4. Model Update
- **Gemini 2.5 Flash Lite**: Updated to the latest `google/gemini-2.5-flash-lite` model
- **Enhanced Capabilities**: Improved reasoning and medical knowledge understanding
- **Search Integration**: Model instructed to utilize search results in responses

## Technical Implementation

### Backend Components

#### 1. Search Utilities (`python/search_utils.py`)
```python
class MedicalSearchEngine:
    - search_medical_terms(): Searches for medical information
    - detect_medical_terms(): Identifies medical terms in text
    - enhance_response_with_search(): Integrates search results
    - get_page_content(): Extracts webpage content
```

#### 2. Enhanced Python Bridge (`python/chatbot_bridge.py`)
- Integrated search functionality into AI pipeline
- Enhanced system prompt with search instructions
- Added search result processing and formatting
- Updated model to Gemini 2.5 Flash Lite

#### 3. API Route Updates (`app/api/chatbot/route.ts`)
- Extended ChatbotResponse interface for search data
- Added search results, hyperlinks, and medical terms fields
- Enhanced error handling for search failures

### Frontend Components

#### 1. Medical Tooltip Component (`components/ui/medical-tooltip.tsx`)
```typescript
<MedicalTermLink
  term="hypertension"
  url="https://mayoclinic.org/..."
  title="High Blood Pressure Guide"
  description="Medical information about..."
/>
```

#### 2. Enhanced Chatbot Popup (`components/chatbot/chatbot-popup.tsx`)
- Updated message processing for hyperlinks
- Added search results display
- Enhanced message interface with search data
- Improved tooltip integration

### System Prompt Enhancements

#### Personalized Advice Protocol
```
• Deliver personalized, research-backed advice anchored to user's health profile
• Use specific recommendations: "increase omega-3 intake given your high triglyceride levels"
• Consider age, weight, medical history, medications, lifestyle factors
• Provide research-backed suggestions with current medical knowledge
```

#### Search Integration
```
• Access current medical information through web searches
• Provide links to reputable medical sources
• Indicate when information comes from searches vs. training data
• Use descriptive link text and brief source descriptions
```

## Usage Examples

### 1. Basic Medical Query
**User**: "What is hypertension?"
**Response**: 
- Explanation with hyperlinked medical terms
- Tooltip on hover showing Mayo Clinic information
- Related medical sources section with trusted links

### 2. Personalized Advice
**User**: "I have high blood pressure, what should I do?"
**AI Response** (considers user profile):
- "At your age of 45 and given your current exercise frequency of 1-2 times/week..."
- "Considering your stress level of 7/10, stress management techniques would be particularly beneficial..."
- Provides specific, actionable recommendations based on profile

### 3. Search-Enhanced Information
- Automatic detection of medical terms like "arrhythmia", "diabetes", "hypertension"
- Real-time search for current medical information
- Integration of search results into conversational responses
- Hyperlinks to trusted medical sources

## Configuration

### Environment Variables
```bash
OPEN_ROUTER_API=your_openrouter_key
OPENAI_API_KEY=your_openai_key  # Fallback
```

### Model Configuration
```typescript
DEFAULT_MODEL = "google/gemini-2.5-flash-lite"
```

### Trusted Medical Sources
- mayoclinic.org
- webmd.com
- healthline.com
- medicalnewstoday.com
- nih.gov
- cdc.gov
- who.int
- medlineplus.gov
- cleveland.org

## Medical Disclaimer
The chatbot maintains strong medical disclaimers:
- No diagnosis or treatment recommendations
- No medication advice
- Always redirects to healthcare professionals
- Educational information only
- Clear boundaries on medical advice

## Testing and Validation

### Manual Testing
1. Test search functionality with medical terms
2. Verify hyperlink generation and tooltips
3. Validate personalized advice based on profiles
4. Check medical disclaimer compliance

### Error Handling
- Search failures gracefully degrade to standard responses
- API fallback from OpenRouter to OpenAI
- User profile data validation
- Network timeout handling

## Performance Considerations

### Caching
- Search results cached to reduce API calls
- Webpage content cached for repeated access
- Session-based conversation memory

### Rate Limiting
- Controlled search frequency per session
- Limited medical term searches to prevent overload
- Timeout configurations for search requests

## Future Enhancements

### Planned Features
1. Advanced medical term recognition using NLP
2. Specialized medical databases integration
3. Multi-language medical term translation
4. Enhanced analytics on search patterns
5. Medical image analysis integration

### Scalability
- Redis caching for production
- Database storage for search analytics
- CDN integration for faster content delivery
- Load balancing for high-traffic scenarios

## Security and Privacy

### Data Protection
- No storage of personal medical searches
- Encrypted API communications
- User data anonymization in logs
- GDPR compliance for EU users

### Content Validation
- Trusted source verification
- Medical content accuracy checks
- Automatic flagging of suspicious links
- Regular source reliability audits

## Maintenance

### Regular Updates
- Monthly trusted source list review
- Search algorithm improvements
- Model updates and testing
- Performance monitoring and optimization

### Monitoring
- Search success rates
- Response quality metrics
- User engagement with hyperlinks
- Error rate tracking
