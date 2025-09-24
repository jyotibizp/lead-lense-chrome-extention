/**
 * Content script for LeadLens Chrome Extension
 * Extracts post information from LinkedIn search results
 */

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractPosts') {
    console.log("Received extractPosts request");
    const posts = extractLinkedInPosts();
    console.log("Extracted posts:", posts);
    sendResponse({ posts });
  }
  return true;
});

// Extract LinkedIn posts from search results page
function extractLinkedInPosts() {
  console.log("Starting post extraction");
  const posts = [];
  
  // Try different selectors for LinkedIn posts
  const selectors = [
    // Search results
    'li.reusable-search__result-container',
    // Feed posts
    'div.feed-shared-update-v2',
    // Job listings
    'li.jobs-search-results__list-item',
    // Generic containers
    'li.artdeco-card',
    // More generic fallbacks
    'div.update-components-actor',
    'div.feed-shared-update-v2'
  ];
  
  let elements = [];
  
  // Try each selector
  for (const selector of selectors) {
    elements = document.querySelectorAll(selector);
    console.log(`Selector "${selector}" found ${elements.length} elements`);
    
    if (elements.length > 0) {
      break;
    }
  }
  
  // If no elements found with specific selectors, try a more generic approach
  if (elements.length === 0) {
    console.log("No elements found with specific selectors, trying generic approach");
    
    // Look for any elements that might contain post content
    const possibleContainers = [
      // Any div with substantial content
      'div.feed-shared-text',
      'div.update-components-text',
      'div.feed-shared-update-v2__description',
      'div.feed-shared-inline-show-more-text',
      // Job listings
      'div.job-card-container',
      // Any element with "update" in the class name
      '[class*="update"]',
      // Any element with "feed" in the class name
      '[class*="feed"]'
    ];
    
    for (const selector of possibleContainers) {
      elements = document.querySelectorAll(selector);
      console.log(`Generic selector "${selector}" found ${elements.length} elements`);
      
      if (elements.length > 0) {
        break;
      }
    }
  }
  
  console.log(`Found ${elements.length} potential post elements`);
  
  // Process each element
  elements.forEach((element, index) => {
    try {
      // For debugging - log the HTML structure
      console.log(`Element ${index} HTML:`, element.outerHTML.substring(0, 200) + '...');
      
      // Extract content
      let content = '';
      
      // Try different content selectors
      const contentSelectors = [
        '.feed-shared-text',
        '.update-components-text',
        '.feed-shared-update-v2__description',
        '.feed-shared-inline-show-more-text',
        '.job-card-list__title',
        '.artdeco-entity-lockup__title',
        '.feed-shared-text__text-view'
      ];
      
      for (const selector of contentSelectors) {
        const contentElement = element.querySelector(selector);
        if (contentElement && contentElement.textContent.trim()) {
          content = cleanText(contentElement.textContent);
          console.log(`Found content with selector "${selector}":`, content.substring(0, 50) + '...');
          break;
        }
      }
      
      // If no content found with selectors, use the element's text content
      if (!content) {
        content = cleanText(element.textContent);
        console.log(`Using element text content:`, content.substring(0, 50) + '...');
      }
      
      // Extract profile name
      let profileName = '';
      const nameSelectors = [
        '.update-components-actor__title',
        '.feed-shared-actor__title',
        '.feed-shared-actor__name',
        '.artdeco-entity-lockup__title',
        '.job-card-container__primary-description'
      ];
      
      for (const selector of nameSelectors) {
        const nameElement = element.querySelector(selector);
        if (nameElement && nameElement.textContent.trim()) {
          profileName = cleanText(nameElement.textContent);
          console.log(`Found profile name with selector "${selector}":`, profileName);
          break;
        }
      }
      
      // Extract profile URL
      let profileUrl = '';
      const profileUrlSelectors = [
        '.update-components-actor__meta-link',
        '.feed-shared-actor__container a',
        '.feed-shared-actor__title a',
        '.artdeco-entity-lockup__title a'
      ];
      
      for (const selector of profileUrlSelectors) {
        const urlElement = element.querySelector(selector);
        if (urlElement && urlElement.href) {
          profileUrl = urlElement.href;
          console.log(`Found profile URL with selector "${selector}":`, profileUrl);
          break;
        }
      }
      
      // Extract post URL
      let postUrl = window.location.href; // Default to current page
      const postUrlSelectors = [
        '.feed-shared-update-v2__meta-container a',
        '.update-components-article__link-container a',
        '.feed-shared-update-v2__update-link-container a',
        '.job-card-container__link'
      ];
      
      for (const selector of postUrlSelectors) {
        const urlElement = element.querySelector(selector);
        if (urlElement && urlElement.href) {
          postUrl = urlElement.href;
          console.log(`Found post URL with selector "${selector}":`, postUrl);
          break;
        }
      }
      
      // Extract subtitle
      let subtitle = '';
      const subtitleSelectors = [
        '.update-components-actor__description',
        '.feed-shared-actor__description',
        '.feed-shared-actor__sub-description',
        '.job-card-container__metadata-item'
      ];
      
      for (const selector of subtitleSelectors) {
        const subtitleElement = element.querySelector(selector);
        if (subtitleElement && subtitleElement.textContent.trim()) {
          subtitle = cleanText(subtitleElement.textContent);
          console.log(`Found subtitle with selector "${selector}":`, subtitle);
          break;
        }
      }
      
      // Only add if we have meaningful content
      if (content && content.length > 10) {
        posts.push({
          id: index,
          content,
          postUrl,
          profileUrl,
          profileName,
          subtitle,
          timestamp: new Date().toISOString()
        });
        console.log(`Added post ${index} to results`);
      } else {
        console.log(`Skipping post ${index} - insufficient content`);
      }
    } catch (error) {
      console.error(`Error processing element ${index}:`, error);
    }
  });
  
  console.log(`Extraction complete. Found ${posts.length} posts`);
  return posts;
}

// Clean text by removing extra whitespace and line breaks
function cleanText(text) {
  if (!text) return '';
  return text
    .replace(/\s+/g, ' ')
    .replace(/\n+/g, ' ')
    .trim();
}


