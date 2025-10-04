// UI utility functions for AutoLinds Chrome Extension

class UIUtils {
    // Initialize markdown utils (lazy loading)
    static getMarkdownUtils() {
        if (!UIUtils._markdownUtils) {
            console.log('[UIUtils] Creating new MarkdownUtils instance');
            UIUtils._markdownUtils = new MarkdownUtils();
            console.log('[UIUtils] MarkdownUtils created, available:', UIUtils._markdownUtils.isMarkdownAvailable());
        }
        return UIUtils._markdownUtils;
    }

    // Show notification to user
    static showNotification(message) {
        // Create a simple notification within the popup
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            background-color: #3498db;
            color: white;
            padding: 8px 12px;
            border-radius: 4px;
            font-size: 12px;
            z-index: 1000;
            opacity: 0;
            transition: opacity 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        
        // Fade in
        setTimeout(() => notification.style.opacity = '1', 10);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => document.body.removeChild(notification), 300);
        }, 3000);
    }

    // Get color for different status types
    static getStatusColor(status) {
        if (status.includes('Active') || status.includes('On')) {
            return '#27ae60'; // Green
        } else if (status.includes('Opening') || status.includes('Starting')) {
            return '#f39c12'; // Orange
        } else if (status.includes('Error') || status.includes('Failed')) {
            return '#e74c3c'; // Red
        } else {
            return '#27ae60'; // Default green
        }
    }

    // Update status display
    static updateStatus(statusElement, status) {
        // Handle case where status element doesn't exist
        if (statusElement) {
            statusElement.textContent = status;
            statusElement.style.color = UIUtils.getStatusColor(status);
        }
        
        // Save status to storage
        chrome.storage.sync.set({AutoLindsStatus: status});
    }

    // Display results in the UI
    static displayResults(content, resultsSection, resultsContent, isMarkdown = true) {
        let htmlContent = content;
        
        // Convert markdown to HTML if needed
        if (isMarkdown && typeof content === 'string' && !content.trim().startsWith('<')) {
            console.log('[UIUtils] displayResults converting markdown:', content.substring(0, 100));
            const markdownUtils = UIUtils.getMarkdownUtils();
            
            // Check if content is in criterion format (feedback with headers and bullet points)
            if (markdownUtils.isCriterionFormat(content)) {
                console.log('[UIUtils] Using criterion block format');
                htmlContent = markdownUtils.convertToHtmlWithCriterionBlocks(content);
                resultsContent.classList.add('has-criterion-blocks');
            } else {
                htmlContent = markdownUtils.safeConvertToHtml(content);
                resultsContent.classList.remove('has-criterion-blocks');
            }
            
            console.log('[UIUtils] displayResults conversion result:', htmlContent.substring(0, 100));
        }
        
        resultsContent.innerHTML = htmlContent;
        resultsSection.style.display = 'block';
        
        // Check for criterion format in HTML content (for persisted results)
        if (!isMarkdown || (typeof content === 'string' && content.trim().startsWith('<'))) {
            console.log('[UIUtils] Checking HTML content for criterion format');
            if (HtmlFormatter.isHtmlCriterionFormat(htmlContent)) {
                console.log('[UIUtils] HTML content is criterion format, adding class');
                resultsContent.classList.add('has-criterion-blocks');
            } else {
                resultsContent.classList.remove('has-criterion-blocks');
            }
        }
        
        // Show copy buttons for non-streaming results
        const copyButtons = document.getElementById('copy-buttons');
        if (copyButtons) {
            copyButtons.style.display = 'flex';
        }
        
        // Scroll to results - use page-level scrolling
        const scrollableContainer = resultsSection.closest('.results-page-container');
        if (scrollableContainer) {
            scrollableContainer.scrollTop = scrollableContainer.scrollHeight;
        } else {
            resultsSection.scrollIntoView({ behavior: 'smooth' });
        }
        
        UIUtils.showNotification('Analysis complete!');
    }

    // Initialize streaming display
    static initializeStreamingDisplay(resultsSection, resultsContent) {
        resultsContent.innerHTML = '<div class="streaming-indicator">🤖 Analyzing paper...</div>';
        
        // Show copy buttons but keep them hidden during streaming
        const copyButtons = document.getElementById('copy-buttons');
        if (copyButtons) {
            copyButtons.style.display = 'none';
        }
        
        // Scroll to results - use page-level scrolling
        const scrollableContainer = resultsSection.closest('.results-page-container');
        if (scrollableContainer) {
            scrollableContainer.scrollTop = 0; // Start at top for new streaming session
        } else {
            resultsSection.scrollIntoView({ behavior: 'smooth' });
        }
        
        return resultsContent;
    }

    // Update streaming content in real-time
    static updateStreamingContent(contentElement, newChunk, fullContent) {
        // Remove streaming indicator if it exists
        const indicator = contentElement.querySelector('.streaming-indicator');
        if (indicator) {
            indicator.remove();
        }
        
        // Convert markdown to HTML using MarkdownUtils
        console.log('[UIUtils] updateStreamingContent called with fullContent length:', fullContent.length);
        console.log('[UIUtils] fullContent sample:', fullContent.substring(0, 200));

        console.log('[UIUtils] fullContent:');
        console.log(fullContent);
        
        // Use MarkdownUtils for proper conversion
        const markdownUtils = UIUtils.getMarkdownUtils();
        let htmlContent;
        
        // Check if content is in criterion format (feedback with headers and bullet points)
        if (markdownUtils.isCriterionFormat(fullContent)) {
            console.log('[UIUtils] Using criterion block format for streaming');
            htmlContent = markdownUtils.convertToHtmlWithCriterionBlocks(fullContent);
            contentElement.classList.add('has-criterion-blocks');
        } else {
            htmlContent = markdownUtils.safeConvertToHtml(fullContent);
            contentElement.classList.remove('has-criterion-blocks');
        }
        
        console.log('[UIUtils] Conversion result sample:', htmlContent.substring(0, 200));
        
        // Update with converted HTML content
        contentElement.innerHTML = htmlContent;
        
        // Auto-scroll to bottom to show new content
        // Find the scrollable container (results-page-container)
        const scrollableContainer = contentElement.closest('.results-page-container');
        if (scrollableContainer) {
            scrollableContainer.scrollTop = scrollableContainer.scrollHeight;
        } else {
            // Fallback to content element if container not found
            contentElement.scrollTop = contentElement.scrollHeight;
        }
    }

    // Finalize streaming display
    static finalizeStreamingDisplay(contentElement) {
        // Show copy buttons when streaming is complete
        const copyButtons = document.getElementById('copy-buttons');
        if (copyButtons) {
            copyButtons.style.display = 'flex';
        }
        
        UIUtils.showNotification('Analysis complete!');
    }

    // Handle copy to clipboard functionality (text) - delegate to ClipboardManager
    static handleCopyResults(copyBtn, resultsContent) {
        ClipboardManager.handleCopyResults(copyBtn, resultsContent);
    }

    // Handle copy HTML to clipboard functionality - delegate to ClipboardManager
    static handleCopyHtml(copyBtn, resultsContent) {
        ClipboardManager.handleCopyHtml(copyBtn, resultsContent);
    }

    // Handle copy RTF to clipboard functionality - delegate to ClipboardManager
    static handleCopyRtf(copyBtn, resultsContent) {
        ClipboardManager.handleCopyRtf(copyBtn, resultsContent);
    }

}

// Export for use in popup.js
window.UIUtils = UIUtils;
// Make showNotification globally available for compatibility
window.showNotification = UIUtils.showNotification;
