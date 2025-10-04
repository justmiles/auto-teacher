// Tagline functionality for AutoLinds Chrome Extension

class TaglineController {
    constructor(taglineElement, taglines) {
        this.taglineElement = taglineElement;
        this.taglines = taglines;
        this.currentTaglineIndex = -1;
        this.rotationTimer = null;
    }

    // Set a random tagline from the list
    setRandomTagline() {
        if (!this.taglineElement || !this.taglines || this.taglines.length === 0) {
            return;
        }
        
        const randomIndex = Math.floor(Math.random() * this.taglines.length);
        const selectedTagline = this.taglines[randomIndex];
        
        this.taglineElement.textContent = selectedTagline;
        this.currentTaglineIndex = randomIndex;
    }

    // Handle tagline rotation on click
    rotateTagline() {
        if (!this.taglineElement || !this.taglines || this.taglines.length === 0) {
            return;
        }
        
        // Find the current tagline index if not already set
        if (this.currentTaglineIndex === -1) {
            const currentText = this.taglineElement.textContent;
            this.currentTaglineIndex = this.taglines.findIndex(tagline => tagline === currentText);
            if (this.currentTaglineIndex === -1) {
                this.currentTaglineIndex = 0; // Fallback to first tagline
            }
        }
        
        // Get next tagline (avoid repeating the same one)
        let nextIndex;
        do {
            nextIndex = Math.floor(Math.random() * this.taglines.length);
        } while (nextIndex === this.currentTaglineIndex && this.taglines.length > 1);
        
        // Update tagline with smooth transition
        this.taglineElement.style.opacity = '0.5';
        this.taglineElement.style.transform = 'translateY(2px)';
        
        setTimeout(() => {
            this.taglineElement.textContent = this.taglines[nextIndex];
            this.currentTaglineIndex = nextIndex;
            this.taglineElement.style.opacity = '1';
            this.taglineElement.style.transform = 'translateY(0)';
        }, 100);
    }

    // Start auto-rotation timer
    startAutoRotation() {
        // Clear any existing timer first
        if (this.rotationTimer) {
            clearInterval(this.rotationTimer);
        }
        
        // Start new timer for 10-second intervals
        this.rotationTimer = setInterval(() => {
            this.rotateTagline();
        }, 10000); // 10 seconds
    }

    // Stop auto-rotation timer
    stopAutoRotation() {
        if (this.rotationTimer) {
            clearInterval(this.rotationTimer);
            this.rotationTimer = null;
        }
    }

    // Setup event listeners
    attachEventListeners() {
        if (this.taglineElement) {
            this.taglineElement.addEventListener('click', () => this.rotateTagline());
        }
    }
}

// Export for use in popup.js
window.TaglineController = TaglineController;