// HTML formatting utilities for AutoLinds Chrome Extension

class HtmlFormatter {
    constructor() {
        // Static class, no instance variables needed
    }

    // Check if HTML content is in criterion format (for persisted results)
    static isHtmlCriterionFormat(htmlContent) {
        if (!htmlContent || typeof htmlContent !== 'string') {
            return false;
        }
        
        // Create a temporary element to parse the HTML
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlContent;
        
        // Look for criterion headers and blocks
        const criterionHeaders = tempDiv.querySelectorAll('h2.criterion-header');
        const criterionBlocks = tempDiv.querySelectorAll('div.criterion-block');
        
        // Consider it criterion format if we have both headers and blocks
        const hasCriterionStructure = criterionHeaders.length > 0 && criterionBlocks.length > 0;
        
        console.log('[HtmlFormatter] HTML criterion format check:', {
            criterionHeaders: criterionHeaders.length,
            criterionBlocks: criterionBlocks.length,
            hasCriterionStructure
        });
        
        return hasCriterionStructure;
    }

    // Apply criterion formatting classes to content element based on HTML content
    static applyCriterionFormatting(contentElement, htmlContent) {
        if (HtmlFormatter.isHtmlCriterionFormat(htmlContent)) {
            console.log('[HtmlFormatter] HTML content is criterion format, adding class');
            contentElement.classList.add('has-criterion-blocks');
        } else {
            contentElement.classList.remove('has-criterion-blocks');
        }
    }

    // Clean HTML content for display
    static cleanHtmlForDisplay(htmlContent) {
        if (!htmlContent || typeof htmlContent !== 'string') {
            return '';
        }
        
        // Create a temporary element to parse and clean the HTML
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlContent;
        
        // Remove any script tags for security
        const scripts = tempDiv.querySelectorAll('script');
        scripts.forEach(script => script.remove());
        
        // Remove any style tags that might conflict
        const styles = tempDiv.querySelectorAll('style');
        styles.forEach(style => style.remove());
        
        return tempDiv.innerHTML;
    }

    // Format HTML for better readability in display
    static formatHtmlForDisplay(htmlContent) {
        if (!htmlContent) return '';
        
        const cleanedHtml = HtmlFormatter.cleanHtmlForDisplay(htmlContent);
        
        // Create a temporary element to work with
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = cleanedHtml;
        
        // Ensure all links open in new tab
        const links = tempDiv.querySelectorAll('a');
        links.forEach(link => {
            link.setAttribute('target', '_blank');
            link.setAttribute('rel', 'noopener noreferrer');
        });
        
        // Ensure images have proper alt text
        const images = tempDiv.querySelectorAll('img');
        images.forEach(img => {
            if (!img.alt) {
                img.alt = 'Image';
            }
        });
        
        return tempDiv.innerHTML;
    }

    // Extract text content from HTML
    static extractTextFromHtml(htmlContent) {
        if (!htmlContent || typeof htmlContent !== 'string') {
            return '';
        }
        
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlContent;
        return tempDiv.textContent || tempDiv.innerText || '';
    }

    // Convert basic markdown to HTML (simple implementation)
    static basicMarkdownToHtml(markdown) {
        if (!markdown || typeof markdown !== 'string') {
            return '';
        }
        
        let html = markdown;
        
        // Convert headers
        html = html.replace(/^### (.*$)/gm, '<h3>$1</h3>');
        html = html.replace(/^## (.*$)/gm, '<h2>$1</h2>');
        html = html.replace(/^# (.*$)/gm, '<h1>$1</h1>');
        
        // Convert bold and italic
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
        
        // Convert line breaks to paragraphs
        html = html.replace(/\n\n/g, '</p><p>');
        html = '<p>' + html + '</p>';
        
        // Clean up empty paragraphs
        html = html.replace(/<p><\/p>/g, '');
        
        return html;
    }

    // Check if content needs HTML conversion
    static needsHtmlConversion(content) {
        if (!content || typeof content !== 'string') {
            return false;
        }
        
        // If content already starts with HTML tags, it doesn't need conversion
        const trimmedContent = content.trim();
        return !trimmedContent.startsWith('<');
    }
}

// Export for use in other modules
window.HtmlFormatter = HtmlFormatter;