// Google Docs content extraction functionality for AutoLinds Chrome Extension

class DocsExtractor {
    constructor() {
        this.statusElement = null;
    }

    // Set status element for updates
    setStatusElement(statusElement) {
        this.statusElement = statusElement;
    }

    // Handle Google Docs extraction
    handleExtractDocs() {
        if (this.statusElement) {
            UIUtils.updateStatus(this.statusElement, 'Extracting Google Docs content...');
        }
        
        chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
            const currentTab = tabs[0];
            
            // Check if we're on a Google Docs page
            if (!currentTab.url.includes('docs.google.com')) {
                UIUtils.showNotification('Please navigate to a Google Docs page first!');
                if (this.statusElement) {
                    UIUtils.updateStatus(this.statusElement, 'Ready');
                }
                return;
            }
            
            // Send message to content script to extract content
            chrome.tabs.sendMessage(currentTab.id, {
                action: 'extractGoogleDocs',
                timestamp: new Date().toISOString()
            }, (response) => {
                if (chrome.runtime.lastError) {
                    console.log('Could not send message to content script:', chrome.runtime.lastError);
                    UIUtils.showNotification('Error: Could not extract content. Please refresh the page and try again.');
                    if (this.statusElement) {
                        UIUtils.updateStatus(this.statusElement, 'Ready');
                    }
                } else if (response && response.success) {
                    if (this.statusElement) {
                        UIUtils.updateStatus(this.statusElement, 'Content extracted successfully!');
                    }
                    UIUtils.showNotification(`Extracted ${response.wordCount} words from Google Docs`);
                    console.log(response.content);
                    
                    // Store the extracted content
                    chrome.storage.sync.set({
                        lastExtractedContent: {
                            content: response.content,
                            title: response.title,
                            wordCount: response.wordCount,
                            timestamp: new Date().toISOString(),
                            url: currentTab.url
                        }
                    });
                    
                    setTimeout(() => {
                        if (this.statusElement) {
                            UIUtils.updateStatus(this.statusElement, 'Ready');
                        }
                    }, 3000);
                } else {
                    UIUtils.showNotification('Failed to extract content. Make sure the document is fully loaded.');
                    if (this.statusElement) {
                        UIUtils.updateStatus(this.statusElement, 'Ready');
                    }
                }
            });
        });
    }

    // Helper function to extract Google Docs content (calls content script)
    extractGoogleDocsContent() {
        return new Promise((resolve) => {
            chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
                const currentTab = tabs[0];
                
                if (!currentTab.url.includes('docs.google.com')) {
                    resolve({
                        success: false,
                        error: 'Please navigate to a Google Docs page with the paper you want to analyze.'
                    });
                    return;
                }
                
                chrome.tabs.sendMessage(currentTab.id, {
                    action: 'extractGoogleDocs',
                    timestamp: new Date().toISOString()
                }, (response) => {
                    if (chrome.runtime.lastError) {
                        resolve({
                            success: false,
                            error: 'Could not extract content. Please refresh the page and try again.'
                        });
                    } else {
                        resolve(response || {success: false, error: 'No response from content script'});
                    }
                });
            });
        });
    }
}

// Export for use in popup.js
window.DocsExtractor = DocsExtractor;