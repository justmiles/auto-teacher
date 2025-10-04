// Background service worker for AutoLinds Chrome Extension
// This handles extension lifecycle, messaging, and background tasks

console.log('AutoLinds background service worker loaded');

// Extension installation and startup
chrome.runtime.onInstalled.addListener((details) => {
    console.log('AutoLinds extension installed/updated', details);
    
    if (details.reason === 'install') {
        // First-time installation
        handleFirstInstall();
    } else if (details.reason === 'update') {
        // Extension updated
        handleExtensionUpdate(details.previousVersion);
    }
});

// Handle first installation
function handleFirstInstall() {
    console.log('Setting up AutoLinds for first time');
    
    // Set default settings
    chrome.storage.sync.set({
        AutoLindsSettings: {
            firstRun: false
        },
        AutoLindsStatus: 'Ready'
    });
    
    // Show welcome notification
    chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.svg',
        title: 'AutoLinds Installed!',
        message: 'Click the extension icon to get started with your teaching tools.'
    }, (notificationId) => {
        if (chrome.runtime.lastError) {
            console.log('Notification not supported or permission not granted');
        }
    });
}

// Handle extension updates
function handleExtensionUpdate(previousVersion) {
    console.log(`AutoLinds updated from ${previousVersion} to ${chrome.runtime.getManifest().version}`);
    
    // Migration logic for different versions can go here
    // For now, just log the update
}

// Listen for messages from popup and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('Background received message:', message);
    
    switch (message.action) {
            
            
        case 'getSettings':
            handleGetSettings(sendResponse);
            return true;
            
        case 'updateSettings':
            handleUpdateSettings(message.settings, sendResponse);
            return true;
            
        default:
            console.log('Unknown message action:', message.action);
            sendResponse({success: false, error: 'Unknown action'});
    }
});



// Settings management
function handleGetSettings(sendResponse) {
    chrome.storage.sync.get(['AutoLindsSettings'], (result) => {
        sendResponse({
            success: true,
            settings: result.AutoLindsSettings || {}
        });
    });
}

function handleUpdateSettings(newSettings, sendResponse) {
    chrome.storage.sync.set({AutoLindsSettings: newSettings}, () => {
        sendResponse({success: true, message: 'Settings updated'});
    });
}


// Keep service worker alive (important for Manifest V3)
chrome.alarms.create('keepAlive', {periodInMinutes: 1});
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'keepAlive') {
        console.log('AutoLinds service worker keepalive');
    }
});

// Cleanup when extension is disabled/uninstalled