# Testing Plan: Login to Chatbot Integration

## Overview
This document outlines the complete testing plan for the integrated chatbot functionality from login to full interaction.

## Prerequisites
✅ **Environment Setup**
- Python environment: `data-discovery` conda environment with all required packages
- Node.js environment: All dependencies installed via `pnpm install`
- Database: Remote PostgreSQL database connection configured
- API Keys: OpenRouter API key configured for GPT-4o

✅ **Configuration Files**
- `.env.local`: Contains database credentials, API keys, and development settings
- `python/.env`: Contains database and API credentials for Python scripts
- Email sending made optional for development (no SendGrid required)

## Test Scenarios

### 1. Database Connection Test
**Purpose**: Verify that the application can connect to the remote PostgreSQL database

**Steps**:
1. Open browser to `http://localhost:3000`
2. Check browser console for any database connection errors
3. Verify that the Prisma client can access user data

**Expected Result**: No database connection errors in console

### 2. User Authentication Test
**Purpose**: Test complete user login flow

**Steps**:
1. Navigate to the sign-in page
2. Attempt to log in with existing credentials
3. If using email magic link, check console for dev mode email skip message
4. Verify successful authentication and redirect to protected area

**Expected Result**: 
- Successful login without email sending errors
- Redirect to protected dashboard/area
- User session properly established

### 3. Chatbot Popup Visibility Test
**Purpose**: Verify chatbot popup appears in protected areas

**Steps**:
1. Successfully log in to the protected area
2. Look for chatbot button/icon (typically bottom-right corner)
3. Click the chatbot button to open popup

**Expected Result**: 
- Chatbot button visible in protected areas
- Popup opens with clean interface
- No console errors

### 4. Chatbot API Connection Test
**Purpose**: Test chatbot backend connectivity

**Steps**:
1. Open chatbot popup
2. Send a simple test message like "Hello"
3. Monitor browser Network tab for API calls
4. Check for response from `/api/chatbot` endpoint

**Expected Result**:
- API call to `/api/chatbot` succeeds (200 status)
- Response received within reasonable time
- No 500 errors

### 5. Python Bridge Test
**Purpose**: Verify Python bridge script execution

**Steps**:
1. Send message through chatbot
2. Check server logs for Python script execution
3. Verify response quality and format

**Expected Result**:
- Python script executes without errors
- Response formatted properly as JSON
- GPT-4o model responds appropriately

### 6. Full Conversation Test
**Purpose**: Test complete conversation flow

**Steps**:
1. Send multiple messages in sequence
2. Test various types of queries:
   - Medical questions
   - General health questions
   - Follow-up questions
3. Verify conversation history preservation

**Expected Result**:
- All messages sent and received successfully
- Conversation history maintained
- Responses contextually appropriate

### 7. Error Handling Test
**Purpose**: Test graceful error handling

**Steps**:
1. Temporarily disable API key or modify to invalid value
2. Send message through chatbot
3. Verify fallback/mock response system

**Expected Result**:
- Graceful error handling
- Mock responses when API fails
- User-friendly error messages

## Troubleshooting Guide

### Common Issues and Solutions

**Issue**: Database connection errors
**Solution**: 
- Check `.env.local` DATABASE_URL is correct
- Verify remote database is accessible
- Run `npx prisma generate` if needed

**Issue**: Chatbot popup not appearing
**Solution**:
- Check browser console for component errors
- Verify user is in protected area
- Check component import/export names

**Issue**: API errors when sending messages
**Solution**:
- Check OpenRouter API key in `.env.local`
- Verify Python environment is activated
- Check `python/chatbot_bridge.py` for syntax errors

**Issue**: Python script not executing
**Solution**:
- Verify Python path in API endpoint
- Check conda environment activation
- Ensure all Python dependencies installed

**Issue**: SendGrid email errors (if not bypassed)
**Solution**:
- These should be bypassed in development mode
- Check auth.ts modifications for email skip logic

## Monitoring During Tests

### Browser Console
Monitor for:
- JavaScript errors
- Network request failures
- Component rendering issues

### Server Logs
Monitor for:
- API endpoint errors
- Python script execution status
- Database connection issues

### Network Tab
Monitor for:
- API call success/failure
- Response times
- Payload sizes

## Success Criteria

The integration is considered successful when:

1. ✅ User can log in without email-related errors
2. ✅ Database connection is stable
3. ✅ Chatbot popup appears in protected areas
4. ✅ Messages can be sent and responses received
5. ✅ Python bridge executes successfully
6. ✅ GPT-4o responses are contextually appropriate
7. ✅ Error handling works gracefully
8. ✅ No breaking console errors

## Next Steps After Testing

If all tests pass:
1. Consider adding more sophisticated conversation features
2. Implement conversation history persistence
3. Add user preference settings
4. Enhance UI/UX based on feedback

If tests fail:
1. Document specific error messages
2. Check configuration files
3. Verify environment setup
4. Review troubleshooting guide above
