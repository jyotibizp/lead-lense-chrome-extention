/**
 * Utility functions for LeadLens Chrome Extension
 */

// Clean text by removing extra whitespace and line breaks
function cleanText(text) {
  if (!text) return '';
  return text
    .replace(/\s+/g, ' ')
    .replace(/\n+/g, ' ')
    .trim();
}

// Extract domain from URL
function extractDomain(url) {
  try {
    const domain = new URL(url).hostname;
    return domain;
  } catch (e) {
    return '';
  }
}

// Format date for display
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString();
}

// Debug helper to log DOM structure
function logDOMStructure() {
  console.log("=== LinkedIn DOM Structure Analysis ===");
  
  // Check for common LinkedIn elements
  const elements = {
    'li.artdeco-card': document.querySelectorAll('li.artdeco-card').length,
    'div.feed-shared-update-v2': document.querySelectorAll('div.feed-shared-update-v2').length,
    'div.feed-shared-text': document.querySelectorAll('div.feed-shared-text').length,
    'div.update-components-text': document.querySelectorAll('div.update-components-text').length,
    'li.reusable-search__result-container': document.querySelectorAll('li.reusable-search__result-container').length,
    'div.feed-shared-update-v2__description': document.querySelectorAll('div.feed-shared-update-v2__description').length,
    'div.feed-shared-inline-show-more-text': document.querySelectorAll('div.feed-shared-inline-show-more-text').length
  };
  
  console.log("Element counts:", elements);
  
  // Log a sample of each element type
  for (const selector in elements) {
    if (elements[selector] > 0) {
      const sample = document.querySelector(selector);
      console.log(`Sample of ${selector}:`, sample.outerHTML.substring(0, 200) + '...');
    }
  }
  
  // Check for any elements with "feed" or "update" in class names
  const feedElements = document.querySelectorAll('[class*="feed"]');
  const updateElements = document.querySelectorAll('[class*="update"]');
  
  console.log(`Found ${feedElements.length} elements with "feed" in class name`);
  console.log(`Found ${updateElements.length} elements with "update" in class name`);
  
  return {
    elementCounts: elements,
    feedElementsCount: feedElements.length,
    updateElementsCount: updateElements.length
  };
}

// Make utilities available globally
window.LeadLensUtils = {
  cleanText,
  extractDomain,
  formatDate,
  logDOMStructure
};

