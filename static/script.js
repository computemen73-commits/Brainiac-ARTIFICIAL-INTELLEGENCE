// ---------------- DOM Elements ----------------
const sidebar = document.querySelector('.sidebar');
const menuToggle = document.querySelector('.menu-toggle');
const closeSidebar = document.querySelector('.close-sidebar');
const menuItems = document.querySelectorAll('.menu-item');
const mainContent = document.querySelector('.main-content');
const chatView = document.getElementById('chat-view');
const searchView = document.getElementById('search-view');
const historyView = document.getElementById('history-view');
const welcomeView = document.getElementById('welcome-view');
const chatMessages = document.getElementById('chat-messages');
const messageInput = document.getElementById('message-input');
const sendButton = document.getElementById('send-button');
const searchInput = document.getElementById('search-input');
const searchButton = document.getElementById('search-button');
const searchResults = document.getElementById('search-results');
const historyList = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history-btn');
const engineButtons = document.querySelectorAll('.engine-btn');
const aboutView = document.getElementById('about-view');
const mathView = document.getElementById('math-view');





// ---------------- Typing Control Variables ----------------
let typingInterval = null;  // used for AI typing animation
let isPaused = false;       // used to pause/resume typing

// ✅ Custom identity responses for AI (Owner recognition)
function checkCreatorQuestion(userMessage) {
  const triggers = [
    "who made you", "who created you", "your creator", "your owner",
    "who built you", "who designed you", "who developed you",
    "who is behind you", "who is your boss", "your founder", "your maker",
    "who runs you", "who programmed you", "who controls you", "who is your parent"
  ];

  const normalizedMsg = userMessage.toLowerCase();
  return triggers.some(trigger => normalizedMsg.includes(trigger));
}


// ---------------- Current state ----------------
let currentEngine = 'google';
let chatHistory = JSON.parse(localStorage.getItem('neuraGlowHistory')) || [];

// ---------------- Sidebar toggle ----------------
menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('active');
});

closeSidebar.addEventListener('click', () => {
    sidebar.classList.add('collapsed');
    mainContent.classList.add('expanded');
});

// ---------------- Switch between views ----------------
menuItems.forEach(item => {
    item.addEventListener('click', () => {
        menuItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');

        chatView.style.display = 'none';
        searchView.style.display = 'none';
        historyView.style.display = 'none';
        welcomeView.style.display = 'none';

        const view = item.getAttribute('data-view');
        if (view === 'chat') {
            chatView.style.display = 'flex';
            welcomeView.style.display = 'none';
        } else if (view === 'search') {
            searchView.style.display = 'flex';
        } else if (view === 'history') {
            historyView.style.display = 'flex';
            loadHistory();
        } else if (view === 'about') {
    aboutView.style.display = 'flex';
} else if (view === 'math') {
  mathView.style.display = 'block';
}



        if (window.innerWidth <= 768) {
            sidebar.classList.remove('active');
        }
    });
});

// ---------------- Set search engine ----------------
engineButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        engineButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentEngine = btn.getAttribute('data-engine');
    });
});

// ---------------- Intent detection ----------------
function detectDirectIntent(text) {
    if (!text || typeof text !== 'string') return null;
    const t = text.toLowerCase().trim();

    const whoPatterns = [
        /\bwho (are|r) you\b/,
        /\btum (kaun|kon) ho\b/,
        /\bquien eres\b/,
        /\bqui es tu\b/,
        /\bqui (es|êtes) tu\b/,
        /\b你是谁\b/,
        /\b誰是你\b/,
        /\bआप कौन\b/,
        /\bты кто\b/,
        /\bkto ty\b/
    ];
    for (const p of whoPatterns) {
        if (p.test(t)) return "My name is BRAINIAC AI — your intelligent assistant.";
    }

    const creatorPatterns = [
        /\bwho (created|made) you\b/,
        /\btumhe kisne\b/,
        /\bkisne (tumhe|tujhe|aapko) banaya\b/,
        /\bwho is your creator\b/,
        /\bwho created u\b/,
        /\bquien te (creo|creó)\b/,
        /\bqui t'a créé\b/,
        /\b誰創造了你\b/,
        /\b谁创造了你\b/,
        /\bआपको किसने बनाया\b/,
        /\bquem te criou\b/
    ];
    for (const p of creatorPatterns) {
        if (p.test(t)) return "I was created by Abdullah and his team";
    }

    return null;
}

/// 🌟 Typing animation with fade-in + pause/resume + clean text
function showTypingThenRenderMarkdown(containerElement, markdownText, speed = 25) {
    let i = 0;
    containerElement.innerHTML = '';

    const controlBar = document.createElement('div');
    controlBar.classList.add('typing-controls');

    const pauseBtn = document.createElement('button');
    pauseBtn.textContent = '⏸ Pause';
    pauseBtn.classList.add('pause-btn');

    const resumeBtn = document.createElement('button');
    resumeBtn.textContent = '▶ Resume';
    resumeBtn.classList.add('resume-btn');
    resumeBtn.style.display = 'none';

    controlBar.appendChild(pauseBtn);
    controlBar.appendChild(resumeBtn);
    containerElement.parentElement.appendChild(controlBar);

    // Clean text before typing
    const formattedText = formatAIText(markdownText);
    const lines = formattedText.split(/<\/p>/).filter(Boolean);
    let currentLine = '';

    typingInterval = setInterval(() => {
        if (!isPaused && i < lines.length) {
            const line = document.createElement('div');
            line.classList.add('fade-line');
            line.innerHTML = lines[i] + '</p>';
            containerElement.appendChild(line);
            chatMessages.scrollTop = chatMessages.scrollHeight;
            i++;
        } else if (i >= lines.length) {
            clearInterval(typingInterval);
            controlBar.remove();
        }
    }, speed * 8);

    pauseBtn.onclick = () => {
        isPaused = true;
        pauseBtn.style.display = 'none';
        resumeBtn.style.display = 'inline-block';
    };

    resumeBtn.onclick = () => {
        isPaused = false;
        pauseBtn.style.display = 'inline-block';
        resumeBtn.style.display = 'none';
    };
}


// ---------------- Send message (main chat) ----------------
async function sendMessageToApp() {
    const message = messageInput.value.trim();
    if (message === '') return;

    // Add user message
    addMessage(message, 'user');
    messageInput.value = '';

    // Detect direct responses (identity, etc.)
    const direct = detectDirectIntent(message);
    if (direct !== null) {
        const msgDiv = addMessage('', 'ai');
        const msgText = msgDiv.querySelector('.message-content');
        showTypingEffect(msgText, direct, 30);
        saveToHistory(message, direct);
        addAIActionBar(msgDiv, direct); // ✅ Add buttons under AI quick replies
        return;
    }

    // Add typing indicator while waiting for backend
    const typingIndicator = addTypingIndicator();

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });

        const data = await response.json();

        // Remove typing indicator
        if (typingIndicator.parentNode)
            typingIndicator.parentNode.removeChild(typingIndicator);

        const reply = data.response || data.ai_response || "Sorry, I don't have an answer right now.";

       // 🧠 Create AI message and render typing + markdown
const aiDiv = addMessage('', 'ai');  // create empty AI message
const aiText = aiDiv.querySelector('.message-content');  // find inner text div
showTypingThenRenderMarkdown(aiText, reply, 20);  // typing + markdown render

// ✅ Add buttons (Copy / PDF / Share)
addAIActionBar(aiDiv, aiText);

// ✅ Save to chat history
saveToHistory(message, reply);


    } catch (error) {
        if (typingIndicator.parentNode)
            typingIndicator.parentNode.removeChild(typingIndicator);

        console.error('Error connecting to backend:', error);
        const errMsg = "I'm sorry, I'm having trouble connecting right now. Please try again later.";

        const msgDiv = addMessage('', 'ai');
        const msgText = msgDiv.querySelector('.message-content');
        showTypingEffect(msgText, errMsg, 25);
        saveToHistory(message, errMsg);
        addAIActionBar(msgDiv, errMsg);
    }
}

// ------------------------------------------------------------------
// 🧩 AI Message Action Buttons Section
// ------------------------------------------------------------------

function showTypingThenRenderMarkdown(containerElement, markdownText, speed = 25) {
    let i = 0;
    containerElement.textContent = '';

    // 🧩 Create a small control bar
    const controlBar = document.createElement('div');
    controlBar.classList.add('typing-controls');

    const pauseBtn = document.createElement('button');
    pauseBtn.textContent = '⏸ Pause';
    pauseBtn.classList.add('pause-btn');

    const resumeBtn = document.createElement('button');
    resumeBtn.textContent = '▶ Resume';
    resumeBtn.classList.add('resume-btn');
    resumeBtn.style.display = 'none'; // hide by default

    controlBar.appendChild(pauseBtn);
    controlBar.appendChild(resumeBtn);
    containerElement.parentElement.appendChild(controlBar);

    // ✅ Start typing animation
    typingInterval = setInterval(() => {
        if (!isPaused) {
            containerElement.textContent += markdownText.charAt(i) || '';
            i++;
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }

        if (i >= markdownText.length) {
            clearInterval(typingInterval);
            const rawHtml = marked.parse(markdownText);
            const safeHtml = DOMPurify.sanitize(rawHtml);
            containerElement.innerHTML = safeHtml;

            // Remove pause/resume buttons once done
            controlBar.remove();
        }
    }, speed);

    // 🧠 Pause button click
    pauseBtn.onclick = () => {
        isPaused = true;
        pauseBtn.style.display = 'none';
        resumeBtn.style.display = 'inline-block';
    };

    // ▶ Resume button click
    resumeBtn.onclick = () => {
        isPaused = false;
        pauseBtn.style.display = 'inline-block';
        resumeBtn.style.display = 'none';
    };
}


// 🧠 Add action buttons under every AI message
function addAIActionBar(messageDiv, aiText) {
    const actionBar = document.createElement('div');
    actionBar.classList.add('ai-action-bar');

    // 📋 Copy
    const copyBtn = document.createElement('button');
    copyBtn.innerHTML = '📋 Copy';
    copyBtn.onclick = () => copyToClipboard(aiText);

    // 📄 PDF
    const pdfBtn = document.createElement('button');
    pdfBtn.innerHTML = '📄 PDF';
    pdfBtn.onclick = () => convertToPDF(aiText);

    // 🔗 Share
    const shareBtn = document.createElement('button');
    shareBtn.innerHTML = '🔗 Share';
    shareBtn.onclick = () => shareMessage(aiText);

    // 🔊 Speak (new)
    const speakBtn = document.createElement('button');
    speakBtn.innerHTML = '🔊 Speak';
    speakBtn.onclick = () => speakText(aiText.textContent);

    // 🛑 Stop Voice (optional)
    const stopVoiceBtn = document.createElement('button');
    stopVoiceBtn.innerHTML = '🔇 Stop';
    stopVoiceBtn.onclick = () => stopSpeaking();

    // Add buttons to bar
    actionBar.appendChild(copyBtn);
    actionBar.appendChild(pdfBtn);
    actionBar.appendChild(shareBtn);
    actionBar.appendChild(speakBtn);
    actionBar.appendChild(stopVoiceBtn);

    // Add under AI message
    messageDiv.appendChild(actionBar);
}


// 🗣 Speak the text aloud
function speakText(text) {
    // Stop any ongoing speech first
    window.speechSynthesis.cancel();

    if (!text || text.trim() === '') {
        alert('Nothing to speak!');
        return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US'; // I can change to 'ur-PK' for Urdu or 'hi-IN' for Hindi
    utterance.rate = 1; // speed (0.1 – 2)
    utterance.pitch = 1;
    utterance.volume = 1;

    window.speechSynthesis.speak(utterance);
}

// 🔇 Stop speaking
function stopSpeaking() {
    window.speechSynthesis.cancel();
}


// ------------------- COPY FUNCTION -------------------
function copyToClipboard(text) {
    const plainText = typeof text === 'string' ? text : text.textContent || '';
    navigator.clipboard.writeText(plainText).then(() => {
        alert("✅ Copied to clipboard!");
    }).catch(() => {
        alert("❌ Failed to copy text.");
    });
}

// ==================== PDF FEATURE FINAL FIX ====================
function convertToPDF(aiTextElement) {
    if (!aiTextElement) {
        alert("⚠️ AI response element not found!");
        return;
    }

    const waitForContent = setInterval(() => {
        const content = aiTextElement.innerText?.trim();

        // ✅ check if AI has written some real text
        if (content && content.length > 10 && !content.includes("Brainiac is typing.(wait for a sec...)")) {
            clearInterval(waitForContent);
            generatePDF(content);
        }
    }, 600);

    // Stop waiting after 10 seconds (failsafe)
    setTimeout(() => clearInterval(waitForContent), 10000);
}

function generatePDF(content) {
    if (!content || content.trim() === "") {
        alert("⚠️ No AI response found to export!");
        return;
    }

    const wrapper = document.createElement("div");
    wrapper.innerHTML = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; padding: 25px; max-width: 700px;">
            <h2 style="color: #0078D7; display: flex; align-items: center; gap: 8px;">
                🧠 BRAINIAC AI Response
            </h2>
            <hr style="margin: 10px 0 20px 0; border: 0; height: 1px; background: #ccc;">
            <div style="font-size: 14px; line-height: 1.6; color: #111; white-space: pre-wrap;">
                ${content}
            </div>
            <hr style="margin: 20px 0; border: 0; height: 1px; background: #eee;">
            <p style="font-size: 12px; color: #555; text-align: right;">
                Generated by BRAINIAC AI • ${new Date().toLocaleString()}
            </p>
        </div>
    `;

    const opt = {
        margin: 0.5,
        filename: `NeuraGlow_Response_${Date.now()}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
    };

    // 📦 Ensure html2pdf is loaded first
    if (typeof html2pdf === 'undefined') {
        const script = document.createElement('script');
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
        script.onload = () => html2pdf().set(opt).from(wrapper).save();
        document.body.appendChild(script);
    } else {
        html2pdf().set(opt).from(wrapper).save();
    }
}



// ------------------- SHARE FUNCTION -------------------
function shareMessage(text) {
    const plainText = typeof text === 'string' ? text : text.textContent || '';
    if (navigator.share) {
        navigator.share({
            title: 'BRAINIAC AI RESPONSE',
            text: plainText
        }).catch(() => alert("❌ Share canceled."));
    } else {
        alert("Sharing not supported on this browser.");
    }
}


// ---------------- Typing Indicator ----------------
function addTypingIndicator() {
    const typingDiv = document.createElement('div');
    typingDiv.classList.add('message', 'ai-message');
    typingDiv.id = 'typing-indicator';

    const typingText = document.createElement('div');
    typingText.innerHTML = '<span class="loading"></span> Brainiac is typing.(wait for a sec...)';
    typingDiv.appendChild(typingText);

    chatMessages.appendChild(typingDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return typingDiv;
}

// ---------------- Typing + Markdown Rendering ----------------
function showTypingThenRenderMarkdown(containerElement, markdownText, speed = 25) {
  let i = 0;
  containerElement.textContent = '';

  const interval = setInterval(() => {
    // ⏸️ Stop typing if paused
    if (isPaused) return;

    containerElement.textContent += markdownText.charAt(i) || '';
    i++;
    chatMessages.scrollTop = chatMessages.scrollHeight;

    if (i >= markdownText.length) {
      clearInterval(interval);
      const rawHtml = marked.parse(markdownText);
      const safeHtml = DOMPurify.sanitize(rawHtml);
      containerElement.innerHTML = safeHtml;
    }
  }, speed);
}


// 🔧 Function: Clean and format AI responses (removes markdown + markdown-style text)
function formatAIText(text) {
    return text
        // Remove Markdown symbols (#, *, |, etc.)
        .replace(/[#*_`>|]/g, '')
        .replace(/\$/g, '') 
        .replace(/\|/g, '')
        .replace(/:+/g, '')

        // Remove Markdown heading prefixes written as text (like "## " or "### ")
        .replace(/\n?\s*#{1,6}\s*/g, '')

        // Remove explicit "##", "###" words that AI sometimes prints literally
        .replace(/(^|\n)\s*(?:##+|###|##|#)\s*/g, '')

        // Convert lines starting with bullet points into bullet paragraphs
        .replace(/\n\s*(?:\*|-|\d+\.)\s*(.*)/g, '<p>• $1</p>')

        // Remove leftover markdown table rows
        .replace(/\n?\s*\|.*\|\s*\n?/g, '')

        // Remove "### Something" still left as text
        .replace(/###\s*/g, '')
        .replace(/##\s*/g, '')

        // Replace multiple newlines with spacing
        .replace(/\n{2,}/g, '<br><br>')
        .replace(/\n/g, '<br>')

        // Trim extra spaces
        .trim();
}





// ---------------- Add Message (Markdown-rendered for AI) ----------------
function addMessage(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', sender === 'user' ? 'user-message' : 'ai-message');

    const messageText = document.createElement('div');
    messageText.classList.add('message-content');

   if (sender === 'ai') {
    const formattedText = formatAIText(text || '');
    const safeHtml = DOMPurify.sanitize(formattedText);
    messageText.innerHTML = safeHtml;
    messageDiv.classList.add('fade-in');
}
 else {
        // ✅ User message → plain text
        messageText.textContent = text;
    }

    // 🕒 Add message time
    const messageTime = document.createElement('div');
    messageTime.classList.add('message-time');
    messageTime.textContent = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
    });

    messageDiv.appendChild(messageText);
    messageDiv.appendChild(messageTime);
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return messageDiv;
}


/// ---------------- Chat History ----------------

function saveToHistory(userMessage, aiMessage) {
    const conversation = {
        id: Date.now(),
        date: new Date().toLocaleDateString(),
        userMessage: userMessage,
        aiMessage: aiMessage,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    chatHistory.unshift(conversation);
    if (chatHistory.length > 50) {
        chatHistory = chatHistory.slice(0, 50);
    }
    localStorage.setItem('neuraGlowHistory', JSON.stringify(chatHistory));
}

function loadHistory() {
    const historyList = document.getElementById('history-list');
    if (!historyList) return;
    
    historyList.innerHTML = '';
    
    if (chatHistory.length === 0) {
        historyList.innerHTML = '<div class="history-item"><div class="history-preview">No chat history yet. Start a conversation with NeuraGlow!</div></div>';
        return;
    }
    
    chatHistory.forEach(item => {
        const historyItem = document.createElement('div');
        historyItem.classList.add('history-item');
        historyItem.innerHTML = `
            <div class="history-date">${item.date} at ${item.timestamp}</div>
            <div class="history-preview">${escapeHtml(item.userMessage.substring(0, 100))}${item.userMessage.length > 100 ? '...' : ''}</div>
        `;
        
        historyItem.addEventListener('click', () => {
            // Switch to chat view
            const menuItems = document.querySelectorAll('.menu-item');
            const chatView = document.getElementById('chat-view');
            const searchView = document.getElementById('search-view');
            const historyView = document.getElementById('history-view');
            const welcomeView = document.getElementById('welcome-view');
            const chatMessages = document.getElementById('chat-messages');
            
            if (menuItems && chatView && searchView && historyView && welcomeView && chatMessages) {
                menuItems.forEach(i => i.classList.remove('active'));
                if (menuItems[0]) menuItems[0].classList.add('active');
                
                chatView.style.display = 'flex';
                searchView.style.display = 'none';
                historyView.style.display = 'none';
                welcomeView.style.display = 'none';
                
                chatMessages.innerHTML = '';
                addMessageToChat(item.userMessage, 'user');
                addMessageToChat(item.aiMessage, 'ai');
            }
        });
        
        historyList.appendChild(historyItem);
    });
}

function clearHistory() {
    if (confirm("Are you sure you want to clear all chat history? This action cannot be undone.")) {
        chatHistory = [];
        localStorage.removeItem('neuraGlowHistory');
        loadHistory();
        
        // Show success notification
        showNotification('Chat history cleared successfully!', 'success');
    }
}

// Utility function to escape HTML
function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Function to add message to chat (make sure this exists)
function addMessageToChat(message, sender) {
    const chatMessages = document.getElementById('chat-messages');
    if (!chatMessages) return;
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message fade-in`;
    
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    messageDiv.innerHTML = `
        <div class="message-content">${message}</div>
        <div class="message-time">${timestamp}</div>
    `;
    
    chatMessages.appendChild(messageDiv);
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Function to show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        background: ${type === 'success' ? '#00ff88' : '#00fff7'};
        color: #000;
        border-radius: 8px;
        font-weight: bold;
        z-index: 10000;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Initialize history when page loads
document.addEventListener('DOMContentLoaded', function() {
    loadHistory();
    
    // Add event listener to clear history button
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener('click', clearHistory);
    }
    
    // Add event listener to history menu item
    const historyMenuItem = document.querySelector('[data-view="history"]');
    if (historyMenuItem) {
        historyMenuItem.addEventListener('click', function() {
            // Reload history when history view is opened
            setTimeout(loadHistory, 100);
        });
    }
});

// ---------------- Search Functionality ----------------
async function doSearch() {
    const query = searchInput.value.trim();
    if (!query) return;

    searchResults.innerHTML = '<div class="loading"></div> Searching...';
    const truncate = (s, n = 220) => (s && s.length > n) ? s.slice(0, n).trim() + '…' : (s || '');
    const renderResults = (results, engineName) => {
        if (!results || !results.length) {
            searchResults.innerHTML = `
                <div class="search-result">
                    <div class="result-snippet">No results found.</div>
                    <button class="real-btn" onclick="openRealSearch('${engineName}', '${query}')">
                        Search on ${engineName} in Real 🔍
                    </button>
                </div>`;
            return;
        }
        searchResults.innerHTML = results.map(item => {
            const title = item.title || item.name || item.url || 'Untitled';
            const url = item.url || item.link || '#';
            const snippet = truncate(item.snippet || item.description || '');
            return `
                <div class="search-result">
                    <div class="result-title"><a href="${url}" target="_blank">${title}</a></div>
                    <div class="result-url"><a href="${url}" target="_blank">${url}</a></div>
                    ${snippet ? `<div class="result-snippet">${snippet}</div>` : ''}
                </div>`;
        }).join('') + `
            <div class="real-search-option">
                <button class="real-btn" onclick="openRealSearch('${engineName}', '${query}')">
                    Search on ${engineName} in Real 🔎
                </button>
            </div>`;
    };

    const fetchWithTimeout = (resource, options = {}) => {
        const { timeout = 7000 } = options;
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeout);
        return fetch(resource, { ...options, signal: controller.signal }).finally(() => clearTimeout(id));
    };

    try {
        if (currentEngine === "google") {
            const googleUrl = `https://www.googleapis.com/customsearch/v1?key=YOUR_GOOGLE_API_KEY&cx=YOUR_CUSTOM_SEARCH_ID&q=${encodeURIComponent(query)}`;
            const res = await fetchWithTimeout(googleUrl, { timeout: 7000 });
            if (res.ok) {
                const json = await res.json();
                const items = json.items || [];
                const googleResults = items.map(i => ({
                    title: i.title,
                    url: i.link,
                    snippet: i.snippet
                }));
                renderResults(googleResults, 'Google');
                return;
            }
        }
        if (currentEngine === "bing") {
            const bingUrl = `https://api.bing.microsoft.com/v7.0/search?q=${encodeURIComponent(query)}`;
            const res = await fetchWithTimeout(bingUrl, {
                headers: { "Ocp-Apim-Subscription-Key": "YOUR_BING_API_KEY" },
                timeout: 7000
            });
            if (res.ok) {
                const json = await res.json();
                const webPages = json.webPages?.value || [];
                const bingResults = webPages.map(i => ({
                    title: i.name,
                    url: i.url,
                    snippet: i.snippet
                }));
                renderResults(bingResults, 'Bing');
                return;
            }
        }

        // Fallback to Wikipedia + DuckDuckGo
        const wikiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`;
        const wikiRes = await fetchWithTimeout(wikiUrl, { timeout: 5000 });
        let results = [];
        if (wikiRes.ok) {
            const wikiJson = await wikiRes.json();
            if (wikiJson && wikiJson.extract) {
                results.push({
                    title: wikiJson.title,
                    url: wikiJson.content_urls?.desktop?.page,
                    snippet: wikiJson.extract
                });
            }
        }

        const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_redirect=1`;
        const ddgRes = await fetchWithTimeout(ddgUrl, { timeout: 5000 });
        if (ddgRes.ok) {
            const ddg = await ddgRes.json();
            if (ddg.AbstractText && ddg.AbstractURL) {
                results.push({
                    title: ddg.Heading,
                    url: ddg.AbstractURL,
                    snippet: ddg.AbstractText
                });
            }
        }
        renderResults(results, currentEngine === 'google' ? 'Google' : currentEngine === 'bing' ? 'Bing' : 'the Web');
    } catch (err) {
        console.error('Search error:', err);
        searchResults.innerHTML = `
            <div class="search-result">
                <div class="result-snippet">Search failed. Try again.</div>
                <button class="real-btn" onclick="openRealSearch('${currentEngine}', '${query}')">
                    Search on ${currentEngine} in Real 🔍
                </button>
            </div>`;
    }

    

}

function openRealSearch(engine, query) {
    const q = encodeURIComponent(query);
    if (engine.toLowerCase() === 'google') window.open(`https://www.google.com/search?q=${q}`, '_blank');
    else if (engine.toLowerCase() === 'bing') window.open(`https://www.bing.com/search?q=${q}`, '_blank');
    else window.open(`https://duckduckgo.com/?q=${q}`, '_blank');

    // 📂 File Upload Handler
const fileInput = document.getElementById('file-input');

fileInput.addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  // 🟦 Show file name in chat
  addMessage(`📎 Uploaded: ${file.name}`, 'user');

  // 🖼️ If it's an image, show preview
  if (file.type.startsWith('image/')) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = document.createElement('img');
      img.src = e.target.result;
      img.style.maxWidth = '200px';
      img.style.borderRadius = '10px';
      addMessage(img.outerHTML, 'user');
    };
    reader.readAsDataURL(file);
  } 
  // 📄 If it's text or PDF
  else if (file.type === 'text/plain' || file.type === 'application/pdf') {
    addMessage('📄 File uploaded successfully. AI will read it soon...', 'ai');
    // You can later connect this to your backend for file analysis
  }

  // Reset file input
  fileInput.value = '';
});


}





// ---------------- Event Listeners ----------------
sendButton.addEventListener('click', sendMessageToApp);
messageInput.addEventListener('keypress', e => { if (e.key === 'Enter') sendMessageToApp(); });
searchButton.addEventListener('click', doSearch);
searchInput.addEventListener('keypress', e => { if (e.key === 'Enter') doSearch(); });
clearHistoryBtn.addEventListener('click', clearHistory);

window.addEventListener('load', () => {
    chatView.style.display = 'none';
    searchView.style.display = 'none';
    historyView.style.display = 'none';
    welcomeView.style.display = 'flex';
    const storedHistory = localStorage.getItem('neuraGlowHistory');
    if (storedHistory) chatHistory = JSON.parse(storedHistory);
});
// 🎤 Speech-to-Text Integration
document.addEventListener("DOMContentLoaded", () => {
  const micButton = document.getElementById("mic-button");
  const inputField = document.getElementById("message-input");

  // ✅ Check browser support
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    console.warn("Speech recognition not supported in this browser.");
    micButton.style.display = "none";
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.continuous = false;

  micButton.addEventListener("click", () => {
    if (micButton.classList.contains("listening")) {
      recognition.stop();
      micButton.classList.remove("listening");
    } else {
      recognition.start();
      micButton.classList.add("listening");
    }
  });

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    inputField.value = transcript;
  };

  recognition.onend = () => {
    micButton.classList.remove("listening");
  };

  recognition.onerror = (event) => {
    console.error("Speech recognition error:", event.error);
    micButton.classList.remove("listening");
  };

 


});

{ // ---------------- 🎛 Typing Pause / Resume Controls ----------------
let isPaused = false;

const pauseBtn = document.getElementById("pause-btn");
const resumeBtn = document.getElementById("resume-btn");

if (pauseBtn && resumeBtn) {
  // 🧠 Pause button click
  pauseBtn.onclick = () => {
    isPaused = true;
    pauseBtn.style.display = "none";
    resumeBtn.style.display = "inline-block";
  };

  // ▶ Resume button click
  resumeBtn.onclick = () => {
    isPaused = false;
    pauseBtn.style.display = "inline-block";
    resumeBtn.style.display = "none";
  };
}}


/* ================= NGMath: Maths Practise (Quick/ Duel / Sniper) ================= */
const NGMath = (function(){
  // config
  const quickTotal = 20;

  // DOM refs
  const mathView = document.getElementById('math-view');
  const modeBtns = document.querySelectorAll('.math-mode-btn');

  // Quick
  const quick = {
    panel: document.getElementById('mode-quick'),
    scoreEl: document.getElementById('quick-score'),
    qnumEl: document.getElementById('quick-qnum'),
    totalEl: document.getElementById('quick-total'),
    timerEl: document.getElementById('quick-timer'),
    questionEl: document.getElementById('quick-question'),
    input: document.getElementById('quick-answer'),
    startBtn: document.getElementById('quick-start'),
    submitBtn: document.getElementById('quick-submit'),
    skipBtn: document.getElementById('quick-skip'),
    resetBtn: document.getElementById('quick-reset'),
    feedback: document.getElementById('quick-feedback'),

    state: { score:0, qnum:0, time:0, current:null, timerId:null, running:false }
  };

  // Duel
  const duel = {
    panel: document.getElementById('mode-duel'),
    qEl: document.getElementById('duel-question'),
    ansInput: document.getElementById('duel-answer'),
    youBar: document.getElementById('you-bar'),
    aiBar: document.getElementById('ai-bar'),
    youScoreEl: document.getElementById('duel-score'),
    aiScoreEl: document.getElementById('duel-ai-score'),
    startBtn: document.getElementById('duel-start'),
    submitBtn: document.getElementById('duel-submit'),
    resetBtn: document.getElementById('duel-reset'),
    feedback: document.getElementById('duel-feedback'),
    state: { you:0, ai:0, current:null, running:false }
  };

  // Sniper
  const sniper = {
    panel: document.getElementById('mode-sniper'),
    qEl: document.getElementById('sniper-question'),
    choicesEl: document.getElementById('sniper-choices'),
    scoreEl: document.getElementById('sniper-score'),
    livesEl: document.getElementById('sniper-lives'),
    startBtn: document.getElementById('sniper-start'),
    resetBtn: document.getElementById('sniper-reset'),
    feedback: document.getElementById('sniper-feedback'),
    state: { score:0, lives:3, current:null, running:false }
  };

  // Utilities
  function randInt(min, max){ return Math.floor(Math.random()*(max-min+1))+min; }

  function generateQuestion(difficulty = 'easy'){
    // returns {qText, answer}
    // difficulty influences ranges
    const ops = ['+','-','×','÷'];
    const op = ops[randInt(0, ops.length-1)];
    let a,b,ans;
    if (op === '+'){ a = randInt(1,50); b = randInt(1,50); ans = a + b; }
    if (op === '-'){ a = randInt(1,60); b = randInt(1,a); ans = a - b; }
    if (op === '×'){ a = randInt(2,12); b = randInt(2,12); ans = a * b; }
    if (op === '÷'){
      b = randInt(2,12); ans = randInt(2,12); a = b * ans;
    }
    return { qText:`${a} ${op} ${b} = ?`, answer: ans };
  }

  // UI mode switch
  modeBtns.forEach(b=>{
    b.addEventListener('click', ()=>{
      modeBtns.forEach(x=>x.classList.remove('active'));
      b.classList.add('active');
      const mode = b.getAttribute('data-mode');
      // hide all
      document.querySelectorAll('#math-area .mode-panel').forEach(p=>p.style.display='none');
      if (mode === 'quick') quick.panel.style.display = 'block';
      if (mode === 'duel') duel.panel.style.display = 'block';
      if (mode === 'sniper') sniper.panel.style.display = 'block';
    });
  });

  /* ---------------- Quick Solve functions ---------------- */
  function quickNext(){
    const st = quick.state;
    if (st.qnum >= quickTotal){ quickEnd(); return; }
    st.qnum++; quick.qnumEl.textContent = st.qnum;
    st.current = generateQuestion();
    quick.questionEl.textContent = st.current.qText;
    quick.input.value = '';
    st.time = 10;
    quick.timerEl.textContent = st.time;
    if (st.timerId) clearInterval(st.timerId);
    st.timerId = setInterval(()=>{
      st.time--;
      quick.timerEl.textContent = st.time;
      if (st.time <= 0){ clearInterval(st.timerId); quick.handleTimeout(); }
    },1000);
  }

  quick.handleTimeout = function(){
    quick.feedback.textContent = '⏳ Time up! The correct answer was ' + quick.state.current.answer;
    // small penalty: no score
    setTimeout(()=>{ if (quick.state.qnum < quickTotal) quickNext(); else quickEnd(); },1200);
  };

  quick.submit = function(){
    const st = quick.state;
    if (!st.current) return;
    const val = Number(quick.input.value);
    if (isNaN(val)) { quick.feedback.textContent='Please enter a number'; return; }
    clearInterval(st.timerId);
    if (val === st.current.answer){
      st.score++; quick.scoreEl.textContent = st.score;
      quick.feedback.textContent = '✅ Correct!';
    } else {
      quick.feedback.textContent = `❌ Wrong — correct: ${st.current.answer}`;
    }
    setTimeout(()=>{ if (st.qnum < quickTotal) quickNext(); else quickEnd(); },700);
  };

  function quickStart(){
    quick.state.score = 0; quick.state.qnum = 0;
    quick.scoreEl.textContent = 0; quick.qnumEl.textContent = 0;
    quick.totalEl.textContent = quickTotal;
    quick.feedback.textContent = '';
    quick.state.running = true;
    quickNext();
  }

  function quickReset(){
    clearInterval(quick.state.timerId);
    quick.state = { score:0, qnum:0, time:0, current:null, timerId:null, running:false };
    quick.scoreEl.textContent = 0; quick.qnumEl.textContent = 0; quick.timerEl.textContent = 10;
    quick.questionEl.textContent = ''; quick.input.value = ''; quick.feedback.textContent = '';
  }

  /* ---------------- Duel functions ---------------- */
  function duelGenerateRound(){
    duel.state.current = generateQuestion();
    duel.qEl.textContent = duel.state.current.qText;
    duel.ansInput.value = '';
    duel.feedback.textContent = '';
  }

  function duelStart(){
    duel.state.you = 0; duel.state.ai = 0;
    duel.youScoreEl.textContent = 0; duel.aiScoreEl.textContent = 0;
    duel.youBar.style.width = '0%'; duel.aiBar.style.width = '0%';
    duel.state.running = true;
    duelGenerateRound();
  }

  function duelSubmit(){
    if (!duel.state.current) return;
    const your = Number(duel.ansInput.value);
    const correct = duel.state.current.answer;
    // AI answer (simulate)
    const aiDelay = randInt(300, 1400) + (100 * Math.max(0, (duel.state.ai - duel.state.you)));
    // sometimes AI makes mistake — dynamic
    const aiWillBeCorrect = Math.random() < 0.85; // 85% accuracy
    setTimeout(()=>{
      const aiAns = aiWillBeCorrect ? correct : correct + randInt(-3,3);
      if (aiAns === correct) {
        duel.state.ai++;
        duel.aiScoreEl.textContent = duel.state.ai;
      }
      duel.aiBar.style.width = Math.min(100, (duel.state.ai/10)*100) + '%';
      // now evaluate user
      if (your === correct){
        duel.state.you++;
        duel.youScoreEl.textContent = duel.state.you;
        duel.youBar.style.width = Math.min(100, (duel.state.you/10)*100) + '%';
        duel.feedback.textContent = '✅ You were correct!';
      } else {
        duel.feedback.textContent = `❌ You were wrong. Correct: ${correct}`;
      }

      if (duel.state.you >= 10 || duel.state.ai >= 10){
        duelEnd();
      } else {
        duelGenerateRound();
      }
    }, aiDelay);
  }

  function duelEnd(){
    duel.state.running = false;
    const winner = duel.state.you > duel.state.ai ? 'You win! 🎉' : 'AI wins — try again!';
    duel.feedback.textContent = `🏁 Game over — ${winner} (You:${duel.state.you} AI:${duel.state.ai})`;
  }

  function duelReset(){
    duel.state = { you:0, ai:0, current:null, running:false };
    duel.qEl.textContent = ''; duel.ansInput.value=''; duel.feedback.textContent='';
    duel.youScoreEl.textContent='0'; duel.aiScoreEl.textContent='0'; duel.youBar.style.width='0%'; duel.aiBar.style.width='0%';
  }

  /* ---------------- Sniper functions ---------------- */
  function sniperRound(){
    const q = generateQuestion();
    sniper.state.current = q;
    sniper.qEl.textContent = q.qText;
    sniper.choicesEl.innerHTML = '';
    // make 3 distractors + correct
    const choices = new Set(); choices.add(q.answer);
    while (choices.size < 4){
      let d = q.answer + randInt(-12,12);
      if (d === q.answer) continue;
      choices.add(d);
    }
    const arr = Array.from(choices).sort(()=>Math.random()-0.5);
    arr.forEach(val=>{
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.textContent = val;
      btn.onclick = ()=> {
        if (!sniper.state.running) return;
        if (val === q.answer){
          sniper.state.score++; sniper.scoreEl.textContent = sniper.state.score;
          sniper.feedback.textContent = '🎯 Nice shot!';
        } else {
          sniper.state.lives--; sniper.livesEl.textContent = sniper.state.lives;
          sniper.feedback.textContent = `💥 Missed! Correct was ${q.answer}`;
        }
        if (sniper.state.lives <= 0){
          sniperEnd();
        } else {
          setTimeout(sniperRound, 700);
        }
      };
      sniper.choicesEl.appendChild(btn);
    });
  }

  function sniperStart(){
    sniper.state.score = 0; sniper.state.lives = 3; sniper.state.running = true;
    sniper.scoreEl.textContent = 0; sniper.livesEl.textContent = 3;
    sniper.feedback.textContent = '';
    sniperRound();
  }

  function sniperEnd(){
    sniper.state.running = false;
    sniper.feedback.textContent = `🏁 Game over — Score: ${sniper.state.score}`;
  }

  function sniperReset(){
    sniper.state = { score:0, lives:3, current:null, running:false };
    sniper.scoreEl.textContent = 0; sniper.livesEl.textContent = 3;
    sniper.qEl.textContent=''; sniper.choicesEl.innerHTML=''; sniper.feedback.textContent='';
  }

  /* ---------------- Event wiring ---------------- */
  // Quick
  quick.startBtn.addEventListener('click', quickStart);
  quick.submitBtn.addEventListener('click', quick.submit);
  quick.skipBtn.addEventListener('click', ()=>{ clearInterval(quick.state.timerId); quick.handleTimeout(); });
  quick.resetBtn.addEventListener('click', quickReset);
  quick.input.addEventListener('keyup', (e)=>{ if (e.key === 'Enter') quick.submit(); });

  // Duel
  duel.startBtn.addEventListener('click', duelStart);
  duel.submitBtn.addEventListener('click', duelSubmit);
  duel.resetBtn.addEventListener('click', duelReset);
  duel.ansInput.addEventListener('keyup', (e)=>{ if (e.key === 'Enter') duelSubmit(); });

  // Sniper
  sniper.startBtn.addEventListener('click', sniperStart);
  sniper.resetBtn.addEventListener('click', sniperReset);

  // Return public small api
  return {
    show: function(){ mathView.style.display='block'; },
    hide: function(){ mathView.style.display='none'; },
    resetAll: function(){ quickReset(); duelReset(); sniperReset(); }
  };
})(); 


/// ====== TAB SWITCHING + SHOW VIEW helper ======
const views = Array.from(document.querySelectorAll('.view'));

// helper to show a view by id (e.g. "chat-view", "web-search-view")
function showView(viewId) {
  // hide all
  views.forEach(v => v.style.display = 'none');

  // show requested
  const selected = document.getElementById(viewId);
  if (!selected) return;
  selected.style.display = 'flex';

  // add nice enter animation classes if you use them in CSS
  selected.classList.add('active-view', 'fade-in');
  setTimeout(() => selected.classList.remove('fade-in'), 600);

  // update active class on menu items (if they have data-view)
  menuItems.forEach(mi => {
    const dv = mi.getAttribute('data-view');
    if (dv && `${dv}-view` === viewId) mi.classList.add('active');
    else mi.classList.remove('active');
  });
}

// wire menu items (each `.menu-item` should have data-view="chat" etc.)
menuItems.forEach(item => {
  item.addEventListener('click', () => {
    const target = item.getAttribute('data-view');
    if (!target) return;
    showView(`${target}-view`);
  });
});

// Optional: if you have specific menu-item IDs like #menu-websearch you can also map them:
// document.getElementById("menu-websearch")?.addEventListener("click", () => showView("web-search-view"));


// ====== WEB SEARCH UI LOGIC ======
const webSearchInput = document.getElementById("web-query");
const webSearchBtn   = document.getElementById("web-search-btn");
const webResultsDiv  = document.getElementById("web-results");

// Guard if elements missing
if (webSearchBtn && webSearchInput && webResultsDiv) {
  webSearchBtn.addEventListener("click", handleWebSearch);
  webSearchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") handleWebSearch();
  });
}

function handleWebSearch() {
  const query = webSearchInput?.value?.trim();
  if (!query) return;

  // show loading state
  webResultsDiv.innerHTML = `
    <div class="loading-state">
      <p><i class="fas fa-circle-notch fa-spin"></i> Searching the web...</p>
    </div>
  `;

  fetchWebResults(query);
}

async function fetchWebResults(query) {
  try {
    // DuckDuckGo Instant Answer API (no key)
    const res = await fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`
    );
    const data = await res.json();

    // Build results HTML (nice, limited to first 6)
    let html = `<h3>🔍 Results for "${escapeHtml(query)}"</h3>`;

    const items = [];
    // DuckDuckGo returns RelatedTopics (sometimes nested arrays)
    (data.RelatedTopics || []).forEach(rt => {
      if (rt.Topics && Array.isArray(rt.Topics)) {
        rt.Topics.forEach(t => items.push(t));
      } else {
        items.push(rt);
      }
    });

    if (items.length === 0 && data.AbstractURL) {
      // fallback to abstract
      items.push({ Text: data.AbstractText || data.Heading || query, FirstURL: data.AbstractURL });
    }

    if (items.length === 0) {
      webResultsDiv.innerHTML = `<p>No web results found for "${escapeHtml(query)}".</p>`;
      return;
    }

    html += `<ul>`;
    items.slice(0, 6).forEach(it => {
      // some items may have "Text" and "FirstURL"
      const text = it.Text || it.Name || it.Result || '';
      const url  = it.FirstURL || it.FirstURL || (it.Result ? extractUrlFromResult(it.Result) : '#');
      if (text && url) {
        html += `<li class="web-result-item">
                  <a href="${url}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>
                  <div class="result-meta"><a class="result-link" href="${url}" target="_blank" rel="noopener noreferrer">${shortenUrl(url)}</a></div>
                 </li>`;
      }
    });
    html += `</ul>`;

    webResultsDiv.innerHTML = html;
  } catch (err) {
    console.error(err);
    if (webResultsDiv) webResultsDiv.innerHTML = `<p>⚠️ Error fetching web results. Try again later.</p>`;
  }
}


// ====== small helpers ======
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function shortenUrl(u) {
  try {
    const url = new URL(u);
    return url.hostname + (url.pathname.length > 1 ? url.pathname.slice(0, 20) + (url.pathname.length>20? '…': '') : '');
  } catch {
    return u;
  }
}

// DuckDuckGo sometimes returns a small HTML snippet in `Result`; extract first href
function extractUrlFromResult(resultHtml) {
  try {
    const m = resultHtml.match(/href="([^"]+)"/i);
    return m ? m[1] : '#';
  } catch { return '#'; }
}


let ws, micStream, mediaRecorder;

const startBtn = document.getElementById("start-voice");
const endBtn   = document.getElementById("end-voice");
const statusEl = document.getElementById("voice-status");

startBtn.onclick = async () => {
  startBtn.disabled = true;
  endBtn.disabled = false;
  statusEl.textContent = "🔄 Connecting to Brainiac...";

  // open websocket to Flask
  ws = new WebSocket("wss://yourdomain.com/voice");
  ws.binaryType = "arraybuffer";

  ws.onopen = async () => {
    statusEl.textContent = "🎙️ Link active – speak!";
    micStream = await navigator.mediaDevices.getUserMedia({ audio:true });
    const audioCtx = new AudioContext();
    const source = audioCtx.createMediaStreamSource(micStream);
    const dest = audioCtx.createMediaStreamDestination();
    source.connect(dest);

    mediaRecorder = new MediaRecorder(dest.stream, { mimeType:"audio/webm" });
    mediaRecorder.ondataavailable = e => ws.send(e.data);
    mediaRecorder.start(250); // send every 250 ms
  };

  ws.onmessage = (event) => {
    // receive Brainiac's audio and play it
    const audioBlob = new Blob([event.data], { type:"audio/mp3" });
    const url = URL.createObjectURL(audioBlob);
    const audio = new Audio(url);
    audio.play();
  };

  ws.onclose = () => stopVoice();
};

endBtn.onclick = () => {
  ws?.close();
  stopVoice();
};

function stopVoice(){
  mediaRecorder?.stop();
  micStream?.getTracks().forEach(t => t.stop());
  startBtn.disabled = false;
  endBtn.disabled = true;
  statusEl.textContent = "🛑 Call ended.";
}
