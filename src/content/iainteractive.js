// iainteractive.js - Sistema de IA Interativa com ChatGPT
(() => {
    console.log("🤖 IA Interativa carregando...");

    // Aguarda o sistema principal estar pronto
    const waitForMainSystem = () => {
        return new Promise((resolve) => {
            const checkInterval = setInterval(() => {
                const sidebar = document.getElementById("typebot-whatsapp-sidebar");
                if (sidebar) {
                    clearInterval(checkInterval);
                    resolve();
                }
            }, 100);
        });
    };

    // ================== SISTEMA DE IA INTERATIVA ==================
    class IAInteractive {
        constructor() {
            this.API_KEY_STORAGE = "chatgptApiKey";
            this.SCRIPT_STORAGE = "chatgptScript";
            this.MODEL_STORAGE = "chatgptModel";
            this.apiKey = "";
            this.script = "";
            this.model = "gpt-3.5-turbo";
            this.isProcessing = false;
        }

        async init() {
            const result = await chrome.storage.sync.get([
                this.API_KEY_STORAGE,
                this.SCRIPT_STORAGE,
                this.MODEL_STORAGE
            ]);
            
            this.apiKey = result[this.API_KEY_STORAGE] || "";
            this.script = result[this.SCRIPT_STORAGE] || "Você é um assistente de atendimento profissional. Responda de forma educada, clara e objetiva.";
            this.model = result[this.MODEL_STORAGE] || "gpt-3.5-turbo";
            
            this.injectIASection();
        }

        injectIASection() {
            const sidebar = document.getElementById("typebot-whatsapp-sidebar");
            if (!sidebar) return;

            const footer = sidebar.querySelector('.typebot-footer');
            if (!footer) return;

            const iaSection = document.createElement('div');
            iaSection.className = 'dropdown-section ia-interactive';
            iaSection.innerHTML = `
                <div class="dropdown-header" data-dropdown="ia-interactive">
                    <div class="dropdown-title">
                        <div class="dropdown-icon">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                            </svg>
                        </div>
                        <span class="dropdown-label">IA Interativa</span>
                        <span class="ia-status-badge ${this.apiKey ? 'active' : 'inactive'}">
                            ${this.apiKey ? '✓' : '⚠'}
                        </span>
                    </div>
                    <div style="display: flex; gap: 8px; align-items: center;">
                        <button class="settings-btn ia-settings-btn" title="Configurações da IA">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                <path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"/>
                            </svg>
                        </button>
                        <svg class="dropdown-arrow" viewBox="0 0 24 24" width="18" height="18" fill="#25d366">
                            <path d="M7 10l5 5 5-5z"/>
                        </svg>
                    </div>
                </div>
                <div class="dropdown-content">
                    <div class="ia-header">
                        <h4>🤖 ASSISTENTE CHATGPT</h4>
                    </div>
                    
                    <!-- Input de contexto -->
                    <div class="ia-input-section">
                        <label class="ia-label">Digite o contexto ou mensagem do cliente:</label>
                        <textarea 
                            id="ia-input-text" 
                            class="ia-textarea" 
                            placeholder="Ex: Cliente perguntou sobre horário de funcionamento..."
                            rows="4"
                        ></textarea>
                    </div>

                    <!-- Botão de gerar resposta -->
                    <button id="ia-generate-btn" class="btn ia-generate-btn">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" style="margin-right: 6px;">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                        </svg>
                        Gerar Resposta com IA
                    </button>

                    <!-- Área de resposta -->
                    <div class="ia-response-section" id="ia-response-section" style="display: none;">
                        <div class="ia-response-header">
                            <label class="ia-label">💡 Resposta Sugerida:</label>
                            <div class="ia-response-actions">
                                <button class="ia-action-btn" id="ia-copy-response" title="Copiar">
                                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                                        <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>
                                    </svg>
                                </button>
                                <button class="ia-action-btn" id="ia-insert-response" title="Inserir no Chat">
                                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <div class="ia-response-text" id="ia-response-text"></div>
                    </div>

                    <!-- Info card -->
                    <div class="ia-info-card">
                        <div class="ia-info-icon">💡</div>
                        <div class="ia-info-text">
                            Configure sua API Key do ChatGPT nas configurações para começar a usar.
                        </div>
                    </div>
                </div>
            `;

            footer.parentNode.insertBefore(iaSection, footer);
            this.setupIAEvents();
            this.updateStatusBadge();
        }

        setupIAEvents() {
            // Dropdown toggle
            const header = document.querySelector('.dropdown-header[data-dropdown="ia-interactive"]');
            if (header) {
                header.addEventListener('click', (e) => {
                    if (e.target.closest('.settings-btn') || e.target.closest('.ia-settings-btn')) {
                        e.stopPropagation();
                        this.openIASettings();
                        return;
                    }
                    
                    const content = header.nextElementSibling;
                    const arrow = header.querySelector('.dropdown-arrow');
                    const isOpen = content.classList.contains('open');
                    
                    if (isOpen) {
                        content.classList.remove('open');
                        arrow.classList.remove('open');
                        header.classList.remove('active');
                    } else {
                        content.classList.add('open');
                        arrow.classList.add('open');
                        header.classList.add('active');
                    }
                });
            }

            // Botão de gerar resposta
            const generateBtn = document.getElementById('ia-generate-btn');
            if (generateBtn) {
                generateBtn.addEventListener('click', () => this.generateResponse());
            }

            // Botão de copiar resposta
            const copyBtn = document.getElementById('ia-copy-response');
            if (copyBtn) {
                copyBtn.addEventListener('click', () => this.copyResponse());
            }

            // Botão de inserir no chat
            const insertBtn = document.getElementById('ia-insert-response');
            if (insertBtn) {
                insertBtn.addEventListener('click', () => this.insertResponseInChat());
            }
        }

        async generateResponse() {
            if (!this.apiKey) {
                this.showNotification('⚠️ Configure sua API Key primeiro!', 'warning');
                this.openIASettings();
                return;
            }

            const inputText = document.getElementById('ia-input-text');
            const text = inputText.value.trim();

            if (!text) {
                this.showNotification('⚠️ Digite um texto primeiro!', 'warning');
                return;
            }

            if (this.isProcessing) {
                return;
            }

            this.isProcessing = true;
            const generateBtn = document.getElementById('ia-generate-btn');
            const originalHTML = generateBtn.innerHTML;
            
            generateBtn.innerHTML = `
                <div class="ia-spinner"></div>
                Gerando resposta...
            `;
            generateBtn.disabled = true;

            try {
                const response = await this.callChatGPT(text);
                
                // Mostra a resposta
                const responseSection = document.getElementById('ia-response-section');
                const responseText = document.getElementById('ia-response-text');
                
                responseText.textContent = response;
                responseSection.style.display = 'block';
                
                this.showNotification('✅ Resposta gerada com sucesso!', 'success');

            } catch (error) {
                console.error('Erro ao gerar resposta:', error);
                this.showNotification('❌ Erro ao gerar resposta. Verifique sua API Key.', 'error');
            } finally {
                generateBtn.innerHTML = originalHTML;
                generateBtn.disabled = false;
                this.isProcessing = false;
            }
        }

        async callChatGPT(userMessage) {
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: this.model,
                    messages: [
                        {
                            role: 'system',
                            content: this.script
                        },
                        {
                            role: 'user',
                            content: userMessage
                        }
                    ],
                    temperature: 0.7,
                    max_tokens: 500
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || 'Erro ao chamar API');
            }

            const data = await response.json();
            return data.choices[0].message.content;
        }

        async copyResponse() {
            const responseText = document.getElementById('ia-response-text').textContent;
            await navigator.clipboard.writeText(responseText);
            this.showNotification('📋 Resposta copiada!', 'success');
        }

        async insertResponseInChat() {
            const responseText = document.getElementById('ia-response-text').textContent;
            
            // Verifica se a função global existe
            if (typeof window.insertMessageIntoChat === 'function') {
                const success = await window.insertMessageIntoChat(responseText);
                if (success) {
                    this.showNotification('✅ Resposta inserida no chat!', 'success');
                } else {
                    await navigator.clipboard.writeText(responseText);
                    this.showNotification('📋 Cole com Ctrl+V', 'warning');
                }
            } else {
                // Fallback: copia para clipboard
                await navigator.clipboard.writeText(responseText);
                this.showNotification('📋 Resposta copiada! Cole no chat', 'warning');
            }
        }

        openIASettings() {
            const modal = document.createElement('div');
            modal.className = 'session-modal';
            modal.innerHTML = `
                <div class="session-modal-content">
                    <div class="session-modal-header">
                        <h3>⚙️ Configurações da IA Interativa</h3>
                        <button class="close-modal">×</button>
                    </div>
                    <div class="session-modal-body">
                        <div class="modal-field">
                            <label>🔑 API Key do ChatGPT</label>
                            <input 
                                type="password" 
                                id="ia-api-key-input" 
                                value="${this.apiKey}" 
                                placeholder="sk-..."
                            />
                            <small style="color: rgba(255,255,255,0.6); font-size: 10px; margin-top: 4px; display: block;">
                                Obtenha sua chave em: <a href="https://platform.openai.com/api-keys" target="_blank" style="color: #60a5fa;">platform.openai.com</a>
                            </small>
                        </div>
                        
                        <div class="modal-field">
                            <label>🤖 Modelo</label>
                            <select id="ia-model-select" style="width: 100%; background: rgba(15, 20, 25, 0.9); color: #e8e8e8; border: 1.5px solid rgba(37, 211, 102, 0.25); border-radius: 8px; padding: 10px 12px; font-size: 13px; outline: none;">
                                <option value="gpt-3.5-turbo" ${this.model === 'gpt-3.5-turbo' ? 'selected' : ''}>GPT-3.5 Turbo (Rápido)</option>
                                <option value="gpt-4" ${this.model === 'gpt-4' ? 'selected' : ''}>GPT-4 (Melhor qualidade)</option>
                                <option value="gpt-4-turbo" ${this.model === 'gpt-4-turbo' ? 'selected' : ''}>GPT-4 Turbo</option>
                            </select>
                        </div>

                        <div class="modal-field">
                            <label>📝 Script do Sistema (Prompt)</label>
                            <textarea 
                                id="ia-script-input" 
                                rows="6" 
                                placeholder="Ex: Você é um assistente de atendimento..."
                            >${this.script}</textarea>
                            <small style="color: rgba(255,255,255,0.6); font-size: 10px; margin-top: 4px; display: block;">
                                Define como a IA deve se comportar e responder
                            </small>
                        </div>
                    </div>
                    <div class="session-modal-footer">
                        <button class="btn-cancel">Cancelar</button>
                        <button class="btn-save">💾 Salvar</button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            modal.querySelector('.close-modal').onclick = () => modal.remove();
            modal.querySelector('.btn-cancel').onclick = () => modal.remove();
            modal.querySelector('.btn-save').onclick = async () => {
                const apiKey = document.getElementById('ia-api-key-input').value.trim();
                const script = document.getElementById('ia-script-input').value.trim();
                const model = document.getElementById('ia-model-select').value;

                if (!apiKey) {
                    alert('⚠️ API Key é obrigatória!');
                    return;
                }

                if (!script) {
                    alert('⚠️ Script é obrigatório!');
                    return;
                }

                this.apiKey = apiKey;
                this.script = script;
                this.model = model;

                await chrome.storage.sync.set({
                    [this.API_KEY_STORAGE]: apiKey,
                    [this.SCRIPT_STORAGE]: script,
                    [this.MODEL_STORAGE]: model
                });
                
                this.updateStatusBadge();
                this.showNotification('✅ Configurações salvas!', 'success');
                modal.remove();
            };

            modal.onclick = (e) => {
                if (e.target === modal) modal.remove();
            };
        }

        updateStatusBadge() {
            const badge = document.querySelector('.ia-status-badge');
            if (badge) {
                if (this.apiKey) {
                    badge.classList.remove('inactive');
                    badge.classList.add('active');
                    badge.textContent = '✓';
                } else {
                    badge.classList.remove('active');
                    badge.classList.add('inactive');
                    badge.textContent = '⚠';
                }
            }

            // Atualiza o info card
            const infoCard = document.querySelector('.ia-info-card');
            if (infoCard) {
                if (this.apiKey) {
                    infoCard.style.display = 'none';
                } else {
                    infoCard.style.display = 'flex';
                }
            }
        }

        showNotification(message, type = 'success') {
            const colors = {
                success: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                warning: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                error: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
            };

            const notification = document.createElement('div');
            notification.className = 'success-notification';
            notification.style.background = colors[type];
            notification.innerHTML = `
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                </svg>
                <span>${message}</span>
            `;
            
            document.body.appendChild(notification);

            setTimeout(() => {
                notification.classList.add('hiding');
                setTimeout(() => notification.remove(), 300);
            }, 3000);
        }
    }

    // ================== INICIALIZAÇÃO ==================
    waitForMainSystem().then(() => {
        console.log("✅ Sistema principal detectado, carregando IA Interativa...");
        
        const iaInteractive = new IAInteractive();
        iaInteractive.init();

        // Exporta para uso global
        window.IAInteractive = iaInteractive;

        console.log("🤖 IA Interativa carregada com sucesso!");
    });

})();