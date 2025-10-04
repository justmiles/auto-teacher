// Settings modal functionality for AutoLinds Chrome Extension

class SettingsModal {
    constructor() {
        this.modalId = 'api-key-modal';
    }

    // Show API key modal for settings
    show() {
        // Check if modal already exists
        let existingModal = document.getElementById(this.modalId);
        if (existingModal) {
            existingModal.style.display = 'block';
            return;
        }
        
        // Create modal
        const modal = document.createElement('div');
        modal.id = this.modalId;
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.5);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
        `;
        
        // Get current API key
        chrome.storage.sync.get(['perplexityApiKey'], (result) => {
            const currentApiKey = result.perplexityApiKey || '';
            
            modal.innerHTML = `
                <div style="background: white; padding: 25px; border-radius: 8px; width: 400px; max-width: 90vw;">
                    <h3 style="margin-top: 0; color: #2c3e50;">Settings</h3>
                    <div style="margin-bottom: 15px;">
                        <label for="api-key-input" style="display: block; margin-bottom: 5px; font-weight: 500;">Perplexity API Key:</label>
                        <input type="password" id="api-key-input" value="${currentApiKey}" 
                               style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-family: monospace;"
                               placeholder="pplx-...">
                        <small style="color: #666; display: block; margin-top: 5px;">
                            Get your API key from <a href="https://www.perplexity.ai/settings/api" target="_blank" style="color: #3498db;">Perplexity AI Settings</a>
                        </small>
                    </div>
                    <div style="display: flex; gap: 10px; justify-content: flex-end;">
                        <button id="cancel-settings" style="padding: 8px 16px; border: 1px solid #ddd; background: white; border-radius: 4px; cursor: pointer;">Cancel</button>
                        <button id="save-settings" style="padding: 8px 16px; border: none; background: #27ae60; color: white; border-radius: 4px; cursor: pointer;">Save</button>
                    </div>
                </div>
            `;
            
            document.body.appendChild(modal);
            
            // Add event listeners
            document.getElementById('cancel-settings').addEventListener('click', () => {
                modal.style.display = 'none';
            });
            
            document.getElementById('save-settings').addEventListener('click', () => {
                const apiKey = document.getElementById('api-key-input').value.trim();
                
                chrome.storage.sync.set({ perplexityApiKey: apiKey }, () => {
                    // Show notification if available
                    if (window.showNotification) {
                        window.showNotification(apiKey ? 'API key saved successfully!' : 'API key removed');
                    }
                    modal.style.display = 'none';
                });
            });
            
            // Close modal when clicking outside
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            });
            
            // Focus the input field
            document.getElementById('api-key-input').focus();
        });
    }
}

// Export for use in popup.js
window.SettingsModal = SettingsModal;
