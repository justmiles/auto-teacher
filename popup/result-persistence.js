// Result persistence functionality for AutoLinds Chrome Extension

class ResultPersistence {
    constructor() {
        this.storageKey = 'lastGradingResults';
    }

    // Save results to storage for persistence
    saveResults(htmlContent, formData) {
        const resultData = {
            content: htmlContent,
            formData: {
                grade: formData.grade,
                focus: formData.focus,
                rubricName: formData.rubric.name
            },
            timestamp: new Date().toISOString(),
            url: window.location.href
        };
        
        chrome.storage.local.set({
            [this.storageKey]: resultData
        }, function() {
            console.log('Results saved for persistence');
        });
    }

    // Load previous results on popup open
    loadPreviousResults(resultsContent, resultsSection) {
        chrome.storage.local.get([this.storageKey], (result) => {
            if (result[this.storageKey]) {
                const resultData = result[this.storageKey];
                
                // Store the previous results data for potential display
                this.previousResultsData = resultData;
                
                console.log('Previous results available from:', resultData.timestamp);
                
                // Add a button to view previous results on the main page
                this.addViewPreviousResultsButton();
            }
        });
    }

    // Add a button to view previous results
    addViewPreviousResultsButton() {
        const buttonContainer = document.getElementById('button-container');
        
        // Check if button already exists
        if (document.getElementById('view-previous-results')) {
            return;
        }
        
        const viewPreviousBtn = document.createElement('button');
        viewPreviousBtn.id = 'view-previous-results';
        viewPreviousBtn.className = 'action-btn';
        viewPreviousBtn.innerHTML = `
            <span class="btn-icon">📋</span>
            View Previous Results
        `;
        
        viewPreviousBtn.addEventListener('click', () => {
            this.showPreviousResults();
        });
        
        // Add to button container to be side by side with submit button
        if (buttonContainer) {
            buttonContainer.appendChild(viewPreviousBtn);
        }
    }

    // Show previous results on results page
    showPreviousResults() {
        if (this.previousResultsData) {
            const resultsContent = document.getElementById('results-content');
            const resultsSection = document.getElementById('results-section');
            const resultsPage = document.getElementById('results-page');
            const mainPage = document.getElementById('main-page');
            
            // Use UIUtils.displayResults to ensure proper formatting and CSS classes
            // Pass false for isMarkdown since we're displaying already-converted HTML
            UIUtils.displayResults(this.previousResultsData.content, resultsSection, resultsContent, false);
            
            // Navigate to results page
            mainPage.style.display = 'none';
            resultsPage.style.display = 'block';
        }
    }

    // Clear previous results when submitting new form
    clearPreviousResults() {
        chrome.storage.local.remove(this.storageKey, () => {
            console.log('Previous results cleared');
        });
    }

    // Get metadata about previous results without loading content
    async getPreviousResultsInfo() {
        return new Promise((resolve) => {
            chrome.storage.local.get([this.storageKey], (result) => {
                if (result[this.storageKey]) {
                    const resultData = result[this.storageKey];
                    resolve({
                        exists: true,
                        timestamp: resultData.timestamp,
                        formData: resultData.formData
                    });
                } else {
                    resolve({ exists: false });
                }
            });
        });
    }
}

// Export for use in popup.js
window.ResultPersistence = ResultPersistence;