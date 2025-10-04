// Response generation functionality for AutoLinds Chrome Extension

class ResponseGenerator {
    constructor() {
        this.docsExtractor = null;
    }

    // Set docs extractor instance
    setDocsExtractor(docsExtractor) {
        this.docsExtractor = docsExtractor;
    }

    // Generate real response using Perplexity AI API with streaming
    async generateResponseWithStreaming(formData, streamingElement) {
        try {
            // First, get the Google Docs content
            const docsContent = await this.extractGoogleDocsContent();
            
            if (!docsContent.success) {
                throw new Error('Failed to extract Google Docs content: ' + docsContent.error);
            }
            
            // Use the PerplexityAPI class with streaming callback
            const api = new PerplexityAPI();
            
            // Set up streaming callback
            api.onStreamUpdate = (newChunk, fullContent) => {
                UIUtils.updateStreamingContent(streamingElement, newChunk, fullContent);
            };
            
            const response = await api.generateResponse(formData, docsContent);
            
            return response;
            
        } catch (error) {
            console.error('Error generating response:', error);
            const errorHtml = `
                <div style="color: #e74c3c; background: #fdf2f2; padding: 15px; border-radius: 6px; border: 1px solid #e74c3c;">
                    <h4>❌ Error Processing Request</h4>
                    <p><strong>Error:</strong> ${error.message}</p>
                    <p>Please check your internet connection, API key, and try again.</p>
                    <details style="margin-top: 10px;">
                        <summary style="cursor: pointer;">Technical Details</summary>
                        <pre style="margin-top: 5px; font-size: 12px; background: #f8f8f8; padding: 8px; border-radius: 4px;">${error.stack || error.toString()}</pre>
                    </details>
                </div>
            `;
            
            // Display error in the streaming element
            streamingElement.innerHTML = errorHtml;
            throw error;
        }
    }

    // Generate real response using Perplexity AI API (fallback non-streaming)
    async generateResponse(formData) {
        try {
            // First, get the Google Docs content
            const docsContent = await this.extractGoogleDocsContent();
            
            if (!docsContent.success) {
                throw new Error('Failed to extract Google Docs content: ' + docsContent.error);
            }
            
            // Use the PerplexityAPI class
            const api = new PerplexityAPI();
            const response = await api.generateResponse(formData, docsContent);
            
            return response;
            
        } catch (error) {
            console.error('Error generating response:', error);
            return `
                <div style="color: #e74c3c; background: #fdf2f2; padding: 15px; border-radius: 6px; border: 1px solid #e74c3c;">
                    <h4>❌ Error Processing Request</h4>
                    <p><strong>Error:</strong> ${error.message}</p>
                    <p>Please check your internet connection, API key, and try again.</p>
                    <details style="margin-top: 10px;">
                        <summary style="cursor: pointer;">Technical Details</summary>
                        <pre style="margin-top: 5px; font-size: 12px; background: #f8f8f8; padding: 8px; border-radius: 4px;">${error.stack || error.toString()}</pre>
                    </details>
                </div>
            `;
        }
    }

    // Helper function to extract Google Docs content
    async extractGoogleDocsContent() {
        if (this.docsExtractor) {
            return await this.docsExtractor.extractGoogleDocsContent();
        }
        
        // Fallback implementation if no docs extractor is provided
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

    // Generate mock response (keep as fallback)
    generateMockResponse(formData) {
        const focusText = formData.focus ? `with focus on "${formData.focus}"` : '';
        
        return `
            <h4>Rubric Analysis Results</h4>
            <p><strong>Grade Level:</strong> ${formData.grade}</p>
            <p><strong>PDF File:</strong> ${formData.rubric.name}</p>
            ${formData.focus ? `<p><strong>Focus Area:</strong> ${formData.focus}</p>` : ''}
            <hr>
            <p>This is a mock response. The actual backend function will process the uploaded PDF rubric ${focusText} and return detailed analysis results for ${formData.grade} grade level.</p>
            <p>The backend will analyze the rubric criteria, scoring guidelines, and provide structured feedback suitable for the specified grade level.</p>
        `;
    }
}

// Export for use in popup.js
window.ResponseGenerator = ResponseGenerator;