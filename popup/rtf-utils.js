// RTF (Rich Text Format) conversion utility for AutoLinds Chrome Extension
// Converts HTML content to RTF format for better word processor compatibility

class RTFUtils {
    constructor() {
        console.log('[RTFUtils] RTF utility initialized');
    }

    // Convert HTML content to RTF format
    convertHtmlToRtf(htmlContent) {
        if (!htmlContent || typeof htmlContent !== 'string') {
            return '';
        }

        console.log('[RTFUtils] Converting HTML to RTF');
        
        // Create a temporary DOM element to parse HTML
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlContent;
        
        // Start RTF document - set 12pt font size, let word processor decide font family
        let rtf = '{\\rtf1\\ansi\\deff0\\deflang1033\\viewkind4\\uc1\\pard\\fs24 '; // 12pt font (24 half-points)
        
        // Process the content
        const rtfContent = this.processElement(tempDiv);
        
        // Complete RTF document
        rtf += rtfContent + '}';
        
        return rtf;
    }

    // Process DOM element and convert to RTF
    processElement(element) {
        let result = '';
        
        for (const node of element.childNodes) {
            if (node.nodeType === Node.TEXT_NODE) {
                // Handle text nodes - escape special RTF characters
                result += this.escapeRtfText(node.textContent);
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                result += this.processHtmlElement(node);
            }
        }
        
        return result;
    }

    // Process HTML elements and convert to RTF equivalents
    processHtmlElement(element) {
        const tagName = element.tagName.toLowerCase();
        let result = '';
        
        switch (tagName) {
            case 'h1':
                result += '\\fs32\\b '; // 16pt, bold
                result += this.processElement(element);
                result += '\\b0\\fs24\\par\\par '; // Reset to 12pt, add paragraph breaks
                break;
                
            case 'h2':
                result += '\\fs28\\b '; // 14pt, bold
                result += this.processElement(element);
                result += '\\b0\\fs24\\par\\par '; // Reset to 12pt
                break;
                
            case 'h3':
                result += '\\fs26\\b '; // 13pt, bold
                result += this.processElement(element);
                result += '\\b0\\fs24\\par\\par '; // Reset to 12pt
                break;
                
            case 'h4':
            case 'h5':
            case 'h6':
                result += '\\fs24\\b '; // 12pt, bold
                result += this.processElement(element);
                result += '\\b0\\par\\par '; // Reset formatting
                break;
                
            case 'p':
                result += this.processElement(element);
                result += '\\par '; // Paragraph break
                break;
                
            case 'strong':
            case 'b':
                result += '\\b '; // Bold on
                result += this.processElement(element);
                result += '\\b0 '; // Bold off
                break;
                
            case 'em':
            case 'i':
                result += '\\i '; // Italic on
                result += this.processElement(element);
                result += '\\i0 '; // Italic off
                break;
                
            case 'ul':
                result += '\\par '; // Start list with paragraph break
                result += this.processElement(element);
                result += '\\par '; // End list
                break;
                
            case 'ol':
                result += '\\par '; // Start list with paragraph break
                result += this.processElement(element);
                result += '\\par '; // End list
                break;
                
            case 'li':
                result += '\\fi-360\\li720 '; // Hanging indent for bullet points
                result += '\\bullet\\tab '; // Bullet and tab
                result += this.processElement(element);
                result += '\\par\\sa120 '; // End list item with space after
                break;
                
            case 'br':
                result += '\\par '; // Line break
                break;
                
            case 'hr':
                result += '\\par\\brdrb\\brdrs\\par '; // Horizontal rule
                break;
                
            case 'div':
                // Handle special div classes
                if (element.classList.contains('criterion-block')) {
                    result += '\\par\\sb240\\sa240 '; // Add space before and after criterion blocks
                    result += this.processElement(element);
                    result += '\\par ';
                } else {
                    result += this.processElement(element);
                }
                break;
                
            default:
                // For unknown elements, just process their content
                result += this.processElement(element);
                break;
        }
        
        return result;
    }

    // Escape special RTF characters
    escapeRtfText(text) {
        if (!text) return '';
        
        return text
            .replace(/\\/g, '\\\\')      // Backslash
            .replace(/\{/g, '\\{')       // Left brace
            .replace(/\}/g, '\\}')       // Right brace
            .replace(/\n/g, '\\par ')    // Newlines to paragraphs
            .replace(/\r/g, '')          // Remove carriage returns
            .replace(/\t/g, '\\tab ')    // Tabs
            .trim();
    }

    // Convert HTML content to RTF with improved formatting for criterion blocks
    convertCriterionHtmlToRtf(htmlContent) {
        if (!htmlContent || typeof htmlContent !== 'string') {
            return '';
        }

        console.log('[RTFUtils] Converting criterion HTML to RTF');
        
        // Enhanced RTF header - set 12pt font, let word processor decide font family
        let rtf = '{\\rtf1\\ansi\\ansicpg1252\\deff0\\deflang1033';
        rtf += '{\\colortbl ;\\red0\\green0\\blue0;}'; // Color table
        rtf += '\\viewkind4\\uc1\\pard\\fs24 '; // Default 12pt font size
        
        // Create a temporary DOM element to parse HTML
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlContent;
        
        // Process the content with enhanced criterion formatting
        const rtfContent = this.processCriterionElement(tempDiv);
        
        // Complete RTF document
        rtf += rtfContent + '}';
        
        return rtf;
    }

    // Enhanced processing for criterion blocks
    processCriterionElement(element) {
        let result = '';
        
        for (const node of element.childNodes) {
            if (node.nodeType === Node.TEXT_NODE) {
                result += this.escapeRtfText(node.textContent);
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                result += this.processCriterionHtmlElement(node);
            }
        }
        
        return result;
    }

    // Enhanced HTML element processing for criterion blocks
    processCriterionHtmlElement(element) {
        const tagName = element.tagName.toLowerCase();
        let result = '';
        
        switch (tagName) {
            case 'h2':
                if (element.classList.contains('criterion-header')) {
                    // Special formatting for criterion headers
                    result += '\\par\\sb240\\sa120 '; // Space before and after
                    result += '\\fs28\\b '; // 14pt, bold
                    result += this.processCriterionElement(element);
                    result += '\\b0\\fs24\\par '; // Reset to 12pt
                } else {
                    result += '\\fs28\\b '; // 14pt, bold
                    result += this.processCriterionElement(element);
                    result += '\\b0\\fs24\\par\\par '; // Reset to 12pt
                }
                break;
                
            case 'div':
                if (element.classList.contains('criterion-block')) {
                    // Add a subtle border effect using spacing and indentation
                    result += '\\par\\sb120\\sa120\\li240\\ri240 '; // Indented block
                    result += this.processCriterionElement(element);
                    result += '\\li0\\ri0\\par '; // Reset indentation
                } else {
                    result += this.processCriterionElement(element);
                }
                break;
                
            case 'ul':
                result += '\\par\\sb60 '; // Space before list
                result += this.processCriterionElement(element);
                result += '\\sa60\\par '; // Space after list
                break;
                
            case 'li':
                result += '\\fi-360\\li600 '; // Hanging indent
                result += '\\u8226\\tab '; // Unicode bullet point
                result += this.processCriterionElement(element);
                result += '\\par\\sa120 '; // End list item with space after
                break;
                
            default:
                // Use the standard processing for other elements
                return this.processHtmlElement(element);
        }
        
        return result;
    }

    // Create RTF with proper clipboard format
    createClipboardRtf(htmlContent) {
        const rtfContent = this.convertCriterionHtmlToRtf(htmlContent);
        
        // For clipboard, we might need additional formatting
        return rtfContent;
    }

    // Test if RTF conversion is working
    testRtfConversion() {
        const testHtml = '<h2>Test Header</h2><p>This is <strong>bold</strong> and <em>italic</em> text.</p><ul><li>First item</li><li>Second item</li></ul>';
        const rtf = this.convertHtmlToRtf(testHtml);
        console.log('[RTFUtils] Test conversion result:', rtf);
        return rtf;
    }
}

// Export for use in other scripts
window.RTFUtils = RTFUtils;