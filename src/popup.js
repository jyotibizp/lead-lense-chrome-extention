/**
 * Popup script for LeadLens Chrome Extension
 * Handles UI interaction and sending data to backend
 */

// Configuration
const API_ENDPOINT = 'http://localhost:8000/api/linkedin/import/';

// Global variables
let posts = [];
let selectedPostIds = new Set();
let debugInfo = {
  version: '1.0.0',
  timestamp: new Date().toISOString()
};

// DOM element references (moved to global scope)
let refreshBtn, sendBtn, loadingEl, errorEl, successEl, contentEl;
let postsContainerEl, postCountEl, debugInfoEl, debugBtn, debugSectionEl, debugToggleEl;
let selectAllBtn, unselectAllBtn;

// DOM elements
document.addEventListener('DOMContentLoaded', function() {
  // Initialize UI elements
  refreshBtn = document.getElementById('refresh-btn');
  sendBtn = document.getElementById('send-btn');
  loadingEl = document.getElementById('loading');
  errorEl = document.getElementById('error');
  successEl = document.getElementById('success');
  contentEl = document.getElementById('content');
  postsContainerEl = document.getElementById('posts-container');
  postCountEl = document.getElementById('post-count');
  debugInfoEl = document.getElementById('debug-info');
  debugBtn = document.getElementById('debug-btn');
  debugSectionEl = document.getElementById('debug-section');
  debugToggleEl = document.getElementById('debug-toggle');
  selectAllBtn = document.getElementById('select-all-btn');
  unselectAllBtn = document.getElementById('unselect-all-btn');
  
  // Add event listeners
  refreshBtn.addEventListener('click', fetchPosts);
  sendBtn.addEventListener('click', sendSelectedPosts);
  
  // Add debug button event listener
  if (debugBtn) {
    debugBtn.addEventListener('click', toggleDebugSection);
  }
  
  // Add debug toggle event listener
  if (debugToggleEl) {
    debugToggleEl.addEventListener('click', toggleDebugInfo);
  }
  
  // Add select/unselect all buttons event listeners
  if (selectAllBtn) {
    selectAllBtn.addEventListener('click', selectAllPosts);
  }
  
  if (unselectAllBtn) {
    unselectAllBtn.addEventListener('click', unselectAllPosts);
  }
  
  // Initial fetch
  fetchPosts();
});

// Select all posts
function selectAllPosts() {
  posts.forEach(post => {
    selectedPostIds.add(post.id);
    const checkbox = document.getElementById(`post-${post.id}`);
    if (checkbox) {
      checkbox.checked = true;
    }
  });
  updateSendButtonState();
}

// Unselect all posts
function unselectAllPosts() {
  selectedPostIds.clear();
  posts.forEach(post => {
    const checkbox = document.getElementById(`post-${post.id}`);
    if (checkbox) {
      checkbox.checked = false;
    }
  });
  updateSendButtonState();
}

// Toggle debug section visibility
function toggleDebugSection() {
  if (debugSectionEl.style.display === 'none') {
    debugSectionEl.style.display = 'block';
    updateDebugInfo();
  } else {
    debugSectionEl.style.display = 'none';
  }
}

// Toggle debug info visibility
function toggleDebugInfo() {
  if (debugInfoEl.style.display === 'none') {
    debugInfoEl.style.display = 'block';
    debugToggleEl.textContent = 'Hide technical details';
  } else {
    debugInfoEl.style.display = 'none';
    debugToggleEl.textContent = 'Show technical details';
  }
}

// Update debug info
function updateDebugInfo() {
  debugInfo.url = window.location.href;
  debugInfo.timestamp = new Date().toISOString();
  debugInfo.postsFound = posts.length;
  debugInfo.selectedPosts = selectedPostIds.size;
  
  // Get current tab info
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    debugInfo.tabUrl = tabs[0].url;
    debugInfo.tabTitle = tabs[0].title;
    
    // Execute script to analyze DOM structure
    chrome.scripting.executeScript({
      target: { tabId: tabs[0].id },
      function: analyzeDOMStructure
    }, (results) => {
      if (results && results[0]) {
        debugInfo.domAnalysis = results[0].result;
      }
      
      // Update debug info display
      debugInfoEl.textContent = JSON.stringify(debugInfo, null, 2);
    });
  });
}

// Analyze DOM structure for debugging
function analyzeDOMStructure() {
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
  
  // Check for any elements with "feed" or "update" in class names
  const feedElements = document.querySelectorAll('[class*="feed"]');
  const updateElements = document.querySelectorAll('[class*="update"]');
  
  // Get all class names on the page for analysis
  const allElements = document.querySelectorAll('*');
  const classNames = new Set();
  
  allElements.forEach(el => {
    if (el.className && typeof el.className === 'string') {
      el.className.split(' ').forEach(cls => {
        if (cls.includes('feed') || cls.includes('update') || cls.includes('post') || cls.includes('card')) {
          classNames.add(cls);
        }
      });
    }
  });
  
  return {
    url: window.location.href,
    title: document.title,
    elementCounts: elements,
    feedElementsCount: feedElements.length,
    updateElementsCount: updateElements.length,
    relevantClassNames: Array.from(classNames).sort()
  };
}

// Fetch posts from the current LinkedIn page
function fetchPosts() {
  // Reset UI state
  showLoading();
  
  // Get active tab
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const activeTab = tabs[0];
    debugInfo.activeTab = {
      url: activeTab.url,
      title: activeTab.title
    };
    
    // Check if we're on LinkedIn
    if (!activeTab.url.includes('linkedin.com')) {
      showError('Please navigate to LinkedIn to use this extension');
      return;
    }
    
    // Send message to content script to extract posts
    chrome.tabs.sendMessage(
      activeTab.id,
      { action: 'extractPosts' },
      (response) => {
        if (chrome.runtime.lastError) {
          const errorMsg = 'Error communicating with page: ' + chrome.runtime.lastError.message;
          showError(errorMsg);
          debugInfo.error = errorMsg;
          debugInfo.errorType = 'communication';
          updateDebugInfo();
          return;
        }
        
        if (response && response.posts) {
          posts = response.posts;
          debugInfo.posts = posts;
          
          if (posts.length > 0) {
            renderPosts(posts);
            showContent();
          } else {
            const errorMsg = 'No posts found on this page. Try scrolling down to load more content.';
            showError(errorMsg);
            debugInfo.error = errorMsg;
            debugInfo.errorType = 'no_posts';
            updateDebugInfo();
          }
        } else {
          const errorMsg = 'Failed to extract posts. Make sure you\'re on a LinkedIn search results page.';
          showError(errorMsg);
          debugInfo.error = errorMsg;
          debugInfo.errorType = 'extraction_failed';
          debugInfo.response = response;
          updateDebugInfo();
        }
      }
    );
  });
}

// Render posts in the popup
function renderPosts(posts) {
  postsContainerEl.innerHTML = '';
  
  // Update post count
  postCountEl.textContent = `Found ${posts.length} posts`;
  
  posts.forEach(post => {
    const postEl = document.createElement('div');
    postEl.className = 'post-item';
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = `post-${post.id}`;
    checkbox.dataset.postId = post.id;
    checkbox.addEventListener('change', handlePostSelection);
    
    const label = document.createElement('label');
    label.htmlFor = `post-${post.id}`;
    
    const contentEl = document.createElement('div');
    contentEl.className = 'post-content';
    contentEl.textContent = post.content.substring(0, 150) + (post.content.length > 150 ? '...' : '');
    
    const metaEl = document.createElement('div');
    metaEl.className = 'post-meta';
    
    if (post.profileName) {
      metaEl.textContent = `Posted by: ${post.profileName}`;
    } else if (post.subtitle) {
      metaEl.textContent = post.subtitle;
    } else {
      metaEl.textContent = 'LinkedIn post';
    }
    
    label.appendChild(contentEl);
    label.appendChild(metaEl);
    
    postEl.appendChild(checkbox);
    postEl.appendChild(label);
    
    postsContainerEl.appendChild(postEl);
  });
  
  // Update send button state
  updateSendButtonState();
}

// Handle post selection
function handlePostSelection(event) {
  const postId = parseInt(event.target.dataset.postId);
  
  if (event.target.checked) {
    selectedPostIds.add(postId);
  } else {
    selectedPostIds.delete(postId);
  }
  
  updateSendButtonState();
}

// Update send button enabled/disabled state
function updateSendButtonState() {
  sendBtn.disabled = selectedPostIds.size === 0;
}

// Send selected posts to backend
function sendSelectedPosts() {
  // Get selected posts
  const selectedPosts = posts.filter(post => selectedPostIds.has(post.id));
  
  if (selectedPosts.length === 0) {
    return;
  }
  
  // Prepare data for API
  const payload = {
    source: 'linkedin',
    posts: selectedPosts.map(post => ({
      content: post.content,
      post_url: post.postUrl,
      profile_url: post.profileUrl,
      profile_name: post.profileName,
      subtitle: post.subtitle
    }))
  };
  
  debugInfo.payload = payload;
  updateDebugInfo();
  
  // Show loading state
  showLoading();
  
  // Send to backend with proper headers
  fetch(API_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',  // This helps Django identify AJAX requests
    },
    body: JSON.stringify(payload),
    mode: 'cors',  // Explicitly set CORS mode
    credentials: 'omit'  // Don't send cookies
  })
  .then(response => {
    if (!response.ok) {
      return response.json().then(data => {
        throw new Error(data.detail || `Network response was not ok: ${response.status} ${response.statusText}`);
      });
    }
    return response.json();
  })
  .then(data => {
    debugInfo.apiResponse = data;
    updateDebugInfo();
    
    showSuccess();
    // Clear selections after successful send
    selectedPostIds.clear();
    updateSendButtonState();
    
    // Reset UI after 2 seconds
    setTimeout(() => {
      showContent();
    }, 2000);
  })
  .catch(error => {
    const errorMsg = 'Error sending data: ' + error.message;
    showError(errorMsg);
    debugInfo.error = errorMsg;
    debugInfo.errorType = 'api_error';
    updateDebugInfo();
  });
}

// UI state functions
function showLoading() {
  loadingEl.style.display = 'block';
  errorEl.style.display = 'none';
  successEl.style.display = 'none';
  contentEl.style.display = 'none';
}

function showError(message) {
  loadingEl.style.display = 'none';
  errorEl.style.display = 'block';
  successEl.style.display = 'none';
  contentEl.style.display = 'none';
  
  errorEl.textContent = message;
}

function showSuccess() {
  loadingEl.style.display = 'none';
  errorEl.style.display = 'none';
  successEl.style.display = 'block';
  contentEl.style.display = 'none';
}

function showContent() {
  loadingEl.style.display = 'none';
  errorEl.style.display = 'none';
  successEl.style.display = 'none';
  contentEl.style.display = 'block';
}










