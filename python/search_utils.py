#!/usr/bin/env python3
"""
Search utilities for the AI DiagMe chatbot
Provides web search capabilities for medical and technical terms
"""

import json
import re
import time
from typing import List, Dict, Any, Optional
from urllib.parse import urljoin, urlparse
import requests
from bs4 import BeautifulSoup
from ddgs import DDGS

class MedicalSearchEngine:
    """Enhanced search engine for medical and health information"""
    
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        })
        
        # Trusted medical sources for prioritization
        self.trusted_sources = [
            'mayoclinic.org',
            'webmd.com',
            'healthline.com',
            'medicalnewstoday.com',
            'nih.gov',
            'cdc.gov',
            'who.int',
            'medlineplus.gov',
            'cleveland.org',
            'harvard.edu',
            'johnshopkins.edu'
        ]
        
        # Cache for search results
        self.search_cache = {}
        self.content_cache = {}
    
    def search_medical_terms(self, query: str, max_results: int = 3) -> List[Dict[str, Any]]:
        """
        Search for medical information using DuckDuckGo
        Returns formatted results with links and descriptions
        """
        try:
            # Check cache first
            cache_key = f"{query}_{max_results}"
            if cache_key in self.search_cache:
                return self.search_cache[cache_key]
            
            # Enhance query for medical context
            medical_query = f"{query} health medical information"
            
            # Search using DuckDuckGo
            results = []
            with DDGS() as ddgs:
                search_results = list(ddgs.text(medical_query, max_results=max_results * 2))
                
                # Filter and prioritize trusted sources
                trusted_results = []
                other_results = []
                
                for result in search_results:
                    url_domain = urlparse(result.get('href', '')).netloc.lower()
                    
                    # Check if it's a trusted source
                    is_trusted = any(domain in url_domain for domain in self.trusted_sources)
                    
                    formatted_result = {
                        'title': result.get('title', ''),
                        'url': result.get('href', ''),
                        'description': result.get('body', ''),
                        'domain': url_domain,
                        'is_trusted': is_trusted
                    }
                    
                    if is_trusted:
                        trusted_results.append(formatted_result)
                    else:
                        other_results.append(formatted_result)
                
                # Combine results, prioritizing trusted sources
                results = trusted_results[:max_results] + other_results[:max_results - len(trusted_results)]
                results = results[:max_results]
            
            # Cache the results
            self.search_cache[cache_key] = results
            return results
            
        except Exception as e:
            print(f"Search error: {str(e)}")
            return []
    
    def get_page_content(self, url: str, max_length: int = 500) -> Optional[str]:
        """
        Extract and summarize content from a webpage
        Returns clean, readable content
        """
        try:
            # Check cache first
            if url in self.content_cache:
                return self.content_cache[url]
            
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Remove script and style elements
            for script in soup(["script", "style", "nav", "header", "footer"]):
                script.decompose()
            
            # Extract main content
            content = soup.get_text()
            
            # Clean and format the text
            lines = (line.strip() for line in content.splitlines())
            chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
            content = ' '.join(chunk for chunk in chunks if chunk)
            
            # Truncate if too long
            if len(content) > max_length:
                content = content[:max_length] + "..."
            
            # Cache the content
            self.content_cache[url] = content
            return content
            
        except Exception as e:
            print(f"Content extraction error for {url}: {str(e)}")
            return None
    
    def detect_medical_terms(self, text: str) -> List[str]:
        """
        Detect potential medical/technical terms that might benefit from search
        """
        # Common medical term patterns
        medical_patterns = [
            r'\b[A-Z][a-z]+itis\b',  # Conditions ending in -itis
            r'\b[A-Z][a-z]+osis\b',  # Conditions ending in -osis  
            r'\b[A-Z][a-z]+emia\b',  # Blood conditions ending in -emia
            r'\b[A-Z][a-z]+pathy\b', # Diseases ending in -pathy
            r'\b[A-Z][a-z]+syndrome\b', # Syndromes
            r'\b[A-Z][a-z]+disorder\b', # Disorders
        ]
        
        # Medical terminology keywords
        medical_keywords = [
            'hypertension', 'hypotension', 'tachycardia', 'bradycardia',
            'arrhythmia', 'fibrillation', 'stenosis', 'regurgitation',
            'myocardial', 'cerebral', 'pulmonary', 'renal', 'hepatic',
            'endocrine', 'metabolic', 'autoimmune', 'inflammatory',
            'chronic', 'acute', 'systemic', 'peripheral', 'central'
        ]
        
        detected_terms = []
        text_lower = text.lower()
        
        # Check for pattern matches
        for pattern in medical_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            detected_terms.extend(matches)
        
        # Check for keyword matches
        for keyword in medical_keywords:
            if keyword in text_lower:
                detected_terms.append(keyword)
        
        return list(set(detected_terms))  # Remove duplicates
    
    def enhance_response_with_search(self, ai_response: str, user_query: str) -> Dict[str, Any]:
        """
        Enhance AI response with search results and hyperlinks
        """
        try:
            # Detect medical terms in the response
            medical_terms = self.detect_medical_terms(ai_response)
            
            # Search for additional information if medical terms are detected
            search_results = []
            hyperlinks = {}
            
            if medical_terms or any(keyword in user_query.lower() for keyword in ['what is', 'explain', 'tell me about']):
                # Search for the main query
                query_results = self.search_medical_terms(user_query, max_results=2)
                search_results.extend(query_results)
                
                # Search for specific medical terms
                for term in medical_terms[:2]:  # Limit to avoid too many searches
                    term_results = self.search_medical_terms(term, max_results=1)
                    search_results.extend(term_results)
                    
                    # Create hyperlinks for the terms
                    if term_results:
                        hyperlinks[term.lower()] = {
                            'url': term_results[0]['url'],
                            'title': term_results[0]['title'],
                            'description': term_results[0]['description'][:100] + "..."
                        }
            
            return {
                'enhanced_response': ai_response,
                'search_results': search_results,
                'hyperlinks': hyperlinks,
                'medical_terms_found': medical_terms
            }
            
        except Exception as e:
            print(f"Enhancement error: {str(e)}")
            return {
                'enhanced_response': ai_response,
                'search_results': [],
                'hyperlinks': {},
                'medical_terms_found': []
            }

# Global instance
medical_search = MedicalSearchEngine()

def search_for_medical_info(query: str, max_results: int = 3) -> List[Dict[str, Any]]:
    """Convenience function for medical searches"""
    return medical_search.search_medical_terms(query, max_results)

def enhance_ai_response(response: str, user_query: str) -> Dict[str, Any]:
    """Convenience function for response enhancement"""
    return medical_search.enhance_response_with_search(response, user_query)
