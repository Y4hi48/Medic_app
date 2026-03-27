/**
 * Extract medical terms from AI response that are formatted as **term**
 * Provides definitions from a medical dictionary lookup
 */
export function extractMedicalTerms(content: string): Array<{ term: string; definition: string }> {
  const medicalTerms: Array<{ term: string; definition: string }> = [];
  
  // Pattern to match **term** (but not if it's already inside parentheses or other markup)
  const termPattern = /\*\*(.*?)\*\*/g;
  let match;
  
  while ((match = termPattern.exec(content)) !== null) {
    const [, term] = match;
    if (term && term.trim()) {
      const cleanTerm = term.trim();
      const definition = getMedicalDefinition(cleanTerm);
      
      if (definition) {
        medicalTerms.push({
          term: cleanTerm,
          definition: definition
        });
      }
    }
  }
  
  return medicalTerms;
}

/**
 * Get definition for a medical term
 */
function getMedicalDefinition(term: string): string {
  const termLower = term.toLowerCase();
  
  // Medical dictionary with common terms
  const definitions: Record<string, string> = {
    'hypertension': 'High blood pressure, when the force of blood against artery walls is consistently too high',
    'diabetes': 'A group of diseases that result in too much sugar in the blood (high blood glucose)',
    'myocardial infarction': 'Heart attack, when blood flow decreases or stops to part of the heart',
    'systolic pressure': 'The top number in blood pressure reading, pressure when heart beats',
    'diastolic pressure': 'The bottom number in blood pressure reading, pressure when heart rests',
    'blood pressure': 'The pressure of circulating blood against the walls of blood vessels',
    'cholesterol': 'A waxy substance found in blood, needed for healthy cells but high levels increase heart disease risk',
    'triglycerides': 'A type of fat found in blood, high levels can increase risk of heart disease',
    'bmi': 'Body Mass Index, a measure of body fat based on height and weight',
    'heart rate': 'The number of heartbeats per minute',
    'pulse': 'The rhythmic beating of the heart that can be felt at certain points on the body',
    'arrhythmia': 'An irregular heartbeat rhythm',
    'bradycardia': 'A slow heart rate, typically under 60 beats per minute',
    'tachycardia': 'A fast heart rate, typically over 100 beats per minute',
    'angina': 'Chest pain caused by reduced blood flow to the heart muscles',
    'stroke': 'When blood supply to part of the brain is interrupted or reduced',
    'ischemia': 'Reduced blood flow to tissues, causing shortage of oxygen and nutrients',
    'atherosclerosis': 'Buildup of fats and cholesterol in artery walls',
    'coronary artery disease': 'Narrowing or blockage of coronary arteries, usually caused by atherosclerosis',
    'congestive heart failure': 'When the heart cannot pump blood effectively to meet the body\'s needs',
    'electrocardiogram': 'A test that records electrical activity of the heart',
    'echocardiogram': 'An ultrasound test that shows heart structure and function',
    'angiogram': 'An X-ray test that uses dye to show blood vessels',
    'stent': 'A small mesh tube used to open blocked arteries',
    'bypass surgery': 'Surgery that creates new routes around blocked heart arteries',
    'medication': 'A drug or medicine used to treat or prevent disease',
    'ace inhibitors': 'Blood pressure medications that relax blood vessels',
    'beta blockers': 'Medications that reduce heart rate and blood pressure',
    'diuretics': 'Medications that help remove excess water and salt from the body',
    'statins': 'Medications used to lower cholesterol levels',
    'anticoagulants': 'Blood-thinning medications that prevent clots',
    'insulin': 'A hormone that regulates blood sugar levels',
    'glucose': 'A simple sugar that is an important energy source for the body',
    'hemoglobin': 'A protein in red blood cells that carries oxygen',
    'anemia': 'A condition where you lack enough healthy red blood cells',
    'inflammation': 'The body\'s response to injury or infection, causing redness, swelling, and pain',
    'stress': 'Physical or mental tension that can affect health and wellbeing',
    'exercise': 'Physical activity done to improve health and fitness',
    'salt': 'Sodium chloride, which can raise blood pressure in sensitive individuals',
    'overweight': 'Having more body weight than is considered normal or healthy'
  };
  
  return definitions[termLower] || '';
}

/**
 * Extract references from AI response in new format
 * Looks for "📚 Sources & References:" section with "Website Name: Article Title" format
 */
export function extractReferences(content: string): Array<{ website: string; title: string }> {
  const references: Array<{ website: string; title: string }> = [];
  
  // Find the sources section
  const sourcesMatch = content.match(/📚\s*Sources?\s*&?\s*References?:\s*([\s\S]*?)(?:\n\n|$)/i);
  if (!sourcesMatch) return references;
  
  const sourcesSection = sourcesMatch[1];
  
  // Extract lines that start with • and contain ":"
  const referenceLines = sourcesSection.split('\n');
  
  for (const line of referenceLines) {
    const trimmedLine = line.trim();
    if (trimmedLine.startsWith('•')) {
      const content = trimmedLine.substring(1).trim();
      const colonIndex = content.indexOf(':');
      
      if (colonIndex > 0) {
        const website = content.substring(0, colonIndex).trim();
        const title = content.substring(colonIndex + 1).trim();
        
        if (website && title) {
          references.push({ website, title });
        }
      }
    }
  }
  
  return references;
}

/**
 * Process AI response content to replace **term** (definition) with interactive components
 * and remove the sources section (will be displayed separately)
 */
export function processResponseContent(content: string): {
  processedContent: string;
  medicalTerms: Array<{ term: string; definition: string }>;
  references: Array<{ website: string; title: string }>;
} {
  const medicalTerms = extractMedicalTerms(content);
  const references = extractReferences(content);
  
  // Remove the sources section from the main content
  let processedContent = content.replace(/📚\s*Sources?\s*&?\s*References?:\s*([\s\S]*?)(?:\n\n|$)/i, '').trim();
  
  // Replace **term** (definition) with just **term** for display
  // The definitions will be shown in tooltips
  processedContent = processedContent.replace(/\*\*(.*?)\*\*\s*\([^)]+\)/g, '**$1**');
  
  return {
    processedContent,
    medicalTerms,
    references
  };
}
