# Chatbot Integration Documentation

## Overview

This document explains the chatbot integration in the AI DiagMe application. The chatbot is designed to be easily modifiable and testable, with a clean separation between the frontend React component and the backend Python AI processing.

## Architecture

```
Frontend (React)     API Route (Next.js)     Python Bridge     AI Model
┌─────────────────┐  ┌─────────────────┐   ┌─────────────────┐  ┌─────────┐
│ ChatbotPopup    │──▶│ /api/chatbot    │──▶│ chatbot_bridge  │──▶│ GPT-4o  │
│ Component       │   │ route.ts        │   │ .py             │   │         │
└─────────────────┘  └─────────────────┘   └─────────────────┘  └─────────┐
```

## Components

### 1. Frontend Component
**File**: `components/chatbot/chatbot-popup.tsx`

**Features**:
- Floating action button to open/close chatbot
- Popup chat interface with message history
- Real-time typing and loading indicators
- Responsive design with Tailwind CSS
- Easy to integrate into any page

**Usage**:
```tsx
import { ChatbotPopup } from '@/components/chatbot/chatbot-popup';

export default function YourPage() {
  return (
    <div>
      {/* Your page content */}
      <ChatbotPopup />
    </div>
  );
}
```

### 2. API Route
**File**: `app/api/chatbot/route.ts`

**Features**:
- NextAuth authentication
- Python process management via conda
- Error handling and logging
- Configurable AI models

**Endpoints**:
- `POST /api/chatbot` - Send message and get AI response
- `GET /api/chatbot` - Get chatbot status and configuration

### 3. Python Bridge
**File**: `python/chatbot_bridge.py`

**Features**:
- Command-line interface for easy integration
- Database integration for user profiles
- Multiple AI model support
- JSON output for consistent API responses
- Fallback responses for testing

## Configuration

### AI Model Settings

**Current Default**: `openai/gpt-4o` (for testing)

**Available Models**:
- `openai/gpt-4o` - Primary model (recommended)
- `openai/gpt-4o-mini` - Faster/cheaper alternative
- `anthropic/claude-3.5-sonnet` - Alternative model
- `anthropic/claude-3-opus` - Alternative model
- `anthropic/claude-3-haiku` - Alternative model

### Environment Setup

**Required Conda Environment**: `data-discovery`

**Required Python Packages**:
- `requests` - HTTP client
- `pandas` - Data processing
- `sqlalchemy` - Database ORM
- `psycopg2-binary` - PostgreSQL adapter
- `python-dotenv` - Environment variables

**Required Environment Variables**:
- `OPEN_ROUTER_API` - OpenRouter API key
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` - Database config

## Testing

### Test the Python Bridge Directly

```bash
# Activate conda environment and test
conda run -n data-discovery python python/chatbot_bridge.py --message "Hello test"
```

### Test via API (when app is running)

```bash
# Test via curl (replace with actual auth token)
curl -X POST http://localhost:3000/api/chatbot \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"message": "Hello from API test"}'
```

### Test the React Component

1. Add `<ChatbotPopup />` to any page
2. Start the development server: `pnpm dev`
3. Click the floating chat button
4. Send a test message

## Customization Guide

### Changing the AI Model

**In API Route** (`app/api/chatbot/route.ts`):
```typescript
const DEFAULT_MODEL = 'openai/gpt-4o-mini'; // Change this line
```

**In Python Bridge** (`python/chatbot_bridge.py`):
```python
parser.add_argument('--model', default='openai/gpt-4o-mini', help='AI model to use')
```

### Customizing the UI

**Colors and Styling**: Modify the Tailwind classes in `chatbot-popup.tsx`
**Positioning**: Change the `fixed bottom-4 right-4` classes
**Size**: Modify the `w-96 h-[500px]` dimensions
**Animation**: Adjust transition classes and durations

### Adding New Features

**User Profiles**: 
- Modify the `ChatbotRequest` interface to include profile selection
- Update the Python bridge to load and use profile data
- Add profile selection UI to the React component

**Message History**:
- Add localStorage to persist chat history
- Implement session management
- Add clear history functionality

**File Upload**:
- Add file input component
- Extend API to handle file uploads
- Integrate with existing PDF processing

## Troubleshooting

### Common Issues

1. **Conda Environment Not Found**
   ```bash
   conda env list  # Check available environments
   conda create -n data-discovery python=3.11  # Create if missing
   ```

2. **Python Packages Missing**
   ```bash
   conda activate data-discovery
   pip install requests pandas sqlalchemy psycopg2-binary python-dotenv
   ```

3. **API Payment Issues**
   - The system includes fallback mock responses for testing
   - Check environment variables for API keys
   - Verify OpenRouter account credits

4. **Database Connection Issues**
   - Verify PostgreSQL is running
   - Check database credentials in environment variables
   - Test connection manually

### Development Tips

1. **Debug Mode**: Set `NODE_ENV=development` for detailed error messages
2. **Logging**: Check browser console and server logs for errors
3. **Mock Mode**: Remove API keys to test with mock responses
4. **Hot Reload**: The React component supports hot reload for rapid development

## Production Considerations

1. **API Rate Limiting**: Implement rate limiting for the chatbot endpoint
2. **Error Monitoring**: Add error tracking (e.g., Sentry)
3. **Performance**: Consider caching frequently asked questions
4. **Security**: Validate and sanitize all user inputs
5. **Scaling**: Consider using a dedicated AI service or caching layer

## Future Enhancements

1. **Voice Input**: Add speech-to-text functionality
2. **Rich Responses**: Support for images, charts, and interactive elements
3. **Context Awareness**: Remember conversation context across sessions
4. **Analytics**: Track usage patterns and popular queries
5. **Multilingual**: Support multiple languages based on user preferences
