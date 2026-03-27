# Chatbot Integration Documentation

## Overview

The AI DiagMe chatbot is integrated as a popup component that can be easily added to any page in the application. It provides a secure, personalized health assistant experience using various AI models.

## Architecture

### Components

1. **`/python/chatbot_bridge.py`** - Python bridge script that handles AI model communication
2. **`/app/api/chatbot/route.ts`** - Next.js API endpoint for chatbot communication
3. **`/hooks/use-chatbot.tsx`** - React hook for managing chatbot state
4. **`/components/chatbot-popup.tsx`** - Main chatbot UI component
5. **`/components/ui/scroll-area.tsx`** - UI component for scrollable areas

### Dependencies

#### Python Environment
- **Conda Environment**: `data-discovery`
- **Required Packages**:
  - `streamlit` (1.47.0)
  - `requests` (2.32.4)
  - `pandas` (2.3.1)
  - `psycopg2-binary` (2.9.10)
  - `sqlalchemy` (2.0.41)
  - `python-dotenv` (1.1.1)
  - `openai` (1.97.0)

#### Node.js Dependencies
All required dependencies are already in `package.json`.

## Usage

### Basic Integration

To add the chatbot to any page:

```tsx
import { ChatbotPopup } from '@/components/chatbot-popup';

export default function YourPage() {
  return (
    <div>
      {/* Your page content */}
      
      {/* Add chatbot popup */}
      <ChatbotPopup />
    </div>
  );
}
```

### Configuration Options

```tsx
<ChatbotPopup 
  position="bottom-right"  // bottom-right | bottom-left | top-right | top-left
  className="custom-class" // Additional CSS classes
/>
```

### Using the Hook Directly

For custom implementations:

```tsx
import { useChatbot } from '@/hooks/use-chatbot';

function CustomChatbot() {
  const {
    messages,
    isLoading,
    error,
    config,
    sendMessage,
    updateConfig,
    clearMessages,
    clearError
  } = useChatbot();

  // Custom implementation here
}
```

## API Endpoints

### POST /api/chatbot

Send a message to the chatbot.

**Request Body:**
```json
{
  "message": "Hello, I have a question about my health",
  "model": "anthropic/claude-3.5-sonnet",
  "temperature": 0.7,
  "profileId": "optional-profile-id"
}
```

**Response:**
```json
{
  "response": "AI response text",
  "profileInfo": {
    "id": "profile-id",
    "displayName": "User Name"
  }
}
```

### GET /api/chatbot

Get chatbot status and configuration.

**Response:**
```json
{
  "status": "ready",
  "userId": "user-id",
  "availableModels": [...],
  "defaultModel": "anthropic/claude-3.5-sonnet",
  "defaultTemperature": 0.7
}
```

## Environment Variables

Add these to your `.env.local` file:

```env
# OpenRouter API for AI models
OPEN_ROUTER_API=your_openrouter_api_key

# Database configuration (if using profile personalization)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=your_database_name
DB_USER=your_db_user
DB_PASSWORD=your_db_password
```

## Features

### Current Features
- ✅ Secure authentication via NextAuth
- ✅ Multiple AI models (Claude, GPT-4o)
- ✅ Adjustable response temperature
- ✅ Message history management
- ✅ Error handling and recovery
- ✅ Responsive design
- ✅ Profile-based personalization (when profile ID provided)
- ✅ Floating popup interface
- ✅ Settings panel for configuration
- ✅ Chat history clearing

### Future Enhancements
- [ ] Voice input/output
- [ ] File upload support
- [ ] Integration with user medical profiles
- [ ] Chat export functionality
- [ ] Multi-language support
- [ ] Conversation templates
- [ ] Admin monitoring dashboard

## Customization

### Styling

The component uses Tailwind CSS classes and can be customized by:

1. **Modifying the component directly** in `/components/chatbot-popup.tsx`
2. **Adding custom CSS classes** via the `className` prop
3. **Updating Tailwind configuration** for global style changes

### Behavior

#### Adding New AI Models

1. Update the available models in `/app/api/chatbot/route.ts`:
```typescript
availableModels: [
  'anthropic/claude-3.5-sonnet',
  'your-new-model',
  // ...
]
```

2. Update the model selection in `/components/chatbot-popup.tsx`:
```tsx
<SelectItem value="your-new-model">Your New Model</SelectItem>
```

#### Customizing System Prompts

Modify the `build_system_context` function in `/python/chatbot_bridge.py`:

```python
def build_system_context(profile_data):
    context_parts = [
        "Your custom system prompt here...",
        # ...
    ]
```

## Troubleshooting

### Common Issues

1. **Conda Environment Not Found**
   - Ensure conda is in PATH: `conda --version`
   - Activate environment: `conda activate data-discovery`
   - Check packages: `conda list`

2. **Python Script Errors**
   - Check logs in browser console
   - Verify environment variables are set
   - Test script manually: `python python/chatbot_bridge.py --message "test"`

3. **API Connection Issues**
   - Verify OpenRouter API key is valid
   - Check network connectivity
   - Review API rate limits

4. **Database Connection Issues**
   - Verify database credentials
   - Check database server is running
   - Test connection manually

### Development Testing

1. **Test the Python bridge directly:**
```bash
conda activate data-discovery
cd python
python chatbot_bridge.py --message "Hello" --model "anthropic/claude-3.5-sonnet"
```

2. **Test the API endpoint:**
```bash
curl -X POST http://localhost:3000/api/chatbot \
  -H "Content-Type: application/json" \
  -d '{"message":"Hello"}'
```

3. **Test the component:**
- Navigate to `/[lang]/health-chatbot`
- Click the chat button
- Send test messages

## Security Considerations

- All API calls require user authentication
- User data is not stored in chat history
- Profile data access is restricted to authenticated users
- API keys are server-side only
- No sensitive data is logged in production

## Performance Optimization

- Component lazy loading for better initial page load
- Debounced API calls to prevent spam
- Message history limits to prevent memory issues
- Efficient re-renders with React hooks
- Conda environment reuse for faster Python execution

## Deployment Notes

1. Ensure conda environment is available on production server
2. Set all required environment variables
3. Test Python script execution permissions
4. Monitor API rate limits and costs
5. Set up logging for production debugging

## Contributing

When modifying the chatbot:

1. Update this documentation
2. Test all features thoroughly
3. Check both development and production environments
4. Validate security implications
5. Update type definitions if needed

For questions or issues, refer to the project's main README.md or contact the development team.
