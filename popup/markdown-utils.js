// Markdown to HTML conversion utility for AutoLinds Chrome Extension
// Uses marked library for parsing with enhanced bullet point support

class MarkdownUtils {
    constructor() {
        console.log('[MarkdownUtils] Constructor called');
        console.log('[MarkdownUtils] marked type:', typeof marked);
        console.log('[MarkdownUtils] marked object:', marked);
        
        // Check if marked is available
        if (typeof marked === 'undefined') {
            console.error('[MarkdownUtils] Marked library not found');
            this.isAvailable = false;
            return;
        }
        
        // Configure marked options
        try {
            marked.setOptions({
                breaks: true,        // Enable line breaks
                gfm: true,          // Enable GitHub Flavored Markdown
                sanitize: false     // Don't sanitize HTML (we trust our content)
            });
            
            // Test the library with a simple conversion
            const testMarkdown = '**Test bold text**';
            const testResult = marked.parse(testMarkdown);
            console.log('[MarkdownUtils] Test conversion:', testMarkdown, '->', testResult);
            
            this.isAvailable = true;
            console.log('[MarkdownUtils] Initialized successfully with marked library');
        } catch (error) {
            console.error('[MarkdownUtils] Failed to initialize:', error);
            this.isAvailable = false;
        }
    }

    // Convert markdown string to HTML
    convertToHtml(markdownString) {
        console.log('[MarkdownUtils] convertToHtml called with:', markdownString?.substring(0, 200) + '...');
        console.log('[MarkdownUtils] Library available:', this.isAvailable);
        console.log('[MarkdownUtils] marked object:', typeof marked);
        
        if (!this.isAvailable) {
            console.erropr('[MarkdownUtils] Library not available!');
            return markdownString || '';
        }

        if (!markdownString || typeof markdownString !== 'string') {
            console.log('[MarkdownUtils] Invalid input, returning as-is');
            return markdownString || '';
        }

        try {
            // Convert markdown to HTML using marked
            const htmlString = marked.parse(markdownString);
            return htmlString;
        } catch (error) {
            console.error('[MarkdownUtils] Conversion failed:', error);
            // Return fallback on error
            return this.basicMarkdownFallback(markdownString);
        }
    }

    // Convert markdown with safety checks and fallback
    safeConvertToHtml(markdownString) {
        try {
            return this.convertToHtml(markdownString);
        } catch (error) {
            console.error('[MarkdownUtils] Safe conversion failed:', error);
            // Fallback: basic markdown-like formatting
            return this.basicMarkdownFallback(markdownString);
        }
    }

    // Enhanced fallback for markdown formatting with proper bullet point support
    basicMarkdownFallback(text) {
        if (!text || typeof text !== 'string') {
            return text || '';
        }

        console.log('[MarkdownUtils] Using enhanced markdown fallback');
        
        let result = text;
        
        // Headers
        result = result.replace(/^### (.*$)/gim, '<h3>$1</h3>');
        result = result.replace(/^## (.*$)/gim, '<h2>$1</h2>');
        result = result.replace(/^# (.*$)/gim, '<h1>$1</h1>');
        
        // Bold and italic
        result = result.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        result = result.replace(/\*(.*?)\*/g, '<em>$1</em>');
        
        // Convert bullet points to proper lists
        const lines = result.split('\n');
        const processedLines = [];
        let inList = false;
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmedLine = line.trim();
            
            // Check if line starts with bullet point (•, -, or *)
            if (trimmedLine.match(/^[•\-\*] /)) {
                if (!inList) {
                    processedLines.push('<ul>');
                    inList = true;
                }
                const content = trimmedLine.substring(2).trim();
                processedLines.push(`<li>${content}</li>`);
            } else {
                // Not a bullet point line
                if (inList) {
                    processedLines.push('</ul>');
                    inList = false;
                }
                
                // Only add non-empty lines or preserve intentional spacing
                if (trimmedLine.length > 0 || !inList) {
                    processedLines.push(line);
                }
            }
        }
        
        // Close list if still open
        if (inList) {
            processedLines.push('</ul>');
        }
        
        result = processedLines.join('\n');
        
        // Handle remaining line breaks - be more careful about paragraph breaks
        // Only convert double newlines to paragraph breaks when not in structured content
        result = result.replace(/\n\s*\n/g, '</p><p>');
        result = result.replace(/\n/g, '<br>');
        
        // Wrap in paragraphs if needed, but avoid wrapping headers and lists
        if (!result.match(/^<[h1-6]|<ul|<p/i)) {
            result = '<p>' + result;
        }
        if (!result.match(/<\/[h1-6]>|<\/ul>|<\/p>$/i)) {
            result = result + '</p>';
        }
        
        return result;
    }

    // Convert markdown to HTML with criterion blocks for feedback display
    convertToHtmlWithCriterionBlocks(markdownString) {
        console.log('[MarkdownUtils] convertToHtmlWithCriterionBlocks called');
        
        if (!markdownString || typeof markdownString !== 'string') {
            return markdownString || '';
        }

        // Split content by h2 headers (## Header)
        const sections = this.parseCriterionSections(markdownString);
        
        if (sections.length === 0) {
            // Fallback to regular conversion if no criterion sections found
            return this.convertToHtml(markdownString);
        }

        // Convert each section to a criterion block
        const criterionBlocks = sections.map(section => {
            const headerHtml = `<h2 class="criterion-header">${section.header}</h2>`;
            
            // Process the content to ensure bullet points are converted to proper lists
            const contentHtml = this.processCriterionContent(section.content);
            
            return `${headerHtml}
            <div class="criterion-block">
                ${contentHtml}
            </div>`;
        }).join('');

        return criterionBlocks;
    }

    // Process criterion content to ensure proper bullet point conversion
    processCriterionContent(content) {
        if (!content || typeof content !== 'string') {
            return '';
        }

        const lines = content.split('\n');
        const processedLines = [];
        let inList = false;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmedLine = line.trim();

            // Check if line starts with bullet point (•, -, or *)
            if (trimmedLine.match(/^[•\-\*]\s+/)) {
                if (!inList) {
                    processedLines.push('<ul>');
                    inList = true;
                }
                const content = trimmedLine.substring(2).trim(); // Remove bullet and space
                processedLines.push(`<li>${content}</li>`);
            } else if (trimmedLine.length > 0) {
                // Non-bullet point line with content
                if (inList) {
                    processedLines.push('</ul>');
                    inList = false;
                }
                // Convert any remaining markdown formatting
                const formattedLine = this.convertBasicMarkdown(line);
                processedLines.push(`<p>${formattedLine}</p>`);
            }
            // Skip empty lines when in list mode
        }

        // Close list if still open
        if (inList) {
            processedLines.push('</ul>');
        }

        return processedLines.join('\n');
    }

    // Convert basic markdown formatting (bold, italic)
    convertBasicMarkdown(text) {
        if (!text || typeof text !== 'string') {
            return text || '';
        }

        let result = text;
        
        // Convert bold and italic
        result = result.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        result = result.replace(/\*(.*?)\*/g, '<em>$1</em>');
        
        return result;
    }

    // Parse markdown content into criterion sections
    parseCriterionSections(markdownString) {
        const lines = markdownString.split('\n');
        const sections = [];
        let currentSection = null;
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            
            // Check for h2 header (## Header)
            const headerMatch = line.match(/^##\s+(.+)$/);
            if (headerMatch) {
                // Save previous section if exists
                if (currentSection) {
                    sections.push(currentSection);
                }
                
                // Start new section
                currentSection = {
                    header: headerMatch[1].trim(),
                    content: ''
                };
            } else if (currentSection) {
                // Add line to current section content
                if (currentSection.content) {
                    currentSection.content += '\n';
                }
                currentSection.content += lines[i]; // Keep original line with spacing
            }
        }
        
        // Add final section
        if (currentSection) {
            sections.push(currentSection);
        }
        
        console.log('[MarkdownUtils] Parsed sections:', sections.length);
        return sections;
    }

    // Check if content contains criterion format (h2 + bullet points)
    isCriterionFormat(markdownString) {
        if (!markdownString || typeof markdownString !== 'string') {
            return false;
        }
        
        // Check for h2 headers and bullet points pattern
        const hasH2Headers = /^##\s+.+$/m.test(markdownString);
        const hasBulletPoints = /^[•\-\*]\s+.+$/m.test(markdownString);
        
        return hasH2Headers && hasBulletPoints;
    }

    // Check if markdown conversion is available
    isMarkdownAvailable() {
        return this.isAvailable;
    }
}

// Export for use in other scripts
window.MarkdownUtils = MarkdownUtils;