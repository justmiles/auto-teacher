// Perplexity API integration for AutoLinds Chrome Extension
// Handles all API calls to Perplexity AI service

class PerplexityAPI {
    constructor() {
        this.baseUrl = 'https://api.perplexity.ai';
        this.debugMode = true; // Enable debug logging
        
        // Force console logging for debugging
        console.log('[PerplexityAPI] Constructor called - Debug mode enabled');
        console.log('[PerplexityAPI] Base URL:', this.baseUrl);
    }

    // Debug logging function
    log(message, data = null) {
        // Force all logging to console for debugging
        console.log(`[PerplexityAPI] ${message}`, data || '');
        if (this.debugMode) {
            console.log(`[PerplexityAPI DEBUG] ${message}`, data || '');
        }
    }

    // Get API key from Chrome storage
    async getApiKey() {
        return new Promise((resolve) => {
            chrome.storage.sync.get(['perplexityApiKey'], (result) => {
                resolve(result.perplexityApiKey);
            });
        });
    }

    // Convert base64 to blob
    base64ToBlob(base64, mimeType) {
        const byteCharacters = atob(base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        return new Blob([byteArray], { type: mimeType });
    }

    // Upload file to Perplexity
    async uploadFile(fileBlob, fileName, apiKey) {
        this.log('=== FILE UPLOAD DEBUG START ===');
        this.log('Starting file upload', {
            fileName,
            fileSize: fileBlob.size,
            fileType: fileBlob.type,
            apiKeyLength: apiKey ? apiKey.length : 0,
            apiKeyPrefix: apiKey ? apiKey.substring(0, 10) : 'N/A'
        });
        
        const formData = new FormData();
        formData.append('file', fileBlob, fileName);

        // Log FormData details
        this.log('FormData contents:');
        for (let [key, value] of formData.entries()) {
            this.log(`  ${key}:`, value instanceof File ? `File(${value.name}, ${value.size} bytes)` : value);
        }

        const requestUrl = `${this.baseUrl}/files`;
        const requestHeaders = {
            'Authorization': `Bearer ${apiKey}`
        };

        this.log('Request details:', {
            url: requestUrl,
            method: 'POST',
            headers: requestHeaders
        });

        try {
            this.log('Making fetch request...');
            const response = await fetch(requestUrl, {
                method: 'POST',
                headers: requestHeaders,
                body: formData
            });

            this.log('Fetch completed. Response received.');
            this.log('Upload response status:', response.status);
            this.log('Upload response statusText:', response.statusText);
            this.log('Upload response ok:', response.ok);
            this.log('Upload response type:', response.type);
            this.log('Upload response url:', response.url);
            this.log('Upload response headers:', Object.fromEntries(response.headers.entries()));

            // Log the raw response text first
            this.log('Reading response text...');
            const responseText = await response.text();
            this.log('Response text length:', responseText.length);
            this.log('Upload raw response (first 500 chars):', responseText.substring(0, 500));
            
            if (responseText.length === 0) {
                this.log('WARNING: Response text is completely empty!');
                console.error('[PerplexityAPI] Empty response received from file upload API');
                console.error('[PerplexityAPI] This typically indicates:');
                console.error('[PerplexityAPI] 1. Network connectivity issues');
                console.error('[PerplexityAPI] 2. CORS policy blocking the request');
                console.error('[PerplexityAPI] 3. Invalid API endpoint or authentication');
                console.error('[PerplexityAPI] 4. Request format issues');
            }

            if (!response.ok) {
                const errorMsg = `File upload failed: ${response.status} ${response.statusText} - ${responseText}`;
                this.log('Upload failed with error:', errorMsg);
                throw new Error(errorMsg);
            }

            // Try to parse as JSON
            let result;
            try {
                this.log('Attempting to parse response as JSON...');
                result = JSON.parse(responseText);
                this.log('Upload parsed result:', result);
            } catch (parseError) {
                this.log('JSON parse error:', parseError);
                this.log('Parse error message:', parseError.message);
                console.error('[PerplexityAPI] JSON Parse Error Details:');
                console.error('[PerplexityAPI] Response text:', responseText);
                console.error('[PerplexityAPI] Parse error:', parseError);
                throw new Error(`Invalid JSON response from file upload: ${responseText.substring(0, 200)}${responseText.length > 200 ? '...' : ''}`);
            }

            this.log('=== FILE UPLOAD DEBUG END (SUCCESS) ===');
            return result;
        } catch (error) {
            this.log('=== FILE UPLOAD DEBUG END (ERROR) ===');
            this.log('Upload error details:', {
                name: error.name,
                message: error.message,
                stack: error.stack
            });
            console.error('[PerplexityAPI] File upload failed:', error);
            throw error;
        }
    }

    // Make chat completion request
    async createChatCompletion(query, fileUrl, fileName, apiKey) {
        this.log('Starting chat completion', { queryLength: query.length, fileUrl: fileUrl ? 'provided' : 'none', fileName });

        const message = {
            role: "user",
            content: [
                {
                    type: 'text',
                    text: query
                }
            ]
        };

        // Add file_url if provided
        if (fileUrl && fileName) {
            message.content.push({
                type: 'file_url',
                file_url: {
                    url: fileUrl
                },
                file_name: fileName
            });
            this.log('Added file to message:', { fileName, urlLength: fileUrl.length });
        }

        const requestBody = {
            model: "sonar-pro",
            messages: [message],
            max_tokens: 2000,
            temperature: 0.3,
            stream: true,
            buffer_size: 256
        };

        this.log('Chat completion request body:', requestBody);
        this.log('Message structure:', {
            role: message.role,
            contentItems: message.content.length,
            hasFile: message.content.some(item => item.type === 'file_url')
        });

        try {
            const response = await fetch(`${this.baseUrl}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            this.log('Chat completion response status:', response.status);
            this.log('Chat completion response headers:', Object.fromEntries(response.headers.entries()));

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Chat completion failed: ${response.status} - ${errorText}`);
            }

            // Handle streaming response
            if (!response.body) {
                throw new Error('Response body is not available for streaming');
            }

            return await this.processStreamingResponse(response);

        } catch (error) {
            this.log('Chat completion error:', error);
            throw error;
        }
    }

    // Process streaming response from Perplexity API
    async processStreamingResponse(response) {
        this.log('Processing streaming response...');
        
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullContent = '';
        let buffer = ''; // Buffer for incomplete lines across chunks
        
        try {
            while (true) {
                const { done, value } = await reader.read();
                
                if (done) {
                    this.log('Streaming completed');
                    // Process any remaining buffered content
                    if (buffer.trim()) {
                        this.processLine(buffer, fullContent);
                    }
                    break;
                }
                
                const chunk = decoder.decode(value, { stream: true });
                this.log('Received chunk:');
                this.log(chunk);
                
                // Add chunk to buffer
                buffer += chunk;
                
                // Process complete lines (ending with \n)
                const lines = buffer.split('\n');
                
                // Keep the last line in buffer (might be incomplete)
                buffer = lines.pop() || '';
                
                // Process all complete lines
                for (const line of lines) {
                    const content = this.processLine(line, fullContent);
                    if (content !== null) {
                        fullContent += content;
                        
                        // Trigger real-time update callback if available
                        if (this.onStreamUpdate) {
                            this.onStreamUpdate(content, fullContent);
                        }
                    }
                }
            }
        } finally {
            reader.releaseLock();
        }
        
        this.log('Final streaming content length:', fullContent.length);
        
        return {
            choices: [{
                message: {
                    content: fullContent
                }
            }]
        };
    }

    // Process a single line from the streaming response
    processLine(line, fullContent) {
        if (line.startsWith('data: ')) {
            const jsonStr = line.slice(6); // Remove 'data: '
            
            if (jsonStr.trim() === '[DONE]') {
                this.log('Stream marked as done');
                return null;
            }
            
            try {
                const data = JSON.parse(jsonStr);
                
                if (data.choices && data.choices[0] && data.choices[0].delta && data.choices[0].delta.content) {
                    return data.choices[0].delta.content;
                }
            } catch (parseError) {
                this.log('Failed to parse streaming line:', parseError);
                this.log('Problematic line:', line);
                // Continue processing other chunks
            }
        }
        
        return null;
    }

    // Main function to generate response using Perplexity AI
    async generateResponse(formData, docsContent) {
        try {
            this.log('Starting generateResponse', { 
                gradeLevel: formData.grade, 
                focus: formData.focus,
                rubricName: formData.rubric.name,
                contentLength: docsContent.content?.length 
            });

            // Get API key
            const apiKey = await this.getApiKey();
            if (!apiKey) {
                throw new Error('Perplexity API key not found. Please add your API key in the extension settings.');
            }
            
            this.log('API key found:', apiKey.substring(0, 10) + '...');

            // Construct the query
            let query = `Given the attached PDF rubric, review this paper at the ${formData.grade} grade 
            level and provide feedback to the author.
            
            Feedback should be presented in first person using words like "Your thesis.." or "You provided..".
            
            Adhere to the grading style as provided in the attached Rubric along with the instructions for
            the author included within the Paper content.

            If the author is incorrect, provide an exact example of what they did vs what is expected. Do not
            provide incomplete feedback.

            When providing feedback, don't reference "the rubric" or the fact that you are an LLM.

            If the author correctly adhered to a statement in the rubric, don't explicitly mention it. Focus on providing feedback
            that will improve the author's writing and adherence to the rubric, and not what they are already doing well.

            Keep the individual feedback items short.

            Format your response as follows:
            - Use a level 2 header (##) for each rubric criterion name. Include the Rubric Criterid ID if one is present.
            - Follow each header with bullet points (•) providing specific feedback for that criterion
            - Do not include scores or grades, only feedback
            - Only return the formatted results based on the rubric
            - Do not include commentary or repeat the problem you're solving

            Example format:
            ## Criterion Name
            • Specific feedback point 1
            • Specific feedback point 2  
            • Specific feedback point 3`;

            if (formData.focus && formData.focus.trim()) {
                query += `\n\nWhen providing feedback for this content, add particular focus here: ${formData.focus.trim()}`;
            }
            
            query += `\n\nPaper content to review:\n\n---\n\n${docsContent.content}`;
            
            this.log('Generated query:', query.substring(0, 500) + '...');

            this.log('Using base64 PDF data directly for file_url approach');
            
            // Use the base64 data directly (no data URL prefix needed)
            const base64Data = formData.rubric.data;
            this.log('Base64 PDF data length:', base64Data.length);

            // Make the chat completion request with file_url
            const completionResult = await this.createChatCompletion(query, base64Data, formData.rubric.name, apiKey);
            const response = completionResult.choices[0].message.content;
            
            this.log('Generated response length:', response.length);
            this.log('Generated response sample:', response.substring(0, 200) + '...');

            return response;

        } catch (error) {
            this.log('generateResponse error:', error);
            throw error;
        }
    }
}

// Export for use in popup.js
window.PerplexityAPI = PerplexityAPI;