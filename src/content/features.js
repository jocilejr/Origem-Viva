// features.js - Sistema de Recuperação de Leads
(() => {
    console.log("🐯 Features.js - Sistema de Recuperação carregado!");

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

    // ================== SISTEMA DE RECUPERAÇÃO DE LEADS ==================
    class LeadRecoverySystem {
        constructor() {
            this.PENDING_LEADS_KEY = "typebotPendingLeads";
            this.RECOVERY_MESSAGE_KEY = "typebotRecoveryMessage";
            this.pendingLeads = [];
            this.recoveryMessage = "";
        }

        async init() {
            const result = await chrome.storage.sync.get([
                this.PENDING_LEADS_KEY,
                this.RECOVERY_MESSAGE_KEY
            ]);
            
            this.pendingLeads = result[this.PENDING_LEADS_KEY] || [];
            this.recoveryMessage = result[this.RECOVERY_MESSAGE_KEY] || "Olá! Estou retornando seu contato. Como posso ajudá-lo(a)?";
            
            this.injectRecoverySection();
            this.hookSendButton();
        }

        injectRecoverySection() {
            const sidebar = document.getElementById("typebot-whatsapp-sidebar");
            if (!sidebar) return;

            const footer = sidebar.querySelector('.typebot-footer');
            if (!footer) return;

            const recoverySection = document.createElement('div');
            recoverySection.className = 'dropdown-section recovery-feature';
            recoverySection.innerHTML = `
                <div class="dropdown-header" data-dropdown="recovery">
                    <div class="dropdown-title">
                        <div class="dropdown-icon">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                            </svg>
                        </div>
                        <span class="dropdown-label">Recuperação de Leads</span>
                        <span class="item-counter">${this.pendingLeads.length}</span>
                    </div>
                    <div style="display: flex; gap: 8px; align-items: center;">
                        <button class="settings-btn recovery-settings-btn" title="Configurar Mensagem">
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
                    <div class="recovery-header">
                        <h4>📋 LEADS PENDENTES</h4>
                        <button class="clear-recovery-btn" id="clear-recovery">🗑️ Limpar</button>
                    </div>
                    <div id="recovery-list"></div>
                </div>
            `;

            footer.parentNode.insertBefore(recoverySection, footer);
            this.setupRecoveryEvents();
            this.renderPendingLeads();
        }

        setupRecoveryEvents() {
            const header = document.querySelector('.dropdown-header[data-dropdown="recovery"]');
            if (header) {
                header.addEventListener('click', (e) => {
                    if (e.target.closest('.settings-btn') || e.target.closest('.recovery-settings-btn')) {
                        e.stopPropagation();
                        this.openRecoverySettings();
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

            const clearBtn = document.getElementById('clear-recovery');
            if (clearBtn) {
                clearBtn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    if (confirm('Deseja limpar todos os leads pendentes?')) {
                        await this.clearAllLeads();
                    }
                });
            }
        }

        hookSendButton() {
            // Aguarda o botão estar pronto e adiciona um listener ADICIONAL (não substitui)
            const sendBtn = document.getElementById('send-message');
            if (!sendBtn) {
                console.warn("⚠️ Botão de envio não encontrado, tentando novamente...");
                setTimeout(() => this.hookSendButton(), 1000);
                return;
            }

            // Observa cliques no botão SEM remover os listeners existentes
            sendBtn.addEventListener('click', async () => {
                await this.handleMessageSent();
            }, { capture: false, once: false });

            console.log("✅ Hook de recuperação adicionado ao botão de envio!");
        }

        async handleMessageSent() {
            // Aguarda um pouco para garantir que a mensagem foi processada
            setTimeout(async () => {
                const phoneDisplay = document.getElementById("phone-display");
                if (!phoneDisplay || !phoneDisplay.value) return;

                const phone = phoneDisplay.value.replace(/[^0-9]/g, '');
                const name = this.extractContactName();
                
                await this.addPendingLead(phone, name);
                
                console.log("✅ Lead adicionado para recuperação:", phone);
            }, 800);
        }

        extractContactName() {
            try {
                const selectors = [
                    'header [data-testid="conversation-info-header"] span[dir="auto"]',
                    'header span[title]',
                    'header [class*="copyable-text"] span',
                    'header ._ao3e span'
                ];

                for (let selector of selectors) {
                    const element = document.querySelector(selector);
                    if (element) {
                        const text = element.textContent || element.innerText;
                        if (text && !text.match(/^\+?\d+/) && !text.match(/\d{4,}/)) {
                            return text.trim();
                        }
                    }
                }
            } catch (e) {
                console.error("Erro ao extrair nome:", e);
            }
            return "Contato";
        }

        async addPendingLead(phone, name) {
            const exists = this.pendingLeads.find(lead => lead.phone === phone);
            if (exists) {
                exists.lastContact = new Date().toISOString();
                exists.attempts = (exists.attempts || 1) + 1;
            } else {
                const lead = {
                    id: Date.now().toString(),
                    phone: phone,
                    name: name,
                    addedAt: new Date().toISOString(),
                    lastContact: new Date().toISOString(),
                    attempts: 1,
                    status: 'pending'
                };
                this.pendingLeads.unshift(lead);
            }

            await chrome.storage.sync.set({ [this.PENDING_LEADS_KEY]: this.pendingLeads });
            this.renderPendingLeads();
            this.updateCounter();
        }

        async removePendingLead(id) {
            this.pendingLeads = this.pendingLeads.filter(lead => lead.id !== id);
            await chrome.storage.sync.set({ [this.PENDING_LEADS_KEY]: this.pendingLeads });
            this.renderPendingLeads();
            this.updateCounter();
        }

        async clearAllLeads() {
            this.pendingLeads = [];
            await chrome.storage.sync.set({ [this.PENDING_LEADS_KEY]: [] });
            this.renderPendingLeads();
            this.updateCounter();
        }

        updateCounter() {
            const counter = document.querySelector('.recovery-feature .item-counter');
            if (counter) {
                counter.textContent = this.pendingLeads.length;
            }
        }

        renderPendingLeads() {
            const container = document.getElementById('recovery-list');
            if (!container) return;

            if (this.pendingLeads.length === 0) {
                container.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">😴</div>
                        <div class="empty-state-title">Nenhum lead pendente</div>
                        <div class="empty-state-description">Os leads aparecerão aqui após enviar mensagens</div>
                    </div>
                `;
                return;
            }

            container.innerHTML = this.pendingLeads.map(lead => {
                const date = new Date(lead.lastContact);
                const timeStr = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                const dateStr = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
                
                return `
                    <div class="recovery-item" data-id="${lead.id}">
                        <div class="recovery-item-header">
                            <div class="recovery-name">👤 ${lead.name}</div>
                            <div class="recovery-attempts">${lead.attempts}x</div>
                        </div>
                        <div class="recovery-phone">📱 ${this.formatPhone(lead.phone)}</div>
                        <div class="recovery-time">⏰ ${timeStr} - ${dateStr}</div>
                        <div class="recovery-actions">
                            <button class="recovery-action-btn recover-btn" data-id="${lead.id}" data-phone="${lead.phone}">
                                🔄 Recuperar
                            </button>
                            <button class="recovery-action-btn remove-btn" data-id="${lead.id}">
                                ✅ Concluído
                            </button>
                        </div>
                    </div>
                `;
            }).join('');

            this.attachRecoveryItemEvents();
        }

        formatPhone(phone) {
            if (!phone) return "";
            if (phone.length === 13) {
                return `+${phone.substring(0,2)} (${phone.substring(2,4)}) ${phone.substring(4,9)}-${phone.substring(9)}`;
            } else if (phone.length === 11) {
                return `(${phone.substring(0,2)}) ${phone.substring(2,7)}-${phone.substring(7)}`;
            }
            return phone;
        }

        attachRecoveryItemEvents() {
            document.querySelectorAll('.recover-btn').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const phone = btn.dataset.phone;
                    await this.recoverLead(phone, btn);
                });
            });

            document.querySelectorAll('.remove-btn').forEach(btn => {
                btn.addEventListener('click', async () => {
                    await this.removePendingLead(btn.dataset.id);
                    this.showNotification('✅ Lead marcado como concluído!');
                });
            });
        }

        async recoverLead(phone, btn) {
            // Loading state
            const originalHTML = btn.innerHTML;
            btn.classList.add('loading');
            btn.innerHTML = '⚡ Abrindo...';
            btn.disabled = true;

            try {
                // Abre o chat
                await this.openChatInternally(phone);
                
                // Aguarda o chat carregar (reduzido para 1 segundo)
                await this.waitForChatToLoad(phone);
                
                // Insere a mensagem RAPIDAMENTE
                setTimeout(async () => {
                    const success = await this.insertRecoveryMessage();
                    
                    if (success) {
                        btn.classList.remove('loading');
                        btn.classList.add('success');
                        btn.innerHTML = '✅ Pronto!';
                        this.showNotification('✅ Chat aberto! Pressione Enter');
                    } else {
                        btn.classList.remove('loading');
                        btn.innerHTML = '📋 Ctrl+V';
                        this.showNotification('📋 Pressione Ctrl+V');
                    }
                    
                    setTimeout(() => {
                        btn.innerHTML = originalHTML;
                        btn.classList.remove('success');
                        btn.disabled = false;
                    }, 2000);
                }, 800);
                
            } catch (error) {
                console.error("❌ Erro:", error);
                btn.classList.remove('loading');
                btn.innerHTML = originalHTML;
                btn.disabled = false;
                this.showNotification('❌ Erro ao abrir chat');
            }
        }

        async openChatInternally(phone) {
            return new Promise((resolve, reject) => {
                try {
                    // Método 1: Usar a API interna do WhatsApp Web
                    if (window.Store && window.Store.Chat) {
                        const chatId = phone.includes('@') ? phone : `${phone}@c.us`;
                        window.Store.Chat.find(chatId).then(() => {
                            console.log("✅ Chat encontrado via Store");
                            resolve();
                        }).catch(() => {
                            // Se não encontrar, tenta criar
                            this.openChatViaClick(phone).then(resolve).catch(reject);
                        });
                    } else {
                        // Método 2: Simular clique no link do WhatsApp
                        this.openChatViaClick(phone).then(resolve).catch(reject);
                    }
                } catch (error) {
                    reject(error);
                }
            });
        }

        async openChatViaClick(phone) {
            return new Promise((resolve, reject) => {
                try {
                    // Cria um link temporário e simula clique
                    const chatId = phone.includes('@') ? phone : `${phone}@c.us`;
                    const link = document.createElement('a');
                    link.href = `https://web.whatsapp.com/send?phone=${phone}`;
                    link.target = '_self';
                    link.style.display = 'none';
                    document.body.appendChild(link);
                    
                    // Simula clique
                    link.click();
                    
                    // Remove o link
                    setTimeout(() => {
                        document.body.removeChild(link);
                        resolve();
                    }, 500);
                    
                } catch (error) {
                    reject(error);
                }
            });
        }

        async waitForChatToLoad(phone) {
            return new Promise((resolve) => {
                let attempts = 0;
                const maxAttempts = 20; // 10 segundos máximo
                
                const checkInterval = setInterval(() => {
                    attempts++;
                    
                    // Verifica se o chat carregou
                    const chatHeader = document.querySelector('header [data-testid="conversation-info-header"]');
                    const messageInput = document.querySelector('div[contenteditable="true"][data-tab="10"]');
                    
                    if ((chatHeader || messageInput) || attempts >= maxAttempts) {
                        clearInterval(checkInterval);
                        resolve();
                    }
                }, 500);
            });
        }

        // ============================================
        // FUNÇÃO OTIMIZADA - INSERIR MENSAGEM (MÉTODO 2 PRIORITÁRIO)
        // ============================================
        async insertRecoveryMessage() {
            console.log("🔹 Inserindo mensagem de recuperação...");
            
            await new Promise(resolve => setTimeout(resolve, 100));
            
            const selectors = [
                'div[contenteditable="true"][data-tab="10"]',
                'div[contenteditable="true"][role="textbox"]',
                'footer div[contenteditable="true"]',
                'div[contenteditable="true"]'
            ];

            let inputField = null;
            for (let selector of selectors) {
                inputField = document.querySelector(selector);
                if (inputField) break;
            }

            if (!inputField) {
                await navigator.clipboard.writeText(this.recoveryMessage);
                this.showNotification("📋 Cole com Ctrl+V");
                return false;
            }

            try {
                // Copia primeiro
                await navigator.clipboard.writeText(this.recoveryMessage);

                // MÉTODO 2 PRIORITÁRIO: execCommand (rápido)
                console.log("🚀 Usando execCommand...");
                const success = await this.tryExecCommandFast(inputField, this.recoveryMessage);
                
                if (success) {
                    console.log("✅ SUCESSO!");
                    return true;
                }

                // Fallback: DOM
                console.log("🔸 Tentando DOM...");
                const success2 = await this.tryAdvancedDOM(inputField, this.recoveryMessage);
                
                if (success2) {
                    console.log("✅ SUCESSO!");
                    return true;
                }

                return false;

            } catch (error) {
                await navigator.clipboard.writeText(this.recoveryMessage);
                return false;
            }
        }

        async tryExecCommandFast(inputField, text) {
            try {
                inputField.focus();
                await new Promise(resolve => setTimeout(resolve, 80));

                inputField.innerHTML = '';
                inputField.textContent = '';

                // Divide por quebras de linha
                const lines = text.split('\n');
                
                // Insere linha por linha
                for (let i = 0; i < lines.length; i++) {
                    const line = lines[i];
                    
                    // Seleciona o final do conteúdo
                    const range = document.createRange();
                    range.selectNodeContents(inputField);
                    range.collapse(false);
                    const selection = window.getSelection();
                    selection.removeAllRanges();
                    selection.addRange(range);
                    
                    // Insere a linha
                    if (line) {
                        document.execCommand('insertText', false, line);
                    }
                    
                    // Se não for a última linha, adiciona quebra
                    if (i < lines.length - 1) {
                        const br = document.createElement('br');
                        inputField.appendChild(br);
                        
                        // Simula Shift+Enter
                        const enterEvent = new KeyboardEvent('keydown', {
                            key: 'Enter',
                            code: 'Enter',
                            keyCode: 13,
                            which: 13,
                            shiftKey: true,
                            bubbles: true,
                            cancelable: true
                        });
                        inputField.dispatchEvent(enterEvent);
                    }
                }
                
                await new Promise(resolve => setTimeout(resolve, 150));
                
                const content = inputField.textContent || inputField.innerText || '';
                const hasContent = content.length > 5;
                
                if (hasContent) {
                    inputField.dispatchEvent(new Event('input', { bubbles: true }));
                    inputField.dispatchEvent(new Event('change', { bubbles: true }));
                    
                    const finalRange = document.createRange();
                    const sel = window.getSelection();
                    finalRange.selectNodeContents(inputField);
                    finalRange.collapse(false);
                    sel.removeAllRanges();
                    sel.addRange(finalRange);
                }
                
                return hasContent;
                
            } catch (error) {
                return false;
            }
        }

        async tryRealPaste(inputField) {
            try {
                inputField.focus();
                await new Promise(resolve => setTimeout(resolve, 150));

                const pasteEvent = new KeyboardEvent('keydown', {
                    key: 'v',
                    code: 'KeyV',
                    keyCode: 86,
                    which: 86,
                    ctrlKey: true,
                    bubbles: true,
                    cancelable: true
                });

                inputField.dispatchEvent(pasteEvent);
                await new Promise(resolve => setTimeout(resolve, 300));
                
                const content = inputField.textContent || inputField.innerText;
                return content.length > 5;
                
            } catch (error) {
                return false;
            }
        }

        async tryExecCommand(inputField, text) {
            // Método antigo - mantido como fallback
            try {
                inputField.focus();
                await new Promise(resolve => setTimeout(resolve, 150));

                const range = document.createRange();
                range.selectNodeContents(inputField);
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);

                document.execCommand('insertText', false, text);
                await new Promise(resolve => setTimeout(resolve, 300));
                
                const content = inputField.textContent || inputField.innerText;
                return content.includes(text.substring(0, 20));
                
            } catch (error) {
                return false;
            }
        }

        async tryAdvancedDOM(inputField, text) {
            try {
                inputField.focus();
                await new Promise(resolve => setTimeout(resolve, 150));

                inputField.innerHTML = '';
                const lines = text.split('\n');
                
                lines.forEach((line, index) => {
                    const span = document.createElement('span');
                    span.setAttribute('data-text', 'true');
                    span.textContent = line || '\u200B';
                    inputField.appendChild(span);
                    
                    if (index < lines.length - 1) {
                        inputField.appendChild(document.createElement('br'));
                    }
                });

                const range = document.createRange();
                const sel = window.getSelection();
                range.selectNodeContents(inputField);
                range.collapse(false);
                sel.removeAllRanges();
                sel.addRange(range);

                ['input', 'change', 'textInput', 'keyup'].forEach(eventType => {
                    inputField.dispatchEvent(new Event(eventType, { bubbles: true }));
                });

                const inputEvent = new InputEvent('input', {
                    bubbles: true,
                    inputType: 'insertText',
                    data: text
                });
                inputField.dispatchEvent(inputEvent);

                await new Promise(resolve => setTimeout(resolve, 300));
                
                const content = inputField.textContent || inputField.innerText;
                return content.length > 5;
                
            } catch (error) {
                return false;
            }
        }

        openRecoverySettings() {
            const modal = document.createElement('div');
            modal.className = 'session-modal';
            modal.innerHTML = `
                <div class="session-modal-content">
                    <div class="session-modal-header">
                        <h3>⚙️ Configurar Mensagem de Recuperação</h3>
                        <button class="close-modal">×</button>
                    </div>
                    <div class="session-modal-body">
                        <div class="modal-field">
                            <label>Mensagem de Recuperação</label>
                            <textarea id="recovery-message-input" rows="6" placeholder="Digite a mensagem que será enviada ao recuperar um lead...">${this.recoveryMessage}</textarea>
                        </div>
                        <div class="info-card" style="margin-top: 12px;">
                            <div class="info-title">💡 Dica</div>
                            <div class="info-text">
                                Esta mensagem será automaticamente inserida no chat quando você clicar em "Recuperar" em um lead pendente.
                            </div>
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
                const message = document.getElementById('recovery-message-input').value.trim();
                
                if (!message) {
                    alert('⚠️ A mensagem não pode estar vazia!');
                    return;
                }

                this.recoveryMessage = message;
                await chrome.storage.sync.set({ [this.RECOVERY_MESSAGE_KEY]: message });
                
                this.showNotification('✅ Mensagem de recuperação salva!');
                modal.remove();
            };

            modal.onclick = (e) => {
                if (e.target === modal) modal.remove();
            };
        }

        showNotification(message) {
            const notification = document.createElement('div');
            notification.className = 'success-notification';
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

    // ================== ATALHOS DE TECLADO ==================
    class KeyboardShortcuts {
        constructor() {
            this.shortcuts = {
                'ctrl+shift+r': () => this.toggleRecoveryDropdown(),
                'ctrl+shift+s': () => this.toggleSessionsDropdown(),
                'ctrl+shift+m': () => this.toggleMacrosDropdown()
            };
        }

        init() {
            document.addEventListener('keydown', (e) => {
                const key = this.getKeyCombo(e);
                if (this.shortcuts[key]) {
                    e.preventDefault();
                    this.shortcuts[key]();
                }
            });
            console.log("⌨️ Atalhos de teclado ativados!");
            console.log("Ctrl+Shift+R - Recuperação | Ctrl+Shift+S - Sessões | Ctrl+Shift+M - Macros");
        }

        getKeyCombo(e) {
            const parts = [];
            if (e.ctrlKey) parts.push('ctrl');
            if (e.shiftKey) parts.push('shift');
            if (e.altKey) parts.push('alt');
            parts.push(e.key.toLowerCase());
            return parts.join('+');
        }

        toggleRecoveryDropdown() {
            const header = document.querySelector('.dropdown-header[data-dropdown="recovery"]');
            if (header) header.click();
        }

        toggleSessionsDropdown() {
            const header = document.querySelector('.dropdown-header[data-dropdown="sessions"]');
            if (header) header.click();
        }

        toggleMacrosDropdown() {
            const header = document.querySelector('.dropdown-header[data-dropdown="macros"]');
            if (header) header.click();
        }
    }

    // ================== INICIALIZAÇÃO ==================
    waitForMainSystem().then(() => {
        console.log("✅ Sistema principal detectado, carregando Sistema de Recuperação...");
        
        // Inicializa o sistema de recuperação
        const leadRecoverySystem = new LeadRecoverySystem();
        const keyboardShortcuts = new KeyboardShortcuts();
        
        leadRecoverySystem.init();
        keyboardShortcuts.init();

        // Exporta para uso global
        window.TypebotFeatures = {
            leadRecoverySystem,
            keyboardShortcuts
        };

        console.log("🎉 Sistema de Recuperação de Leads carregado com sucesso!");
    });

})();