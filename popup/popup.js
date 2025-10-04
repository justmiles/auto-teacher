// DOM elements
const btnExtractDocs = document.getElementById('btn-extract-docs');
const btnSettings = document.getElementById('btn-settings');
const btnHelp = document.getElementById('btn-help');
const statusElement = document.getElementById('status');
const taglineElement = document.getElementById('tagline');

// Page elements
const mainPage = document.getElementById('main-page');
const resultsPage = document.getElementById('results-page');
const backBtn = document.getElementById('back-btn');

// Rubric form elements
const rubricForm = document.getElementById('rubric-form');
const rubricFileInput = document.getElementById('rubric-file');
const fileNameSpan = document.getElementById('file-name');
const focusField = document.getElementById('focus-field');
const gradeSelect = document.getElementById('grade-select');
const submitBtn = document.getElementById('submit-rubric');
const resultsSection = document.getElementById('results-section');
const resultsContent = document.getElementById('results-content');
const copyBtn = document.getElementById('copy-btn');

// Global variables
let fileHandler = null;
let resultPersistence = null;
let taglineController = null;
let docsExtractor = null;
let responseGenerator = null;

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('AutoLinds popup loaded');
    initializePopup();
    attachEventListeners();
});

// Initialize popup state
function initializePopup() {
    // Initialize file handler and result persistence
    fileHandler = new FileHandler();
    resultPersistence = new ResultPersistence();
    
    // Initialize tagline controller
    taglineController = new TaglineController(taglineElement, taglines);
    taglineController.setRandomTagline();
    taglineController.startAutoRotation();
    taglineController.attachEventListeners();
    
    // Initialize docs extractor
    docsExtractor = new DocsExtractor();
    docsExtractor.setStatusElement(statusElement);
    
    // Initialize response generator
    responseGenerator = new ResponseGenerator();
    responseGenerator.setDocsExtractor(docsExtractor);
    
    // Load saved settings or default state
    chrome.storage.sync.get(['AutoLindsStatus'], function(result) {
        if (result.AutoLindsStatus) {
            UIUtils.updateStatus(statusElement, result.AutoLindsStatus);
        } else {
            UIUtils.updateStatus(statusElement, 'Ready');
        }
    });
    
    // Load previously uploaded PDF if any
    fileHandler.loadPreviouslyUploadedPDF(rubricFileInput, fileNameSpan);
    
    // Load previous results if any
    resultPersistence.loadPreviousResults(resultsContent, resultsSection);
}


// Attach event listeners to buttons
function attachEventListeners() {
    if (btnExtractDocs) btnExtractDocs.addEventListener('click', handleExtractDocs);
    btnSettings.addEventListener('click', handleSettings);
    btnHelp.addEventListener('click', handleHelp);
    
    // Page navigation
    backBtn.addEventListener('click', showMainPage);
    
    // Rubric form event listeners
    rubricFileInput.addEventListener('change', (event) => {
        fileHandler.handleFileSelection(event, fileNameSpan, rubricFileInput, showNotification);
    });
    rubricForm.addEventListener('submit', handleRubricSubmit);
    // Copy button event listener
    if (copyBtn) {
        copyBtn.addEventListener('click', () => ClipboardManager.handleCopyRtf(copyBtn, resultsContent));
    }
}

// Page navigation functions
function showMainPage() {
    mainPage.style.display = 'block';
    resultsPage.style.display = 'none';
}

function showResultsPage() {
    mainPage.style.display = 'none';
    resultsPage.style.display = 'block';
}

// Handle Google Docs extraction
function handleExtractDocs() {
    docsExtractor.handleExtractDocs();
}

// Handle settings button
function handleSettings() {
    // Use the SettingsModal class
    const settingsModal = new SettingsModal();
    settingsModal.show();
}

// Handle help button
function handleHelp() {
    // Open help documentation or guide
    chrome.tabs.create({
        url: 'https://github.com/username/auto-linds/blob/main/README.md'
    });
}


// Handle keyboard shortcuts
document.addEventListener('keydown', function(event) {
    if (event.ctrlKey || event.metaKey) {
        switch(event.key) {
            case '4':
                event.preventDefault();
                handleExtractDocs();
                break;
        }
    }
});


// Handle rubric form submission
function handleRubricSubmit(event) {
    event.preventDefault();
    
    const uploadedPDFData = fileHandler.getUploadedPDFData();
    if (!uploadedPDFData) {
        UIUtils.showNotification('Please select a PDF file first.');
        return;
    }
    
    const formData = {
        rubric: uploadedPDFData,
        focus: focusField.value.trim(),
        grade: gradeSelect.value,
        timestamp: new Date().toISOString()
    };
    
    // Update UI to show processing
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="btn-icon">⏳</span> Processing...';
    UIUtils.updateStatus(statusElement, 'Processing rubric...');
    
    // Clear previous results when submitting new form
    resultPersistence.clearPreviousResults();
    
    // Navigate to results page immediately
    showResultsPage();
    
    // Initialize streaming display
    const streamingElement = UIUtils.initializeStreamingDisplay(resultsSection, resultsContent);
    
    // Use Perplexity AI API to generate actual response with streaming
    responseGenerator.generateResponseWithStreaming(formData, streamingElement)
        .then(response => {
            // Finalize the streaming display
            UIUtils.finalizeStreamingDisplay(streamingElement);
            
            // Save results for persistence
            resultPersistence.saveResults(streamingElement.innerHTML, formData);
            
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span class="btn-icon">🎯</span> Submit';
            UIUtils.updateStatus(statusElement, 'Ready');
        })
        .catch(error => {
            console.error('Error generating response:', error);
            const errorResponse = `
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
            UIUtils.displayResults(errorResponse, resultsSection, resultsContent);
            
            // Save error results for persistence too
            resultPersistence.saveResults(errorResponse, formData);
            
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span class="btn-icon">🎯</span> Submit';
            UIUtils.updateStatus(statusElement, 'Ready');
        });
}

// Cleanup when popup is closed
window.addEventListener('beforeunload', function() {
    console.log('AutoLinds popup closing');
    if (taglineController) {
        taglineController.stopAutoRotation();
    }
});
