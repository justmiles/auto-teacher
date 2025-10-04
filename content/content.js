// Content script for AutoLinds Chrome Extension
// This script runs on all web pages and handles page-specific functionality

console.log('AutoLinds content script loaded on:', window.location.href);

// Initialize content script
(function() {
    'use strict';
    
    // Content script state
    let contentState = {
        highlightMode: false,
        pageNotes: []
    };
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initContentScript);
    } else {
        initContentScript();
    }
    
    function initContentScript() {
        console.log('AutoLinds content script initialized');
        
        // Set up message listener
        chrome.runtime.onMessage.addListener(handleMessage);
        
        // Load any saved page notes
        loadPageNotes();
        
        // Set up keyboard shortcuts
        setupKeyboardShortcuts();
    }
    
    // Handle messages from popup and background scripts
    function handleMessage(message, sender, sendResponse) {
        console.log('Content script received message:', message);
        
        switch (message.action) {
                
                
            case 'startHighlighting':
                startHighlightMode();
                sendResponse({success: true});
                break;
                
            case 'stopHighlighting':
                stopHighlightMode();
                sendResponse({success: true});
                break;
                
            case 'extractGoogleDocs':
                extractGoogleDocsContent()
                    .then(result => sendResponse(result))
                    .catch(error => sendResponse({success: false, error: error.message}));
                return true; // Indicates we will send a response asynchronously
                
            default:
                console.log('Unknown message action:', message.action);
                sendResponse({success: false, error: 'Unknown action'});
        }
    }
    
    
    
    // Text highlighting functionality
    function startHighlightMode() {
        contentState.highlightMode = true;
        document.body.style.cursor = 'crosshair';
        
        // Add event listener for text selection
        document.addEventListener('mouseup', handleTextSelection);
        
        showNotification('Highlight mode activated. Select text to highlight.');
    }
    
    function stopHighlightMode() {
        contentState.highlightMode = false;
        document.body.style.cursor = 'default';
        
        // Remove event listener
        document.removeEventListener('mouseup', handleTextSelection);
        
        showNotification('Highlight mode deactivated.');
    }
    
    function handleTextSelection() {
        if (!contentState.highlightMode) return;
        
        const selection = window.getSelection();
        if (selection.rangeCount > 0 && !selection.isCollapsed) {
            const range = selection.getRangeAt(0);
            const selectedText = selection.toString().trim();
            
            if (selectedText.length > 0) {
                // Create highlight span
                const highlight = document.createElement('span');
                highlight.className = 'AutoLinds-highlight';
                highlight.style.cssText = `
                    background-color: #ffeb3b;
                    padding: 2px 4px;
                    border-radius: 2px;
                `;
                
                try {
                    range.surroundContents(highlight);
                    selection.removeAllRanges();
                    
                    // Save highlight
                    saveHighlight(selectedText, highlight);
                } catch (error) {
                    console.log('Could not highlight complex selection');
                }
            }
        }
    }
    
    function saveHighlight(text, element) {
        const highlight = {
            id: Date.now(),
            text: text,
            url: window.location.href,
            title: document.title,
            timestamp: new Date().toISOString(),
            xpath: getXPath(element)
        };
        
        chrome.storage.sync.get(['AutoLindsHighlights'], (result) => {
            const highlights = result.AutoLindsHighlights || [];
            highlights.push(highlight);
            chrome.storage.sync.set({AutoLindsHighlights: highlights});
        });
    }
    
    // Utility functions
    function loadPageNotes() {
        chrome.storage.sync.get(['AutoLindsNotes'], (result) => {
            const notes = result.AutoLindsNotes || [];
            contentState.pageNotes = notes.filter(note => note.url === window.location.href);
        });
    }
    
    function setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            
            // Ctrl+Shift+H for highlight mode
            if (e.ctrlKey && e.shiftKey && e.key === 'H') {
                e.preventDefault();
                if (contentState.highlightMode) {
                    stopHighlightMode();
                } else {
                    startHighlightMode();
                }
            }
            
            // Ctrl+Shift+D for Google Docs extraction
            if (e.ctrlKey && e.shiftKey && e.key === 'D') {
                e.preventDefault();
                if (window.location.href.includes('docs.google.com')) {
                    extractGoogleDocsContent()
                        .then(result => {
                            if (result.success) {
                                showNotification(`Extracted ${result.wordCount} words from Google Docs`);
                                
                                // Store the extracted content
                                chrome.storage.sync.set({
                                    lastExtractedContent: {
                                        content: result.content,
                                        title: result.title,
                                        wordCount: result.wordCount,
                                        timestamp: new Date().toISOString(),
                                        url: window.location.href
                                    }
                                });
                            } else {
                                showNotification('Failed to extract content: ' + result.error);
                            }
                        })
                        .catch(error => {
                            showNotification('Error extracting content: ' + error.message);
                        });
                } else {
                    showNotification('Google Docs extraction only works on Google Docs pages');
                }
            }
        });
    }
    
    function showNotification(message) {
        const notification = document.createElement('div');
        notification.className = 'AutoLinds-notification';
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background-color: #2c3e50;
            color: white;
            padding: 12px 20px;
            border-radius: 6px;
            font-size: 14px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            z-index: 10000;
            opacity: 0;
            transition: opacity 0.3s ease;
            max-width: 300px;
        `;
        
        document.body.appendChild(notification);
        
        // Fade in
        setTimeout(() => notification.style.opacity = '1', 10);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
    
    function getXPath(element) {
        if (element.id !== '') {
            return 'id("' + element.id + '")';
        }
        if (element === document.body) {
            return element.tagName;
        }
        
        let ix = 0;
        const siblings = element.parentNode.childNodes;
        for (let i = 0; i < siblings.length; i++) {
            const sibling = siblings[i];
            if (sibling === element) {
                return getXPath(element.parentNode) + '/' + element.tagName + '[' + (ix + 1) + ']';
            }
            if (sibling.nodeType === 1 && sibling.tagName === element.tagName) {
                ix++;
            }
        }
    }
    
    // Google Docs content extraction
    async function extractGoogleDocsContent() {
        try {
            // Check if we're on a Google Docs page
            if (!window.location.href.includes('docs.google.com')) {
                throw new Error('Not on a Google Docs page');
            }
            
            // Wait for the document to be fully loaded
            await waitForDocumentReady();
            
            // Extract document title
            const titleElement = document.querySelector('.docs-title-input-label-inner') ||
                                document.querySelector('[data-tooltip="Document title"]') ||
                                document.querySelector('span[data-tooltip*="title"]');
            const title = titleElement ? titleElement.textContent.trim() : 'Untitled Document';
            
            let content = '';
            
            // Search for DOCS_modelChunk script containing the actual document content
            const scripts = document.querySelectorAll('script');
            for (const script of scripts) {
                if (script.textContent.includes('DOCS_modelChunk')) {
                    try {
                        // Extract the DOCS_modelChunk JSON data
                        const scriptContent = script.textContent;
                        const modelChunkStart = scriptContent.indexOf('DOCS_modelChunk = [');
                        const modelChunkEnd = scriptContent.indexOf('];', modelChunkStart);
                        
                        if (modelChunkStart !== -1 && modelChunkEnd !== -1) {
                            const jsonStr = scriptContent.substring(modelChunkStart + 'DOCS_modelChunk = '.length, modelChunkEnd + 1);
                            const modelChunk = JSON.parse(jsonStr);
                            
                            // Extract text content from model chunks
                            const textChunks = modelChunk
                                .filter(item => item.ty === 'is' && item.s) // Filter for text items
                                .map(item => item.s.trim()) // Extract text
                                .filter(text => text.length > 0); // Remove empty strings
                            
                            if (textChunks.length > 0) {
                                content = textChunks.join('').trim();
                                break;
                            }
                        }
                    } catch (error) {
                        console.error('Error parsing DOCS_modelChunk:', error);
                        continue;
                    }
                }
            }
            if (!content) {
                throw new Error('Could not extract document content. Make sure the document is fully loaded.');
            }
            
            // Calculate word count
            const wordCount = content.split(/\s+/).filter(word => word.length > 0).length;
            
            return {
                success: true,
                content: content,
                title: title,
                wordCount: wordCount,
                url: window.location.href
            };
            
        } catch (error) {
            console.error('Error extracting Google Docs content:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
    
    // Wait for Google Docs to be fully loaded
    function waitForDocumentReady() {
        return new Promise((resolve, reject) => {
            let attempts = 0;
            const maxAttempts = 50; // 10 seconds max wait
            
            const checkReady = () => {
                attempts++;
                
                // Check if main editor elements are present
                const editor = document.querySelector('.kix-appview-editor') ||
                              document.querySelector('.kix-canvas-tile-content') ||
                              document.querySelector('[role="textbox"]');
                
                if (editor) {
                    resolve();
                } else if (attempts >= maxAttempts) {
                    reject(new Error('Document did not load within timeout period'));
                } else {
                    setTimeout(checkReady, 200);
                }
            };
            
            checkReady();
        });
    }
    
})();