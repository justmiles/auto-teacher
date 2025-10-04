// File handling functionality for AutoLinds Chrome Extension

class FileHandler {
    constructor() {
        this.uploadedPDFData = null;
    }

    // Handle file selection for PDF upload
    handleFileSelection(event, fileNameSpan, rubricFileInput, showNotification) {
        const file = event.target.files[0];
        
        if (file) {
            if (file.type !== 'application/pdf') {
                showNotification('Please select a PDF file only.');
                rubricFileInput.value = '';
                fileNameSpan.textContent = '';
                this.uploadedPDFData = null;
                return;
            }
            
            // Display selected file name with saved indicator
            fileNameSpan.innerHTML = `
                <span style="color: #27ae60;">✓ Saved: ${file.name}</span>
                <button type="button" id="clear-pdf" style="margin-left: 8px; font-size: 10px; padding: 2px 6px; background: #e74c3c; color: white; border: none; border-radius: 3px; cursor: pointer;">Clear</button>
            `;
            
            // Read file and store in browser storage
            const reader = new FileReader();
            reader.onload = (e) => {
                const arrayBuffer = e.target.result;
                
                // Convert to base64 for storage
                const bytes = new Uint8Array(arrayBuffer);
                let binary = '';
                for (let i = 0; i < bytes.byteLength; i++) {
                    binary += String.fromCharCode(bytes[i]);
                }
                const base64 = btoa(binary);
                
                this.uploadedPDFData = {
                    name: file.name,
                    data: base64,
                    size: file.size,
                    lastModified: file.lastModified
                };
                
                // Store in browser storage
                chrome.storage.local.set({
                    uploadedRubricPDF: this.uploadedPDFData
                }, () => {
                    console.log('PDF uploaded to storage');
                    showNotification(`PDF "${file.name}" saved permanently!`);
                    
                    // Hide file input and show saved file display
                    this.showSavedFileDisplay(rubricFileInput, fileNameSpan);
                });
            };
            
            reader.onerror = () => {
                showNotification('Error reading PDF file. Please try again.');
                fileNameSpan.textContent = '';
                this.uploadedPDFData = null;
            };
            
            reader.readAsArrayBuffer(file);
        } else {
            fileNameSpan.textContent = '';
            this.uploadedPDFData = null;
            
            // Clear from storage
            chrome.storage.local.remove('uploadedRubricPDF');
        }
    }

    // Show saved file display
    showSavedFileDisplay(rubricFileInput, fileNameSpan) {
        rubricFileInput.style.display = 'none';
        fileNameSpan.innerHTML = `
            <div style="background: #e8f5e8; padding: 8px 12px; border-radius: 6px; border: 1px solid #27ae60;">
                <span style="color: #27ae60; font-weight: 500;">✓ Saved PDF: ${this.uploadedPDFData.name}</span>
                <div style="margin-top: 4px;">
                    <button type="button" id="change-pdf" style="font-size: 11px; padding: 3px 8px; background: #3498db; color: white; border: none; border-radius: 3px; cursor: pointer; margin-right: 6px;">Change File</button>
                    <button type="button" id="clear-pdf" style="font-size: 11px; padding: 3px 8px; background: #e74c3c; color: white; border: none; border-radius: 3px; cursor: pointer;">Clear</button>
                </div>
            </div>
        `;
        
        // Add event listeners
        const clearBtn = document.getElementById('clear-pdf');
        const changeBtn = document.getElementById('change-pdf');
        
        if (clearBtn) {
            clearBtn.addEventListener('click', () => this.clearSavedPDF(rubricFileInput, fileNameSpan, UIUtils.showNotification));
        }
        
        if (changeBtn) {
            changeBtn.addEventListener('click', () => {
                rubricFileInput.style.display = 'block';
                rubricFileInput.click();
            });
        }
    }

    // Load previously uploaded PDF on popup open
    loadPreviouslyUploadedPDF(rubricFileInput, fileNameSpan) {
        chrome.storage.local.get(['uploadedRubricPDF'], (result) => {
            if (result.uploadedRubricPDF) {
                this.uploadedPDFData = result.uploadedRubricPDF;
                this.showSavedFileDisplay(rubricFileInput, fileNameSpan);
            }
        });
    }

    // Clear saved PDF from storage
    clearSavedPDF(rubricFileInput, fileNameSpan, showNotification) {
        chrome.storage.local.remove('uploadedRubricPDF', () => {
            this.uploadedPDFData = null;
            fileNameSpan.textContent = '';
            rubricFileInput.value = '';
            rubricFileInput.style.display = 'block';
            if (showNotification) {
                showNotification('Saved PDF cleared.');
            }
        });
    }

    // Get uploaded PDF data
    getUploadedPDFData() {
        return this.uploadedPDFData;
    }
}

// Export for use in popup.js
window.FileHandler = FileHandler;