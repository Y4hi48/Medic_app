# Chatbot Environment Fix Documentation

## Issue Description
The chatbot was failing with a `ModuleNotFoundError: No module named 'bs4'` error when trying to use the search functionality.

## Root Cause
The Node.js API was calling Python directly (`python`) instead of using the conda environment (`data-discovery`) where the required packages are installed.

## Solution Applied

### 1. Updated API Route
**File**: `app/api/chatbot/route.ts`

**Before**:
```typescript
const pythonProcess = spawn('python', args, {
  cwd: process.cwd(),
  env: {
    ...process.env,
    PYTHONPATH: process.cwd()
  },
```

**After**:
```typescript
const condaArgs = ['run', '-n', CONDA_ENV, 'python', ...args];
const pythonProcess = spawn('conda', condaArgs, {
  cwd: process.cwd(),
  env: {
    ...process.env,
    PYTHONPATH: process.cwd()
  },
```

### 2. Environment Configuration
- **Conda Environment**: `data-discovery`
- **Required Packages**: 
  - `beautifulsoup4` ✅
  - `ddgs` ✅ 
  - `lxml` ✅
  - `requests` ✅

## Verification Steps

### 1. Package Availability Check
```bash
conda run -n data-discovery python -c "import bs4; import ddgs; import requests; print('All required packages are available')"
```
**Result**: ✅ All packages available

### 2. Direct Script Test
```bash
conda run -n data-discovery python "chatbot_bridge.py" --message "test" --model "google/gemini-2.5-flash-lite"
```
**Result**: ✅ Working correctly with search enhancement

### 3. API Compilation
- ✅ API route compiles successfully
- ✅ No import errors
- ✅ Ready to handle authenticated requests

## Expected Behavior Now

1. **Chatbot API calls** → Use conda environment automatically
2. **Search functionality** → Working with all required packages available
3. **Error handling** → Proper fallback if conda environment issues occur

## Command Structure
The API now executes:
```bash
conda run -n data-discovery python chatbot_bridge.py [args...]
```

Instead of:
```bash
python chatbot_bridge.py [args...]
```

## Future Maintenance

### Adding New Python Dependencies
1. Activate conda environment: `conda activate data-discovery`
2. Install package: `pip install package-name`
3. Test with: `conda run -n data-discovery python -c "import package_name"`

### Environment Verification
```bash
# List installed packages
conda run -n data-discovery pip list

# Test specific imports
conda run -n data-discovery python -c "import bs4, ddgs, requests, search_utils"
```

## Troubleshooting

### If conda command not found
- Ensure conda is in system PATH
- Use full conda path: `C:\Users\exe\miniconda3\Scripts\conda.exe`

### If environment not found
- Verify environment exists: `conda env list`
- Create if missing: `conda create -n data-discovery python=3.11`

### If packages still missing
- Reinstall in environment: `conda run -n data-discovery pip install beautifulsoup4 ddgs lxml`

## Testing Checklist
- [x] Conda environment contains all required packages
- [x] Direct Python script execution works
- [x] API route compiles without errors
- [x] Search functionality operational
- [x] Error handling preserved
