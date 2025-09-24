# LeadLens Chrome Extension

A Chrome extension for extracting freelance opportunities from LinkedIn search results.

## Features

- Extract post content from LinkedIn search results
- Select relevant opportunities to save
- Send selected opportunities to LeadLens backend
- Simple and intuitive user interface

## Installation

### Development Mode

1. Clone this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right corner
4. Click "Load unpacked" and select the `lead-lens-chrome-extension` directory
5. The extension should now appear in your Chrome toolbar

### Usage

1. Navigate to LinkedIn and perform a search for potential opportunities
2. Click the LeadLens extension icon in your toolbar
3. The extension will extract visible posts from the current page
4. Select the opportunities you want to save
5. Click "Send Selected to LeadLens" to save them to your account

## Configuration

Edit the `API_ENDPOINT` in `src/popup.js` to point to your LeadLens backend:

```javascript
const API_ENDPOINT = 'http://localhost:8000/api/opportunities/import/';
```

## Development

### Directory Structure

```
lead-lens-chrome-extension/ 
├── public/
│   └── icon.png
├── src/
│   ├── content.js          # Extract post info from DOM
│   ├── popup.html          # UI: checkbox list of visible posts
│   ├── popup.js            # Renders list, handles selection + submission
│   └── utils.js            # Helper functions
├── manifest.json
├── README.md
```

### Adding Features

- Modify `content.js` to extract additional data from LinkedIn posts
- Update `popup.html` and `popup.js` to display and handle the new data
- Add new utility functions to `utils.js` as needed

## Security Considerations

- The extension only accesses data on LinkedIn domains
- No user data is stored locally except during the current session
- Authentication with the LeadLens backend should use secure tokens