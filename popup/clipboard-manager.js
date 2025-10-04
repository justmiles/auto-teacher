// Clipboard management functionality for AutoLinds Chrome Extension

class ClipboardManager {
    constructor() {
        // Static class, no instance variables needed
    }

    // Handle copy to clipboard functionality (text)
    static handleCopyResults(copyBtn, resultsContent) {
        const textContent = resultsContent.innerText || resultsContent.textContent;
        
        if (!textContent.trim()) {
            UIUtils.showNotification('No results to copy.');
            return;
        }
        
        // Use the modern clipboard API
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(textContent).then(() => {
                ClipboardManager.showCopySuccess(copyBtn, 'Text copied to clipboard!');
            }).catch(() => {
                // Fallback to older method
                ClipboardManager.fallbackCopyToClipboard(textContent, copyBtn);
            });
        } else {
            // Fallback for older browsers
            ClipboardManager.fallbackCopyToClipboard(textContent, copyBtn);
        }
    }

    // Handle copy HTML to clipboard functionality
    static handleCopyHtml(copyBtn, resultsContent) {
        const htmlContent = resultsContent.innerHTML;
        
        if (!htmlContent.trim()) {
            UIUtils.showNotification('No results to copy.');
            return;
        }
        
        // Use the modern clipboard API
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(htmlContent).then(() => {
                ClipboardManager.showCopySuccess(copyBtn, 'HTML copied to clipboard!');
            }).catch(() => {
                // Fallback to older method
                ClipboardManager.fallbackCopyToClipboard(htmlContent, copyBtn);
            });
        } else {
            // Fallback for older browsers
            ClipboardManager.fallbackCopyToClipboard(htmlContent, copyBtn);
        }
    }

    // Handle copy RTF to clipboard functionality (enhanced for web compatibility)
    static handleCopyRtf(copyBtn, resultsContent) {
        const htmlContent = resultsContent.innerHTML;
        
        if (!htmlContent.trim()) {
            UIUtils.showNotification('No results to copy.');
            return;
        }
        
        try {
            // Create enhanced HTML with inline styles for better word processor compatibility
            const styledHtml = ClipboardManager.createStyledHtmlForClipboard(htmlContent);
            const plainText = resultsContent.innerText || resultsContent.textContent;
            
            // Try to write multiple formats to clipboard for maximum compatibility
            if (navigator.clipboard && navigator.clipboard.write) {
                const htmlBlob = new Blob([styledHtml], { type: 'text/html' });
                const textBlob = new Blob([plainText], { type: 'text/plain' });
                
                const clipboardItem = new ClipboardItem({
                    'text/html': htmlBlob,
                    'text/plain': textBlob
                });
                
                navigator.clipboard.write([clipboardItem]).then(() => {
                    ClipboardManager.showCopySuccess(copyBtn);
                }).catch((error) => {
                    console.warn('[ClipboardManager] Rich text clipboard write failed:', error);
                    // Fallback to HTML text copy
                    ClipboardManager.fallbackRichTextCopy(styledHtml, copyBtn);
                });
            } else {
                // Fallback for browsers that don't support the modern clipboard API
                ClipboardManager.fallbackRichTextCopy(styledHtml, copyBtn);
            }
            
        } catch (error) {
            console.error('[ClipboardManager] Rich text copy failed:', error);
            UIUtils.showNotification('Rich text copy failed. Copying as HTML instead.');
            // Fallback to HTML copy
            ClipboardManager.handleCopyHtml(copyBtn, resultsContent);
        }
    }

    // Create styled HTML with table format for better word processor compatibility
    static createStyledHtmlForClipboard(htmlContent) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlContent;
        
        // Check if content has criterion blocks structure
        const criterionHeaders = tempDiv.querySelectorAll('h2.criterion-header');
        const criterionBlocks = tempDiv.querySelectorAll('div.criterion-block');
        
        if (criterionHeaders.length > 0 && criterionBlocks.length > 0) {
            // Convert to table format for criterion-based content
            return ClipboardManager.createCriterionTable(criterionHeaders, criterionBlocks);
        } else {
            // Fallback to regular formatted HTML for non-criterion content
            return ClipboardManager.createRegularFormattedHtml(htmlContent);
        }
    }

    // Create table format for criterion-based feedback
    static createCriterionTable(criterionHeaders, criterionBlocks) {
        let tableHtml = '<table style="width: 100%; border-collapse: collapse; font-size: 12pt; margin: 0;">';
        
        // Process each criterion header and its corresponding block
        for (let i = 0; i < criterionHeaders.length; i++) {
            const header = criterionHeaders[i];
            const block = criterionBlocks[i];
            
            if (header && block) {
                const headerText = header.textContent.trim();
                const blockContent = ClipboardManager.formatBlockContentForTable(block);
                
                tableHtml += `
                    <tr style="vertical-align: top;">
                        <td style="border: 1px solid #000; padding: 8px 12px; width: 25%; background-color: #f5f5f5; font-weight: bold; font-size: 12pt; vertical-align: top;">
                            ${headerText}
                        </td>
                        <td style="border: 1px solid #000; padding: 8px 12px; width: 75%; vertical-align: top; line-height: 1.4;">
                            ${blockContent}
                        </td>
                    </tr>
                `;
            }
        }
        
        tableHtml += '</table>';
        return tableHtml;
    }

    // Format block content for table cell
    static formatBlockContentForTable(block) {
        let content = '';
        
        // Process all child elements in the block
        for (const child of block.children) {
            if (child.tagName.toLowerCase() === 'ul') {
                // Convert list items to bullet points
                const listItems = child.querySelectorAll('li');
                for (const li of listItems) {
                    const liContent = ClipboardManager.formatInlineElements(li.innerHTML);
                    content += `<p style="margin: 8px 0; line-height: 1.3;">• ${liContent}</p>`;
                }
            } else if (child.tagName.toLowerCase() === 'p') {
                const pContent = ClipboardManager.formatInlineElements(child.innerHTML);
                content += `<p style="margin: 6px 0; line-height: 1.3;">${pContent}</p>`;
            } else {
                // Handle other elements
                const otherContent = ClipboardManager.formatInlineElements(child.innerHTML);
                content += `<p style="margin: 4px 0; line-height: 1.3;">${otherContent}</p>`;
            }
        }
        
        return content;
    }

    // Format inline elements (bold, italic, etc.)
    static formatInlineElements(htmlString) {
        return htmlString
            .replace(/<strong\b[^>]*>(.*?)<\/strong>/gi, '<strong style="font-weight: bold;">$1</strong>')
            .replace(/<b\b[^>]*>(.*?)<\/b>/gi, '<strong style="font-weight: bold;">$1</strong>')
            .replace(/<em\b[^>]*>(.*?)<\/em>/gi, '<em style="font-style: italic;">$1</em>')
            .replace(/<i\b[^>]*>(.*?)<\/i>/gi, '<em style="font-style: italic;">$1</em>');
    }

    // Create regular formatted HTML for non-criterion content
    static createRegularFormattedHtml(htmlContent) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlContent;
        
        const elements = tempDiv.querySelectorAll('*');
        elements.forEach(el => {
            switch (el.tagName.toLowerCase()) {
                case 'h1':
                    el.style.cssText = 'font-size: 16pt; font-weight: bold; margin: 12px 0;';
                    break;
                case 'h2':
                    el.style.cssText = 'font-size: 14pt; font-weight: bold; margin: 10px 0;';
                    break;
                case 'h3':
                    el.style.cssText = 'font-size: 13pt; font-weight: bold; margin: 8px 0;';
                    break;
                case 'p':
                    el.style.cssText = 'margin: 6px 0; line-height: 1.4;';
                    break;
                case 'strong':
                case 'b':
                    el.style.cssText = 'font-weight: bold;';
                    break;
                case 'em':
                case 'i':
                    el.style.cssText = 'font-style: italic;';
                    break;
                case 'ul':
                    el.style.cssText = 'margin: 6px 0; padding-left: 20px;';
                    break;
                case 'ol':
                    el.style.cssText = 'margin: 6px 0; padding-left: 20px;';
                    break;
                case 'li':
                    el.style.cssText = 'margin: 2px 0; line-height: 1.3;';
                    break;
            }
        });
        
        const wrapper = document.createElement('div');
        wrapper.style.cssText = 'font-size: 12pt; line-height: 1.4; color: #333;';
        wrapper.innerHTML = tempDiv.innerHTML;
        
        return wrapper.outerHTML;
    }

    // Fallback rich text copy method
    static fallbackRichTextCopy(styledHtml, copyBtn) {
        // For browsers that don't support rich clipboard, copy styled HTML as text
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(styledHtml).then(() => {
                ClipboardManager.showCopySuccess(copyBtn, 'Styled HTML copied to clipboard!');
                UIUtils.showNotification('Styled HTML copied. Paste into a word processor or HTML editor.');
            }).catch(() => {
                ClipboardManager.fallbackCopyToClipboard(styledHtml, copyBtn);
            });
        } else {
            ClipboardManager.fallbackCopyToClipboard(styledHtml, copyBtn);
        }
    }

    // Fallback copy method for older browsers
    static fallbackCopyToClipboard(text, copyBtn) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
            document.execCommand('copy');
            ClipboardManager.showCopySuccess(copyBtn);
        } catch (err) {
            UIUtils.showNotification('Failed to copy to clipboard.');
        }
        
        document.body.removeChild(textArea);
    }

    // Show copy success feedback
    static showCopySuccess(copyBtn) {
        copyBtn.classList.add('copied');
        const originalHtml = copyBtn.innerHTML;
        copyBtn.textContent = 'Copied!';
        
        setTimeout(() => {
            copyBtn.classList.remove('copied');
            copyBtn.innerHTML = originalHtml;
        }, 2000);
    }
}

// Export for use in other modules
window.ClipboardManager = ClipboardManager;