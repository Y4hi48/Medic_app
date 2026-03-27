/**
 * Citation and Link Processing Utilities
 * Handles extraction and formatting of citations and medical links from AI responses
 */

export interface Citation {
  title: string;
  url: string;
  description?: string;
  source?: string;
}

export interface ProcessedResponse {
  content: string;
  citations: Citation[];
  medicalLinks: Array<{
    term: string;
    url: string;
    title?: string;
  }>;
}

/**
 * Extract citations from the "Sources & References" section of AI responses
 * Updated to handle plain text references without hyperlinks
 */
export function extractCitations(response: string): Citation[] {
  const citations: Citation[] = [];
  
  // Look for the Sources & References section
  const citationSection = response.match(/📚\s*Sources?\s*&?\s*References?:?\s*([\s\S]*?)(?:\n\n|$)/i);
  
  if (citationSection) {
    const citationText = citationSection[1];
    
    // Updated patterns for plain text citations (no URLs)
    const citationPatterns = [
      // Format: Mayo Clinic - High Blood Pressure Overview, CDC - Heart Disease Facts
      /([A-Za-z\s&]+)\s*-\s*([^,\n]+)/g,
      // Format: Mayo Clinic: High Blood Pressure, CDC: Heart Disease
      /([A-Za-z\s&]+):\s*([^,\n]+)/g,
      // Format: Mayo Clinic (High Blood Pressure)
      /([A-Za-z\s&]+)\s*\(([^)]+)\)/g
    ];
    
    for (const pattern of citationPatterns) {
      let match;
      while ((match = pattern.exec(citationText)) !== null) {
        const [, source, topic] = match;
        citations.push({
          title: topic.trim(),
          url: `https://www.google.com/search?q=${encodeURIComponent(source.trim() + ' ' + topic.trim())}`, // Search URL as fallback
          description: `Search for: ${source.trim()} - ${topic.trim()}`,
          source: source.trim()
        });
      }
    }
  }
  
  return citations;
}

/**
 * Extract medical term links from the response content
 * Disabled to avoid hyperlinks - using only medical term tooltips instead
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function extractMedicalLinks(_response: string): Array<{ term: string; url: string; title?: string }> {
  // Return empty array to disable medical term hyperlinks
  // Medical terms will still get tooltips via **term** formatting and MedicalTerm component
  return [];
}

/**
 * Process AI response to extract content, citations, and medical links
 */
export function processAIResponse(response: string): ProcessedResponse {
  // Extract citations first
  const citations = extractCitations(response);
  
  // Extract medical links
  const medicalLinks = extractMedicalLinks(response);
  
  // Clean up the content by removing the citations section
  const content = response.replace(/📚\s*Sources?\s*&?\s*References?:?\s*[\s\S]*$/i, '').trim();
  
  return {
    content,
    citations,
    medicalLinks
  };
}

/**
 * Get website title from URL (simplified version for tooltip)
 */
export function getWebsiteTitle(url: string): string {
  try {
    const urlObj = new URL(url);
    const domain = urlObj.hostname.toLowerCase();
    
    // Return user-friendly titles for known medical sources
    const titleMap: Record<string, string> = {
      'mayoclinic.org': 'Mayo Clinic - Trusted Medical Information',
      'webmd.com': 'WebMD - Medical Information and Health Advice',
      'healthline.com': 'Healthline - Medical News and Health Information',
      'medicalnewstoday.com': 'Medical News Today - Latest Medical Research',
      'nih.gov': 'National Institutes of Health - Medical Research',
      'cdc.gov': 'CDC - Health Guidelines and Information',
      'who.int': 'WHO - Global Health Information',
      'medlineplus.gov': 'MedlinePlus - Reliable Health Information',
      'cleveland.org': 'Cleveland Clinic - Medical Expertise',
      'heart.org': 'American Heart Association - Heart Health',
      'diabetes.org': 'American Diabetes Association - Diabetes Care',
      'cancer.org': 'American Cancer Society - Cancer Information'
    };
    
    if (titleMap[domain]) {
      return titleMap[domain];
    }
    
    // Fallback to generic title
    const siteName = domain.replace('www.', '').replace(/\..+$/, '');
    return `${siteName.charAt(0).toUpperCase() + siteName.slice(1)} - Medical Information`;
  } catch {
    return 'Medical Resource - Learn More';
  }
}
