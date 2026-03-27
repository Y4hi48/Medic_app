# Secure Health Profile Chatbot

A secure Streamlit chatbot application that provides personalized health assistance based on user profiles stored in a PostgreSQL database.

## Security Features

### 🔒 Profile-Only Access Control
- **Hard-coded restrictions**: The chatbot can ONLY access and modify data for the selected user's Profile
- **No prompt engineering**: Security is enforced at the code level, not through AI prompts
- **Parameterized queries**: All database queries use parameterized statements to prevent SQL injection
- **Whitelist validation**: Only approved fields can be updated through the chatbot interface

### 🛡️ Database Security
- **Scoped queries**: All Profile queries include `WHERE profile_id = :selected_id` clauses
- **Input validation**: Field names are validated against a whitelist before database operations
- **Connection management**: Database connections are properly managed and disposed
- **Error handling**: Comprehensive error handling prevents information leakage

## Features

### 👤 User Management
- **Profile Selection**: Dropdown shows all users from the Profile table
- **Secure Data Loading**: Only loads complete profile data for the selected user
- **Real-time Updates**: Profile modifications are immediately reflected in the chat context

### 🤖 AI Capabilities
- **Personalized Responses**: AI has access to selected user's complete health profile
- **Profile Updates**: AI can update profile fields when requested by the user
- **Health Insights**: Provides personalized health advice based on profile data
- **Context Awareness**: Maintains conversation context with profile information

### 📊 Profile Data Support
The chatbot can access and modify these profile fields:
- **Basic Info**: Name, DOB, gender, contact information
- **Health Data**: Height, weight, blood type, medical conditions
- **Medications**: Current medications and allergies
- **Lifestyle**: Exercise, smoking, alcohol, dietary preferences
- **Emergency Contacts**: Contact information for emergencies
- **JSON Fields**: Additional health data, preferences, and notes

## Security Implementation

### Access Control Functions
```python
def load_selected_user_profile_data(profile_id):
    # Only loads data for the specified profile_id
    
def update_profile_field(profile_id, field_name, new_value):
    # Only updates the specified profile_id
    # Validates field_name against whitelist
    
def get_profile_field_value(profile_id, field_name):
    # Only retrieves data for the specified profile_id
```

### Update Mechanism
The AI can update profiles using this format:
```
UPDATE_PROFILE: field_name = new_value
```

Examples:
- `UPDATE_PROFILE: weight_kg = 75.5`
- `UPDATE_PROFILE: allergies = peanuts, shellfish`
- `UPDATE_PROFILE: notes = Patient reported feeling better`

## Usage

1. **Start the Application**: Run `streamlit run chatbot_app.py`
2. **Select a User**: Choose a user from the sidebar dropdown
3. **Secure Chat**: The AI will only access that user's profile data
4. **Update Profiles**: Ask the AI to update profile information as needed
5. **View Context**: Expand the profile context in the sidebar to see current data

## Security Guarantees

✅ **No Cross-User Access**: The AI cannot see or modify other users' data  
✅ **Code-Level Enforcement**: Security is built into the functions, not AI prompts  
✅ **SQL Injection Protection**: All queries use parameterized statements  
✅ **Field Validation**: Only whitelisted fields can be updated  
✅ **Audit Trail**: All updates include timestamps  
✅ **Error Handling**: Failures don't expose sensitive information  

## Environment Setup

Required environment variables in `.env`:
```
OPEN_ROUTER_API=your_openrouter_api_key
DB_HOST=localhost
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=your_password
```

## Dependencies

- streamlit
- requests
- pandas
- psycopg2
- sqlalchemy
- python-dotenv
   - Ensure your PostgreSQL database is accessible

3. **OpenAI API (Optional for Chatbot)**
   - Get an API key from OpenAI
   - Add it to your `.env` file
   - This enables the AI-powered data query chatbot

4. **Running the Notebook**
   - Activate the conda environment: `conda activate data-discovery`
   - Start Jupyter: `jupyter notebook`
   - Open `data discovery.ipynb`

## Security Notes
- Never commit your `.env` file to version control
- Keep your database credentials and API keys secure
- Use read-only database users when possible for exploration

## Package Dependencies
- pandas, numpy - Data manipulation and analysis
- psycopg2-binary - PostgreSQL database connectivity
- sqlalchemy - Database ORM and query building
- matplotlib, seaborn, plotly - Data visualization
- openai - AI chatbot functionality
- python-dotenv - Environment variable management
- ipywidgets - Interactive Jupyter widgets
