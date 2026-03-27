# Multilingual Welcome Messages Documentation

## Overview
The AI DiagMe chatbot now supports multilingual welcome messages that automatically adapt to the user's selected page language.

## Supported Languages

### Available Locales
- **French (fr-fr)**: "Bonjour ! Je suis votre assistant santé AI DiagMe..."
- **English (en-us/en-gb)**: "Hello! I'm your AI DiagMe health assistant..."
- **Spanish (es-es)**: "¡Hola! Soy tu asistente de salud AI DiagMe..."
- **Italian (it-it)**: "Ciao! Sono il tuo assistente sanitario AI DiagMe..."
- **Portuguese (pt-pt)**: "Olá! Eu sou seu assistente de saúde AI DiagMe..."

## Implementation Details

### Functions
1. **getWelcomeMessage(locale)**: Returns tooltip welcome message for chatbot button
2. **getInitialWelcomeMessage(locale)**: Returns initial chat conversation welcome message
3. **getCurrentLocale()**: Extracts locale from URL path

### Language Detection
The system automatically detects the current language from the URL structure:
- `http://localhost:3000/fr-fr/` → French welcome message
- `http://localhost:3000/en-us/` → English welcome message  
- `http://localhost:3000/es-es/` → Spanish welcome message

### Fallback Behavior
If an unsupported locale is detected, the system defaults to English (en-us).

## Usage Examples

### URL-based Language Selection
```
/fr-fr/dashboard → French welcome message
/es-es/analysis → Spanish welcome message
/it-it/profile → Italian welcome message
```

### Message Examples

#### French
```
Bonjour ! Je suis votre assistant santé AI DiagMe. Je suis là pour vous aider à comprendre vos données de santé et vous fournir des conseils de bien-être personnalisés.

Comment puis-je vous aider aujourd'hui ?
```

#### Spanish
```
¡Hola! Soy tu asistente de salud AI DiagMe. Estoy aquí para ayudarte a entender tus datos de salud y proporcionarte orientación personalizada de bienestar.

¿Cómo puedo ayudarte hoy?
```

#### Italian
```
Ciao! Sono il tuo assistente sanitario AI DiagMe. Sono qui per aiutarti a capire i tuoi dati sulla salute e fornirti una guida personalizzata per il benessere.

Come posso aiutarti oggi?
```

## Technical Implementation

### Code Structure
```typescript
// Language detection from URL
const getCurrentLocale = (): string => {
  if (!pathname) return 'en-us';
  const segments = pathname.split('/');
  return segments[1] || 'en-us';
};

// Welcome message initialization
const initializeWelcomeMessage = () => {
  const currentLocale = getCurrentLocale();
  const welcomeMessage = getInitialWelcomeMessage(currentLocale);
  // ... rest of implementation
};
```

### Translation Quality
All translations are professionally crafted to:
- Maintain consistent brand voice across languages
- Use appropriate medical terminology
- Preserve the welcoming and helpful tone
- Follow cultural communication norms

## Future Enhancements

### Planned Features
1. **Dynamic Language Switching**: Allow users to change language without URL navigation
2. **Additional Languages**: Support for German, Dutch, Chinese, Japanese
3. **Regional Variations**: Support for regional differences (es-MX vs es-ES)
4. **RTL Support**: Right-to-left languages like Arabic and Hebrew

### Localization Considerations
- Medical terminology accuracy in each language
- Cultural sensitivity in health communication
- Local healthcare system references
- Compliance with regional health information regulations

## Testing

### Manual Testing Steps
1. Navigate to different language URLs
2. Open chatbot and verify initial welcome message language
3. Test fallback behavior with unsupported locales
4. Verify tooltip messages match page language

### Automated Testing
```javascript
// Test function example
const testMultilingualMessages = () => {
  const locales = ['fr-fr', 'en-us', 'es-es', 'it-it', 'pt-pt'];
  locales.forEach(locale => {
    const message = getInitialWelcomeMessage(locale);
    assert(message !== null && message.length > 0);
  });
};
```

## Maintenance

### Adding New Languages
1. Add translation to `getInitialWelcomeMessage()` function
2. Add corresponding tooltip message to `getWelcomeMessage()` function
3. Test with appropriate URL locale
4. Update documentation

### Translation Updates
1. Coordinate with translation team for accuracy
2. Test in context of medical conversations
3. Verify cultural appropriateness
4. Update version documentation
