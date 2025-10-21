(() => {
    const SIDEBAR_ID = "typebot-whatsapp-sidebar";
    const STORAGE_KEY = "typebotBaseUrl";
    const INTRO_MESSAGE_KEY = "introMessage";
    const SESSIONS_KEY = "typebotSessions";
    const ACTIVE_SESSION_KEY = "activeSessionId";
    const MACROS_KEY = "typebotMacros";

    console.log("🚀 Typebot Extension v4.2 iniciando...");

    // Sistema de Sessões
    const SessionManager = {
        sessions: [],
        activeSessionId: null,

        async init() {
            const result = await chrome.storage.sync.get([SESSIONS_KEY, ACTIVE_SESSION_KEY]);
            this.sessions = result[SESSIONS_KEY] || [];
            this.activeSessionId = result[ACTIVE_SESSION_KEY] || null;

            if (this.sessions.length === 0) {
                await this.createSession("Sessao Padrao", "https://atendimento.origemdaviva.online/hino-do-arcanjo-miguel?telefone=");
            }
        },

        async createSession(name, url = "", message = "") {
            const session = {
                id: Date.now().toString(),
                name: name,
                url: url,
                message: message,
                createdAt: new Date().toISOString()
            };

            this.sessions.push(session);
            await this.save();
            
            if (this.sessions.length === 1 || !this.activeSessionId) {
                await this.setActiveSession(session.id);
            }

            return session;
        },

        async updateSession(id, data) {
            const index = this.sessions.findIndex(s => s.id === id);
            if (index !== -1) {
                this.sessions[index] = { ...this.sessions[index], ...data };
                await this.save();
            }
        },

        async deleteSession(id) {
            this.sessions = this.sessions.filter(s => s.id !== id);
            
            if (this.activeSessionId === id) {
                this.activeSessionId = this.sessions.length > 0 ? this.sessions[0].id : null;
            }
            
            await this.save();
        },

        async setActiveSession(id) {
            this.activeSessionId = id;
            await chrome.storage.sync.set({ [ACTIVE_SESSION_KEY]: id });
            this.renderSessions();
            if (id) {
                this.loadActiveSessionData();
            }
        },

        getActiveSession() {
            return this.sessions.find(s => s.id === this.activeSessionId);
        },

        async save() {
            await chrome.storage.sync.set({ [SESSIONS_KEY]: this.sessions });
            this.renderSessions();
        },

        renderSessions() {
            const container = document.getElementById("sessions-list");
            if (!container) return;

            container.innerHTML = this.sessions.map(session => {
                const isActive = session.id === this.activeSessionId;
                return `
                    <div class="session-item ${isActive ? 'active' : ''}" data-id="${session.id}">
                        <div class="session-icon">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z"/>
                                <path d="M7 12h2v5H7zm4-3h2v8h-2zm4-3h2v11h-2z"/>
                            </svg>
                        </div>
                        <div class="session-info">
                            <div class="session-name">${session.name}</div>
                            <div class="session-url">${session.url ? this.truncateUrl(session.url) : 'Sem URL'}</div>
                        </div>
                        ${isActive ? '<div class="session-active-badge">Ativa</div>' : ''}
                        <div class="session-actions">
                            <button class="session-btn edit-session" data-id="${session.id}" title="Editar">
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                                    <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
                                </svg>
                            </button>
                            <button class="session-btn delete-session" data-id="${session.id}" title="Excluir">
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                                    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                `;
            }).join('');

            this.attachSessionEvents();
        },

        truncateUrl(url) {
            if (url.length > 35) {
                return url.substring(0, 35) + '...';
            }
            return url;
        },

        attachSessionEvents() {
            document.querySelectorAll('.session-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    if (!e.target.closest('.session-actions')) {
                        this.setActiveSession(item.dataset.id);
                    }
                });
            });

            document.querySelectorAll('.edit-session').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.openEditModal(btn.dataset.id);
                });
            });

            document.querySelectorAll('.delete-session').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    if (this.sessions.length <= 1) {
                        alert('Voce precisa ter pelo menos uma sessao!');
                        return;
                    }
                    if (confirm('Tem certeza que deseja excluir esta sessao?')) {
                        await this.deleteSession(btn.dataset.id);
                    }
                });
            });
        },

        openEditModal(sessionId) {
            const session = this.sessions.find(s => s.id === sessionId);
            if (!session) return;

            const modal = document.createElement('div');
            modal.className = 'session-modal';
            modal.innerHTML = `
                <div class="session-modal-content">
                    <div class="session-modal-header">
                        <h3>Editar Sessao</h3>
                        <button class="close-modal">×</button>
                    </div>
                    <div class="session-modal-body">
                        <div class="modal-field">
                            <label>Nome da Sessao</label>
                            <input type="text" id="edit-session-name" value="${session.name}" />
                        </div>
                        <div class="modal-field">
                            <label>URL do Typebot</label>
                            <input type="text" id="edit-session-url" value="${session.url}" />
                        </div>
                        <div class="modal-field">
                            <label>Mensagem Padrao</label>
                            <textarea id="edit-session-message">${session.message}</textarea>
                        </div>
                    </div>
                    <div class="session-modal-footer">
                        <button class="btn-cancel">Cancelar</button>
                        <button class="btn-save">Salvar</button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            modal.querySelector('.close-modal').onclick = () => modal.remove();
            modal.querySelector('.btn-cancel').onclick = () => modal.remove();
            modal.querySelector('.btn-save').onclick = async () => {
                const name = document.getElementById('edit-session-name').value.trim();
                const url = document.getElementById('edit-session-url').value.trim();
                const message = document.getElementById('edit-session-message').value;

                if (!name) {
                    alert('Nome da sessao e obrigatorio!');
                    return;
                }

                await this.updateSession(sessionId, { name, url, message });
                modal.remove();
                
                if (sessionId === this.activeSessionId) {
                    this.loadActiveSessionData();
                }
            };

            modal.onclick = (e) => {
                if (e.target === modal) modal.remove();
            };
        },

        openCreateModal() {
            const modal = document.createElement('div');
            modal.className = 'session-modal';
            modal.innerHTML = `
                <div class="session-modal-content">
                    <div class="session-modal-header">
                        <h3>Nova Sessao</h3>
                        <button class="close-modal">×</button>
                    </div>
                    <div class="session-modal-body">
                        <div class="modal-field">
                            <label>Nome da Sessao</label>
                            <input type="text" id="new-session-name" placeholder="Ex: Atendimento Principal" />
                        </div>
                        <div class="modal-field">
                            <label>URL do Typebot</label>
                            <input type="text" id="new-session-url" placeholder="https://..." />
                        </div>
                        <div class="modal-field">
                            <label>Mensagem Padrao (Opcional)</label>
                            <textarea id="new-session-message" placeholder="Digite uma mensagem..."></textarea>
                        </div>
                    </div>
                    <div class="session-modal-footer">
                        <button class="btn-cancel">Cancelar</button>
                        <button class="btn-save">Criar Sessao</button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            modal.querySelector('.close-modal').onclick = () => modal.remove();
            modal.querySelector('.btn-cancel').onclick = () => modal.remove();
            modal.querySelector('.btn-save').onclick = async () => {
                const name = document.getElementById('new-session-name').value.trim();
                const url = document.getElementById('new-session-url').value.trim();
                const message = document.getElementById('new-session-message').value;

                if (!name) {
                    alert('Nome da sessao e obrigatorio!');
                    return;
                }

                await this.createSession(name, url, message);
                modal.remove();
            };

            modal.onclick = (e) => {
                if (e.target === modal) modal.remove();
            };
        },

        loadActiveSessionData() {
            const session = this.getActiveSession();
            if (!session) return;

            updateMessagePreview();
        }
    };

    // Sistema de Macros
    const MacroManager = {
        macros: [],
        async init() {
            const result = await chrome.storage.sync.get([MACROS_KEY]);
            this.macros = result[MACROS_KEY] || [];
            if (this.macros.length === 0) {
                await this.createDefaultMacros();
            }
        },
        async createDefaultMacros() {
            this.macros = [
                { id: '1', name: 'Enviar Dados', icon: '📋', webhookUrl: 'https://seu-webhook.com/endpoint' },
                { id: '2', name: 'Notificar Lead', icon: '🔔', webhookUrl: 'https://seu-webhook.com/notify' }
            ];
            await this.save();
        },
        async save() {
            await chrome.storage.sync.set({ [MACROS_KEY]: this.macros });
            this.renderMacros();
        },
        renderMacros() {
            const container = document.getElementById("macros-list");
            if (!container) return;
            container.innerHTML = this.macros.map(macro => `
                <div class="macro-item" data-id="${macro.id}">
                    <button class="macro-btn" data-id="${macro.id}">
                        <span class="macro-icon">${macro.icon}</span>
                        <span class="macro-name">${macro.name}</span>
                    </button>
                </div>
            `).join('');
        }
    };

    // Extrator de dados do Lead
    const LeadExtractor = {
        extractLeadData() {
            return {
                phone: this.extractPhone(),
                name: this.extractName(),
                tags: this.extractTags()
            };
        },
        extractPhone() {
            const phoneDisplay = document.getElementById("phone-display");
            if (phoneDisplay && phoneDisplay.value) {
                return phoneDisplay.value.replace(/[^0-9]/g, '');
            }
            return extractActivePhone();
        },
        extractName() {
            try {
                const selectors = [
                    'header [data-testid="conversation-info-header"] span[dir="auto"]',
                    'header span[title]'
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
            return "";
        },
        extractTags() {
            return "";
        }
    };

    function injectSidebar() {
        if (document.getElementById(SIDEBAR_ID)) {
            console.log("Sidebar ja existe");
            return;
        }
        
        console.log("Injetando sidebar...");

        const sidebar = document.createElement("div");
        sidebar.id = SIDEBAR_ID;
        sidebar.innerHTML = `
          <div class="typebot-header">
            <div class="typebot-title">
              <div class="typebot-icon">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="#ffffff">
                  <path d="M17.17 8.6a4.5 4.5 0 0 0-8.46 3.07l-2.43 4.44a.5.5 0 0 0 .12.64.51.51 0 0 0 .29.09h.18l4.5-1.21h.07a4.5 4.5 0 0 0 5.68-7.03z"/>
                </svg>
              </div>
              <span>Typebot Integration</span>
            </div>
          </div>

          <div class="dropdown-section sessions">
            <div class="dropdown-header" data-dropdown="sessions">
              <div class="dropdown-title">
                <div class="dropdown-icon">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z"/>
                  </svg>
                </div>
                <span class="dropdown-label">Sessoes</span>
              </div>
              <svg class="dropdown-arrow" viewBox="0 0 24 24" width="18" height="18" fill="#25d366">
                <path d="M7 10l5 5 5-5z"/>
              </svg>
            </div>
            <div class="dropdown-content">
              <div class="sessions-header">
                <h4>GERENCIAR</h4>
                <button class="add-session-btn" id="add-session">+ Nova</button>
              </div>
              <div id="sessions-list"></div>
            </div>
          </div>

          <div class="dropdown-section macros">
            <div class="dropdown-header" data-dropdown="macros">
              <div class="dropdown-title">
                <div class="dropdown-icon">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                    <path d="M13 3h-2v10h2V3zm4.83 2.17l-1.42 1.42C17.99 7.86 19 9.81 19 12c0 3.87-3.13 7-7 7s-7-3.13-7-7c0-2.19 1.01-4.14 2.58-5.42L6.17 5.17C4.23 6.82 3 9.26 3 12c0 4.97 4.03 9 9 9s9-4.03 9-9c0-2.74-1.23-5.18-3.17-6.83z"/>
                  </svg>
                </div>
                <span class="dropdown-label">Macros</span>
              </div>
              <svg class="dropdown-arrow" viewBox="0 0 24 24" width="18" height="18" fill="#25d366">
                <path d="M7 10l5 5 5-5z"/>
              </svg>
            </div>
            <div class="dropdown-content">
              <div class="macros-header">
                <h4>ACOES RAPIDAS</h4>
                <button class="add-macro-btn" id="add-macro">+ Nova</button>
              </div>
              <div id="macros-list"></div>
            </div>
          </div>

          <div class="dropdown-section url-redirect">
            <div class="dropdown-header" data-dropdown="url-redirect">
              <div class="dropdown-title">
                <div class="dropdown-icon">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                    <path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/>
                  </svg>
                </div>
                <span class="dropdown-label">URL Redirect</span>
              </div>
              <div style="display: flex; gap: 8px; align-items: center;">
                <button class="settings-btn" id="open-settings" title="Configuracoes">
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
              <div class="typebot-section">
                <label>PREVIA DA MENSAGEM</label>
                <div class="message-preview" id="message-preview">
                  <div class="preview-text">Configure a URL e mensagem nas configuracoes</div>
                </div>
              </div>
              <div class="divider"></div>
              <button id="send-message" class="btn send-btn" disabled>
                ENVIAR MENSAGEM + LINK
              </button>
            </div>
          </div>
          
          <div class="typebot-footer">
            <div class="footer-text">
              Powered by <b>Typebot Extension v4.2</b>
            </div>
          </div>
        `;
        document.body.appendChild(sidebar);

        const hiddenPhone = document.createElement('input');
        hiddenPhone.id = 'phone-display';
        hiddenPhone.type = 'hidden';
        sidebar.appendChild(hiddenPhone);

        setupEventListeners();
        initializeApp();
    }

    async function initializeApp() {
        await SessionManager.init();
        await MacroManager.init();
        SessionManager.renderSessions();
        MacroManager.renderMacros();
        setTimeout(() => autoFillPhone(), 1000);
    }

    function setupEventListeners() {
        console.log("Configurando event listeners...");
        
        document.querySelectorAll('.dropdown-header').forEach(header => {
            header.addEventListener('click', function(e) {
                if (e.target.closest('.settings-btn')) return;
                const content = this.nextElementSibling;
                const arrow = this.querySelector('.dropdown-arrow');
                const isOpen = content.classList.contains('open');
                if (isOpen) {
                    content.classList.remove('open');
                    arrow.classList.remove('open');
                    this.classList.remove('active');
                } else {
                    content.classList.add('open');
                    arrow.classList.add('open');
                    this.classList.add('active');
                }
            });
        });
        
        const firstDropdown = document.querySelector('.dropdown-header[data-dropdown="sessions"]');
        if (firstDropdown) firstDropdown.click();

        document.getElementById("open-settings").onclick = (e) => {
            e.stopPropagation();
            openSettingsModal();
        };
        
        document.getElementById("add-session").onclick = () => SessionManager.openCreateModal();

        // BOTAO ENVIAR MENSAGEM + LINK
        const sendButton = document.getElementById("send-message");
        if (sendButton) {
            sendButton.onclick = async function(event) {
                console.log("🔴 BOTÃO CLICADO");
                
                const session = SessionManager.getActiveSession();
                if (!session) {
                    alert('Nenhuma sessao ativa!');
                    return;
                }
                
                const phoneDisplay = document.getElementById("phone-display");
                if (!phoneDisplay || !phoneDisplay.value) {
                    alert('Nenhum telefone detectado!');
                    return;
                }
                
                const telefone = phoneDisplay.value.replace(/[^0-9]/g, '');
                
                if (!telefone || !session.url) {
                    alert('Telefone ou URL nao configurados!');
                    return;
                }
                
                const link = session.url + telefone;
                let fullMessage = link;
                
                if (session.message) {
                    fullMessage = `${session.message}\n\n${link}`;
                }
                
                // Desabilita botao
                const btn = this;
                const originalText = btn.innerHTML;
                btn.innerHTML = '⚡ INSERINDO...';
                btn.disabled = true;
                
                // Insere IMEDIATAMENTE (sem delay)
                const sucesso = await insertMessageIntoChat(fullMessage);
                
                if (sucesso) {
                    btn.innerHTML = '✅ PRONTO!';
                    btn.style.background = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
                    showSuccessNotification('✅ Pressione Enter para enviar');
                    
                    // Adiciona na recuperação
                    if (window.TypebotFeatures && window.TypebotFeatures.leadRecoverySystem) {
                        const name = LeadExtractor.extractName();
                        await window.TypebotFeatures.leadRecoverySystem.addPendingLead(telefone, name);
                    }
                    
                    setTimeout(() => {
                        btn.innerHTML = originalText;
                        btn.style.background = '';
                        btn.disabled = false;
                    }, 2000);
                } else {
                    btn.innerHTML = '📋 CTRL+V';
                    btn.style.background = 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)';
                    showNotification('📋 Pressione Ctrl+V', 'warning');
                    setTimeout(() => {
                        btn.innerHTML = originalText;
                        btn.style.background = '';
                        btn.disabled = false;
                    }, 3000);
                }
            };
            console.log("✅ Botão configurado!");
        } else {
            console.error("❌ Botão não encontrado!");
        }
        
        console.log("Event listeners configurados");
    }

    function openSettingsModal() {
        const session = SessionManager.getActiveSession();
        if (!session) return;

        const modal = document.createElement('div');
        modal.className = 'session-modal';
        modal.innerHTML = `
            <div class="session-modal-content">
                <div class="session-modal-header">
                    <h3>Configuracoes URL Redirect</h3>
                    <button class="close-modal">×</button>
                </div>
                <div class="session-modal-body">
                    <div class="modal-field">
                        <label>URL Base do Typebot</label>
                        <input type="text" id="settings-url" value="${session.url}" placeholder="https://typebot.com/bot?telefone=" />
                    </div>
                    <div class="modal-field">
                        <label>Mensagem de Introducao (Opcional)</label>
                        <textarea id="settings-message" placeholder="Digite uma mensagem para enviar antes do link...">${session.message}</textarea>
                    </div>
                </div>
                <div class="session-modal-footer">
                    <button class="btn-cancel">Cancelar</button>
                    <button class="btn-save">Salvar</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('.close-modal').onclick = () => modal.remove();
        modal.querySelector('.btn-cancel').onclick = () => modal.remove();
        modal.querySelector('.btn-save').onclick = async () => {
            const url = document.getElementById('settings-url').value.trim();
            const message = document.getElementById('settings-message').value;

            await SessionManager.updateSession(session.id, { url, message });
            modal.remove();
            updateMessagePreview();
        };

        modal.onclick = (e) => {
            if (e.target === modal) modal.remove();
        };
    }

    function updateMessagePreview() {
        const preview = document.getElementById('message-preview');
        const previewText = preview?.querySelector('.preview-text');
        if (!previewText) return;

        const session = SessionManager.getActiveSession();
        if (!session) {
            previewText.textContent = 'Configure a URL e mensagem nas configuracoes';
            previewText.classList.add('preview-empty');
            return;
        }

        const phoneDisplay = document.getElementById("phone-display");
        const telefone = phoneDisplay?.value?.replace(/[^0-9]/g, '') || '';
        
        if (!telefone || !session.url) {
            previewText.textContent = 'Aguardando telefone e URL configurada...';
            previewText.classList.add('preview-empty');
            document.getElementById("send-message").disabled = true;
            return;
        }

        const link = session.url + telefone;
        let fullMessage = link;
        
        if (session.message) {
            fullMessage = `${session.message}\n\n${link}`;
        }

        previewText.textContent = fullMessage;
        previewText.classList.remove('preview-empty');
        document.getElementById("send-message").disabled = false;
    }

    function formatPhone(phone) {
        if (!phone) return "";
        if (phone.length === 13) {
            return `+${phone.substring(0,2)} (${phone.substring(2,4)}) ${phone.substring(4,9)}-${phone.substring(9)}`;
        } else if (phone.length === 11) {
            return `(${phone.substring(0,2)}) ${phone.substring(2,7)}-${phone.substring(7)}`;
        }
        return phone;
    }

    function extractActivePhone() {
        console.log("Tentando extrair telefone...");
        
        try {
            const url = window.location.href;
            const patterns = [
                /\/(\d{10,15})@c\.us/,
                /\/(\d{10,15})@/,
                /\/(\d{10,15})$/,
                /phone=(\d{10,15})/
            ];

            for (let pattern of patterns) {
                const match = url.match(pattern);
                if (match && match[1]) {
                    console.log(`Telefone extraido da URL: ${match[1]}`);
                    return match[1];
                }
            }
        } catch (e) {
            console.error("Erro ao extrair da URL:", e);
        }

        try {
            const headerSelectors = [
                'header [data-testid="conversation-info-header"] span[dir="auto"]',
                'header span[title]',
                'header [class*="copyable-text"]',
                'header span[dir="auto"]'
            ];

            for (let selector of headerSelectors) {
                const elements = document.querySelectorAll(selector);
                for (let el of elements) {
                    const text = el.textContent || el.getAttribute('title') || el.innerText || '';
                    if (text.match(/\+?\d{2}\s?\(?\d{2}\)?\s?\d{4,5}-?\d{4}/)) {
                        const digits = text.replace(/[^0-9]/g, '');
                        if (digits.length >= 10 && digits.length <= 15) {
                            console.log(`Telefone extraido do header: ${digits}`);
                            return digits;
                        }
                    }
                }
            }
        } catch (e) {
            console.error("Erro ao extrair do header:", e);
        }

        console.warn("Telefone nao encontrado");
        return "";
    }

    function autoFillPhone() {
        const telefone = extractActivePhone();
        const phoneDisplay = document.getElementById("phone-display");
        
        if (telefone && phoneDisplay) {
            phoneDisplay.value = formatPhone(telefone);
            console.log("Telefone atualizado:", phoneDisplay.value);
            updateMessagePreview();
        } else if (phoneDisplay) {
            phoneDisplay.value = "";
            updateMessagePreview();
        }
    }

    // ============================================
    // FUNÇÃO OTIMIZADA - INSERIR MENSAGEM (MÉTODO 2 PRIORITÁRIO)
    // ============================================
    async function insertMessageIntoChat(text) {
        console.log("🔹 === INSERINDO MENSAGEM NO CHAT ===");
        
        // Aguarda apenas 100ms para o chat estar pronto
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Seletores do WhatsApp Web
        const selectors = [
            'div[contenteditable="true"][data-tab="10"]',
            'div[contenteditable="true"][role="textbox"]',
            'footer div[contenteditable="true"]',
            'div[contenteditable="true"]'
        ];

        let inputField = null;
        for (let selector of selectors) {
            inputField = document.querySelector(selector);
            if (inputField) {
                console.log("✅ Campo encontrado");
                break;
            }
        }

        if (!inputField) {
            console.error("❌ Campo não encontrado");
            await navigator.clipboard.writeText(text);
            showNotification('📋 Cole com Ctrl+V', 'warning');
            return false;
        }

        try {
            // SEMPRE copia para clipboard primeiro
            await navigator.clipboard.writeText(text);

            // MÉTODO 2 PRIORITÁRIO: execCommand (O QUE FUNCIONOU!)
            console.log("🚀 Usando execCommand (rápido)...");
            const success = await tryExecCommandFast(inputField, text);
            
            if (success) {
                console.log("✅ SUCESSO!");
                return true;
            }

            // Fallback 1: Ctrl+V
            console.log("🔸 Tentando Ctrl+V...");
            const success2 = await tryRealPasteMethod(inputField);
            if (success2) {
                console.log("✅ SUCESSO!");
                return true;
            }

            // Fallback 2: DOM Avançado
            console.log("🔸 Tentando DOM...");
            const success3 = await tryAdvancedDOMMethod(inputField, text);
            if (success3) {
                console.log("✅ SUCESSO!");
                return true;
            }

            console.warn("⚠️ Use Ctrl+V (já copiado)");
            return false;

        } catch (error) {
            console.error("❌ Erro:", error);
            await navigator.clipboard.writeText(text);
            return false;
        }
    }

    // MÉTODO 2 OTIMIZADO E PRIORITÁRIO (execCommand) - COM QUEBRAS DE LINHA
    async function tryExecCommandFast(inputField, text) {
        try {
            // Foca no campo
            inputField.focus();
            await new Promise(resolve => setTimeout(resolve, 80));

            // Limpa o campo primeiro
            inputField.innerHTML = '';
            inputField.textContent = '';

            // Divide o texto por quebras de linha
            const lines = text.split('\n');
            
            // Insere linha por linha
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                
                // Seleciona o conteúdo atual
                const range = document.createRange();
                range.selectNodeContents(inputField);
                range.collapse(false); // Move para o final
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                
                // Insere a linha
                if (line) {
                    document.execCommand('insertText', false, line);
                }
                
                // Se não for a última linha, insere quebra de linha
                if (i < lines.length - 1) {
                    // Insere um parágrafo vazio (WhatsApp gosta de <p> ou <div>)
                    const br = document.createElement('br');
                    inputField.appendChild(br);
                    
                    // Ou tenta inserir com Shift+Enter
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
            
            // Aguarda processar
            await new Promise(resolve => setTimeout(resolve, 150));
            
            // Verifica se funcionou
            const content = inputField.textContent || inputField.innerText || '';
            const hasContent = content.length > 15;
            
            if (hasContent) {
                // Dispara eventos para o WhatsApp detectar
                inputField.dispatchEvent(new Event('input', { bubbles: true }));
                inputField.dispatchEvent(new Event('change', { bubbles: true }));
                
                // Move cursor para o final
                const finalRange = document.createRange();
                const sel = window.getSelection();
                finalRange.selectNodeContents(inputField);
                finalRange.collapse(false);
                sel.removeAllRanges();
                sel.addRange(finalRange);
            }
            
            return hasContent;
            
        } catch (error) {
            console.error("Erro execCommand:", error);
            return false;
        }
    }

    // Método 1: Simular Ctrl+V real
    async function tryRealPasteMethod(inputField) {
        try {
            console.log("   → Focando no campo...");
            inputField.focus();
            await new Promise(resolve => setTimeout(resolve, 200));

            console.log("   → Disparando evento Ctrl+V...");
            // Simula o evento de teclado Ctrl+V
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
            
            // Aguarda a colagem processar
            await new Promise(resolve => setTimeout(resolve, 400));
            
            // Verifica se funcionou
            const content = inputField.textContent || inputField.innerText || '';
            console.log("   → Conteúdo após colagem:", content.substring(0, 50) + "...");
            const hasContent = content.length > 15;
            console.log("   → Tem conteúdo?", hasContent);
            return hasContent;
            
        } catch (error) {
            console.error("   ✗ Erro no Método 1:", error);
            return false;
        }
    }

    // Método 2: execCommand
    async function tryExecCommandMethod(inputField, text) {
        try {
            console.log("   → Focando e selecionando...");
            inputField.focus();
            await new Promise(resolve => setTimeout(resolve, 200));

            // Seleciona todo o conteúdo atual
            const range = document.createRange();
            range.selectNodeContents(inputField);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);

            console.log("   → Executando insertText...");
            // Tenta inserir com execCommand
            const success = document.execCommand('insertText', false, text);
            console.log("   → execCommand retornou:", success);
            
            await new Promise(resolve => setTimeout(resolve, 400));
            
            // Verifica se funcionou
            const content = inputField.textContent || inputField.innerText || '';
            console.log("   → Conteúdo após inserção:", content.substring(0, 50) + "...");
            const hasContent = content.includes(text.substring(0, 30));
            console.log("   → Contém o texto?", hasContent);
            return hasContent;
            
        } catch (error) {
            console.error("   ✗ Erro no Método 2:", error);
            return false;
        }
    }

    // Método 3: DOM Avançado com span
    async function tryAdvancedDOMMethod(inputField, text) {
        try {
            console.log("   → Focando e limpando campo...");
            inputField.focus();
            await new Promise(resolve => setTimeout(resolve, 200));

            // Limpa completamente
            inputField.innerHTML = '';
            inputField.textContent = '';
            
            console.log("   → Criando estrutura DOM...");
            // Usa spans para cada linha (WhatsApp gosta de spans)
            const lines = text.split('\n');
            
            lines.forEach((line, index) => {
                const span = document.createElement('span');
                span.setAttribute('data-text', 'true');
                span.textContent = line || '\u200B'; // Zero-width space se vazio
                inputField.appendChild(span);
                
                if (index < lines.length - 1) {
                    inputField.appendChild(document.createElement('br'));
                }
            });

            console.log("   → Posicionando cursor...");
            // Move cursor para o final
            const range = document.createRange();
            const sel = window.getSelection();
            range.selectNodeContents(inputField);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);

            console.log("   → Disparando eventos...");
            // Dispara múltiplos eventos
            ['input', 'change', 'textInput', 'keyup'].forEach(eventType => {
                const event = new Event(eventType, { bubbles: true, cancelable: true });
                inputField.dispatchEvent(event);
            });

            // InputEvent específico
            const inputEvent = new InputEvent('input', {
                bubbles: true,
                cancelable: true,
                inputType: 'insertText',
                data: text
            });
            inputField.dispatchEvent(inputEvent);

            await new Promise(resolve => setTimeout(resolve, 400));
            
            // Verifica se funcionou
            const content = inputField.textContent || inputField.innerText || '';
            console.log("   → Conteúdo final:", content.substring(0, 50) + "...");
            const hasContent = content.length > 15;
            console.log("   → Tem conteúdo?", hasContent);
            return hasContent;
            
        } catch (error) {
            console.error("   ✗ Erro no Método 3:", error);
            return false;
        }
    }

    // Método 4: Composition Events
    async function tryCompositionMethod(inputField, text) {
        try {
            console.log("   → Iniciando composição...");
            inputField.focus();
            await new Promise(resolve => setTimeout(resolve, 200));

            inputField.innerHTML = '';

            // Simula composição de texto (usado por IMEs)
            inputField.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
            
            inputField.textContent = text;
            
            inputField.dispatchEvent(new CompositionEvent('compositionupdate', { 
                bubbles: true,
                data: text
            }));
            
            inputField.dispatchEvent(new CompositionEvent('compositionend', { 
                bubbles: true,
                data: text
            }));

            // Dispara input event
            inputField.dispatchEvent(new InputEvent('input', {
                bubbles: true,
                cancelable: true,
                inputType: 'insertCompositionText',
                data: text
            }));

            // Move cursor
            const range = document.createRange();
            const sel = window.getSelection();
            range.selectNodeContents(inputField);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);

            await new Promise(resolve => setTimeout(resolve, 400));
            
            const content = inputField.textContent || inputField.innerText || '';
            console.log("   → Conteúdo após composição:", content.substring(0, 50) + "...");
            const hasContent = content.length > 15;
            console.log("   → Tem conteúdo?", hasContent);
            return hasContent;
            
        } catch (error) {
            console.error("   ✗ Erro no Método 4:", error);
            return false;
        }
    }

    function showSuccessNotification(message) {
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

    function showNotification(message, type = 'success') {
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

    function observarMudancas() {
        let lastUrl = window.location.href;
        
        const observer = new MutationObserver(() => {
            const currentUrl = window.location.href;
            if (currentUrl !== lastUrl) {
                lastUrl = currentUrl;
                console.log("URL mudou");
                setTimeout(autoFillPhone, 500);
            }
        });
        
        observer.observe(document.body, { 
            childList: true, 
            subtree: true
        });
    }

    // EXPORTA FUNÇÃO PARA USO GLOBAL (para IA Interativa e outros módulos)
    window.insertMessageIntoChat = insertMessageIntoChat;

    function initExtension() {
        console.log("Verificando se WhatsApp esta pronto...");
        
        const checkWhatsAppReady = () => {
            const isReady = !!(
                document.querySelector('[data-testid="conversation-panel-body"]') ||
                document.querySelector('[role="application"]') ||
                document.querySelector('#app')
            );
            
            if (isReady) {
                console.log("✅ WhatsApp detectado!");
                injectSidebar();
                observarMudancas();
                
                document.body.addEventListener("click", () => {
                    setTimeout(autoFillPhone, 500);
                });
                
                window.addEventListener("hashchange", () => {
                    setTimeout(autoFillPhone, 500);
                });

                setInterval(autoFillPhone, 3000);
                
                console.log("✅ Extensao carregada!");
            } else {
                console.log("Aguardando WhatsApp...");
                setTimeout(checkWhatsAppReady, 1000);
            }
        };
        
        checkWhatsAppReady();
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(initExtension, 2000);
        });
    } else {
        setTimeout(initExtension, 2000);
    }

})();