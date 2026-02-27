import { create } from 'zustand';
import api from '../api/axiosConfig';
import { mentionColorPalette } from '../utils/themeTemplates';

const normalizeCharacterFromApi = (character) => {
    const metadata = character?.personality_json || {};
    const rawRelations = Array.isArray(metadata.relations) ? metadata.relations : [];
    const rawAliases = Array.isArray(metadata.aliases) ? metadata.aliases : [];

    return {
        ...character,
        role: metadata.role || '',
        photo: metadata.photo || '',
        dob: metadata.dob || '',
        goals: metadata.goals || '',
        personality: character?.speaking_style || metadata.personality || '',
        aliases: rawAliases
            .filter((alias) => typeof alias === 'string')
            .map((alias) => alias.trim())
            .filter(Boolean),
        relations: rawRelations
            .filter((relation) => relation && relation.character_id !== undefined)
            .map((relation) => ({
                character_id: Number(relation.character_id),
                label: relation.label || 'Related'
            }))
    };
};

const buildCharacterPayload = (charData, includeProjectId = false, projectId = null) => {
    const relations = Array.isArray(charData?.relations)
        ? charData.relations
            .filter((relation) => relation?.character_id)
            .map((relation) => ({
                character_id: Number(relation.character_id),
                label: relation.label || 'Related'
            }))
        : [];

    const aliases = Array.isArray(charData?.aliases)
        ? Array.from(new Set(
            charData.aliases
                .filter((alias) => typeof alias === 'string')
                .map((alias) => alias.trim())
                .filter(Boolean)
        ))
        : [];

    const payload = {
        name: charData?.name || '',
        description: charData?.description || '',
        speaking_style: charData?.personality || charData?.speaking_style || '',
        color: charData?.color || null,
        personality_json: {
            ...(charData?.personality_json || {}),
            role: charData?.role || '',
            photo: charData?.photo || '',
            dob: charData?.dob || '',
            goals: charData?.goals || '',
            aliases,
            relations
        }
    };

    if (includeProjectId && projectId !== null) {
        payload.project_id = projectId;
    }

    return payload;
};

const useStore = create((set, get) => ({
    nodes: [],
    edges: [],
    chapters: [],
    characters: [],
    locations: [],
    loading: false,

    // AI States
    aiModalOpen: false,
    activeAiNodeId: null,
    aiMode: null, // 'enhance' or 'suggest'
    aiResults: null,
    aiLoading: false,
    writingSuggestions: [],
    writingSuggestionsContext: {
        rag_context: [],
        story_context: [],
        recent_paragraphs: [],
        related_characters: [],
        related_locations: []
    },
    writingSuggestionsLoading: false,
    thinkingMode: 'fast',
    thinkingSteps: [],         // [{step, content}] streamed live
    thinkingStreamOpen: false, // whether thinking panel is expanded
    thinkingGenerated: false,  // whether current suggestions used thinking pipeline
    setThinkingMode: (v) => set({ thinkingMode: v, thinkingSteps: [] }),
    setThinkingStreamOpen: (v) => set({ thinkingStreamOpen: v }),

    showSuggestionsPane: false,
    setShowSuggestionsPane: (v) => set({ showSuggestionsPane: v }),

    interactiveMode: false,
    setInteractiveMode: (v) => set({ interactiveMode: v }),
    interactivePromptData: null,
    setInteractivePromptData: (v) => set({ interactivePromptData: v }),
    interactiveModalVisible: false,
    setInteractiveModalVisible: (v) => set({ interactiveModalVisible: v }),

    currentProjectId: null,
    currentChapterId: null,
    activeTab: 'canvas',
    project: null,
    userProfile: null,
    previewThemeConfig: null,
    viewport: { x: 0, y: 0, zoom: 1 },
    bubbleSettingsOpen: false,
    activeBubbleId: null,

    // Global UI Modals
    alertConfig: { isOpen: false, title: '', message: '' },
    showAlert: (title, message) => set({ alertConfig: { isOpen: true, title, message } }),
    closeAlert: () => set({ alertConfig: { isOpen: false, title: '', message: '' } }),

    confirmConfig: { isOpen: false, title: '', message: '', onConfirm: null, onCancel: null, isDestructive: false },
    showConfirm: (config) => set({ confirmConfig: { ...config, isOpen: true } }),
    closeConfirm: () => set({ confirmConfig: { isOpen: false, title: '', message: '', onConfirm: null, onCancel: null, isDestructive: false } }),

    promptConfig: { isOpen: false, title: '', message: '', defaultValue: '', onConfirm: null },
    showPrompt: (config) => set({ promptConfig: { ...config, isOpen: true } }),
    closePrompt: () => set({ promptConfig: { isOpen: false, title: '', message: '', defaultValue: '', onConfirm: null } }),

    setActiveTab: (tab) => set({ activeTab: tab }),
    setPreviewThemeConfig: (config) => set({ previewThemeConfig: config }),
    clearPreviewThemeConfig: () => set({ previewThemeConfig: null }),
    fetchUserProfile: async () => {
        try {
            const res = await api.get('/auth/me');
            set({ userProfile: res.data });
        } catch (error) {
            console.error('Error fetching user profile:', error);
        }
    },

    // --- Core Data Fetching ---
    updateUserSettings: async (settings) => {
        try {
            const res = await api.put('/auth/me', { theme_config: settings });
            set({ userProfile: res.data });
        } catch (error) {
            console.error('Error updating user settings:', error);
        }
    },

    fetchProjectData: async (projectId) => {
        set({ loading: true, currentProjectId: projectId });
        try {
            const [nodesRes, edgesRes, chaptersRes, charsRes, locsRes, projectRes, userRes] = await Promise.all([
                api.get(`/nodes/project/${projectId}`),
                api.get(`/edges/project/${projectId}`),
                api.get(`/chapters/project/${projectId}`),
                api.get(`/characters/project/${projectId}`),
                api.get(`/locations/project/${projectId}`),
                api.get(`/projects/${projectId}`),
                api.get('/auth/me')
            ]);

            // Transform backend nodes to React Flow format
            const safeNodes = Array.isArray(nodesRes.data) ? nodesRes.data : [];
            const safeEdges = Array.isArray(edgesRes.data) ? edgesRes.data : [];
            const safeChapters = Array.isArray(chaptersRes.data) ? chaptersRes.data : [];
            const safeCharacters = Array.isArray(charsRes.data) ? charsRes.data : [];
            const safeLocations = Array.isArray(locsRes.data) ? locsRes.data : [];

            const flowNodes = safeNodes.map(n => ({
                id: n.id.toString(),
                type: n.type,
                position: { x: n.pos_x, y: n.pos_y },
                width: n.width,
                style: { width: n.width, ...(n.height ? { minHeight: n.height } : {}) },
                data: {
                    label: n.title,
                    content: n.content,
                    character: n.metadata_json?.character || '',
                    chapter_id: n.chapter_id,
                    color: n.color,
                    font_size: n.font_size,
                    font_family: n.font_family
                },
            }));

            // Transform backend edges
            const flowEdges = safeEdges.map(e => ({
                id: e.id.toString(),
                source: e.from_node_id.toString(),
                target: e.to_node_id.toString(),
                data: { condition: e.condition }
            }));

            const chapters = safeChapters;

            // Persistence Logic: Retrieve last viewed chapter for this project
            const persistedChapterId = localStorage.getItem(`last_chapter_${projectId}`);
            let defaultChapterId = null;

            if (persistedChapterId && chapters.some(c => c.id.toString() === persistedChapterId.toString())) {
                defaultChapterId = Number(persistedChapterId);
            } else if (chapters.length > 0) {
                // Default to the LAST chapter if no persistence or invalid persistence
                defaultChapterId = chapters[chapters.length - 1].id;
            }

            set({
                nodes: flowNodes,
                edges: flowEdges,
                chapters: chapters,
                currentChapterId: defaultChapterId,
                characters: safeCharacters.map(normalizeCharacterFromApi),
                locations: safeLocations,
                project: projectRes.data,
                userProfile: userRes.data,
                viewport: projectRes.data.last_viewport || { x: 0, y: 0, zoom: 1 }
            });
        } catch (error) {
            console.error('Error fetching project data:', error);
        } finally {
            set({ loading: false });
        }
    },

    setCurrentChapterId: (id) => {
        const { currentProjectId } = get();
        if (currentProjectId && id) {
            localStorage.setItem(`last_chapter_${currentProjectId}`, id);
        }
        set({ currentChapterId: id });
    },

    // --- AI Methods ---
    openAIModal: (nodeId, mode) => set({
        aiModalOpen: true,
        activeAiNodeId: nodeId,
        aiMode: mode,
        aiResults: null,
        aiLoading: false
    }),

    closeAIModal: () => set({
        aiModalOpen: false,
        activeAiNodeId: null,
        aiMode: null,
        aiResults: null,
        aiLoading: false
    }),

    runAIQuery: async () => {
        const { activeAiNodeId, aiMode } = get();
        if (!activeAiNodeId || !aiMode) return;

        set({ aiLoading: true, aiResults: null });
        try {
            const endpoint = aiMode === 'enhance' ? `/ai/enhance/${activeAiNodeId}` : `/ai/suggest/${activeAiNodeId}`;
            const res = await api.post(endpoint);
            set({ aiResults: res.data });
        } catch (error) {
            console.error('Error running AI query:', error);
            get().showAlert("AI Service Error", "The AI service failed to respond. Please check your connection or try again later.");
            set({ aiResults: null });
        } finally {
            set({ aiLoading: false });
        }
    },

    applyAIResult: async (resultText) => {
        const { activeAiNodeId, aiMode, updateNodeData, nodes, addNode, addEdge, currentProjectId } = get();
        if (!activeAiNodeId) return;

        if (aiMode === 'enhance') {
            await updateNodeData(activeAiNodeId, { content: resultText });
        } else if (aiMode === 'suggest') {
            const parentNode = nodes.find(n => n.id === activeAiNodeId);
            if (parentNode && currentProjectId) {
                const newPos = { x: parentNode.position.x, y: parentNode.position.y + 150 };
                const newNodeData = {
                    type: 'narration',
                    position: newPos,
                    data: { label: 'AI Suggestion', content: resultText }
                };
                const createdNode = await addNode(currentProjectId, newNodeData);
                if (createdNode) {
                    await addEdge(currentProjectId, { source: activeAiNodeId, target: createdNode.id });
                }
            }
        }
        get().closeAIModal();
    },

    fetchWritingSuggestions: async (nodeId, instruction = '') => {
        if (!nodeId) return;
        set({ writingSuggestionsLoading: true });
        try {
            const body = instruction ? { instruction } : {};
            const res = await api.post(`/ai/suggest/${nodeId}`, body);
            set({
                writingSuggestions: Array.isArray(res.data?.options) ? res.data.options : [],
                writingSuggestionsContext: {
                    rag_context: Array.isArray(res.data?.rag_context) ? res.data.rag_context : [],
                    story_context: Array.isArray(res.data?.story_context) ? res.data.story_context : [],
                    recent_paragraphs: Array.isArray(res.data?.recent_paragraphs) ? res.data.recent_paragraphs : [],
                    related_characters: Array.isArray(res.data?.related_characters) ? res.data.related_characters : [],
                    related_locations: Array.isArray(res.data?.related_locations) ? res.data.related_locations : []
                }
            });
        } catch (error) {
            console.error('Error fetching writing suggestions:', error);
            get().showAlert("Suggestion Error", "Unable to fetch writing suggestions. Please ensure the AI service is running and try again.");
            set({
                writingSuggestions: [],
                writingSuggestionsContext: {
                    rag_context: [],
                    story_context: [],
                    recent_paragraphs: [],
                    related_characters: [],
                    related_locations: []
                }
            });
        } finally {
            set({ writingSuggestionsLoading: false, thinkingGenerated: false });
        }
    },

    fetchWritingSuggestionsThinking: async (nodeId, instruction = '') => {
        if (!nodeId) return;
        set({ writingSuggestionsLoading: true, thinkingSteps: [], thinkingStreamOpen: true });
        const { thinkingMode, interactiveMode } = get();
        const payload = { mode: thinkingMode, interactive: interactiveMode };
        if (instruction) payload.instruction = instruction;
        const body = JSON.stringify(payload);
        const token = localStorage.getItem('token');
        const baseUrl = (await import('../api/axiosConfig')).default.defaults.baseURL || '';
        try {
            const response = await fetch(`${baseUrl}/ai/suggest/${nodeId}/thinking`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                },
                body,
            });
            if (!response.ok) throw new Error(`SSE request failed: ${response.status}`);
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop();
                for (const line of lines) {
                    if (!line.startsWith('data: ')) continue;
                    const raw = line.slice(6).trim();
                    if (raw === '[DONE]') break;
                    try {
                        const parsed = JSON.parse(raw);
                        if (parsed.step === 'done') {
                            set({
                                writingSuggestionsContext: {
                                    rag_context: Array.isArray(parsed.rag_context) ? parsed.rag_context : [],
                                    story_context: Array.isArray(parsed.story_context) ? parsed.story_context : [],
                                    recent_paragraphs: Array.isArray(parsed.recent_paragraphs) ? parsed.recent_paragraphs : [],
                                    related_characters: Array.isArray(parsed.related_characters) ? parsed.related_characters : [],
                                    related_locations: Array.isArray(parsed.related_locations) ? parsed.related_locations : [],
                                }
                            });
                        } else if (parsed.step === 'interactive_prompt') {
                            set({
                                interactivePromptData: JSON.parse(parsed.content),
                                interactiveModalVisible: true
                            });
                        } else if (parsed.step === 'output' && parsed.content) {
                            // Final suggestions
                            const suggestions = parsed.content.split('\n').filter(Boolean);
                            set({ writingSuggestions: suggestions });
                        } else if (parsed.step && parsed.content === '') {
                            // Module start signal — create empty placeholder
                            set(state => ({ thinkingSteps: [...state.thinkingSteps, { step: parsed.step, label: parsed.label || parsed.step, content: '' }] }));
                        } else if (parsed.step && parsed.content) {
                            set(state => {
                                const steps = [...state.thinkingSteps];
                                const lastStep = steps[steps.length - 1];
                                if (lastStep && lastStep.step === parsed.step) {
                                    // Always update the current active module's card
                                    steps[steps.length - 1] = { ...lastStep, label: parsed.label || lastStep.label, content: parsed.content };
                                } else {
                                    // Otherwise push a new card
                                    steps.push({ step: parsed.step, label: parsed.label || parsed.step, content: parsed.content });
                                }
                                return { thinkingSteps: steps };
                            });
                        }
                    } catch { /* ignore */ }
                }
            }
        } catch (error) {
            console.error('Error fetching thinking suggestions:', error);
            get().showAlert('Suggestion Error', 'Unable to fetch thinking suggestions. Please try again.');
            set({ writingSuggestions: [] });
        } finally {
            if (!get().interactivePromptData) {
                set({ writingSuggestionsLoading: false });
            } else {
                // If it paused for interactive prompt, ensure we stop loading but keep the thinking stream ready
                set({ writingSuggestionsLoading: false });
            }
        }
    },

    fetchChapterSuggestionsThinking: async (chapterId, instruction = '') => {
        if (!chapterId) return;
        set({ writingSuggestionsLoading: true, thinkingSteps: [], thinkingStreamOpen: true });
        const { thinkingMode, interactiveMode } = get();
        const payload = { mode: thinkingMode, interactive: interactiveMode };
        if (instruction) payload.instruction = instruction;
        const body = JSON.stringify(payload);
        const token = localStorage.getItem('token');
        const baseUrl = (await import('../api/axiosConfig')).default.defaults.baseURL || '';
        try {
            const response = await fetch(`${baseUrl}/ai/suggest-chapter/${chapterId}/thinking`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                },
                body,
            });
            if (!response.ok) throw new Error(`SSE request failed: ${response.status}`);
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop();
                for (const line of lines) {
                    if (!line.startsWith('data: ')) continue;
                    const raw = line.slice(6).trim();
                    if (raw === '[DONE]') break;
                    try {
                        const parsed = JSON.parse(raw);
                        if (parsed.step === 'done') {
                            set({
                                writingSuggestionsContext: {
                                    rag_context: Array.isArray(parsed.rag_context) ? parsed.rag_context : [],
                                    story_context: Array.isArray(parsed.story_context) ? parsed.story_context : [],
                                    recent_paragraphs: Array.isArray(parsed.recent_paragraphs) ? parsed.recent_paragraphs : [],
                                    related_characters: Array.isArray(parsed.related_characters) ? parsed.related_characters : [],
                                    related_locations: Array.isArray(parsed.related_locations) ? parsed.related_locations : [],
                                }
                            });
                        } else if (parsed.step === 'interactive_prompt') {
                            set({
                                interactivePromptData: JSON.parse(parsed.content),
                                interactiveModalVisible: true
                            });
                        } else if (parsed.step === 'output' && parsed.content) {
                            const suggestions = parsed.content.split('\n').filter(Boolean);
                            set({ writingSuggestions: suggestions });
                        } else if (parsed.step && parsed.content === '') {
                            set(state => ({ thinkingSteps: [...state.thinkingSteps, { step: parsed.step, label: parsed.label || parsed.step, content: '' }] }));
                        } else if (parsed.step && parsed.content) {
                            set(state => {
                                const steps = [...state.thinkingSteps];
                                const lastStep = steps[steps.length - 1];
                                if (lastStep && lastStep.step === parsed.step) {
                                    steps[steps.length - 1] = { ...lastStep, label: parsed.label || lastStep.label, content: parsed.content };
                                } else {
                                    steps.push({ step: parsed.step, label: parsed.label || parsed.step, content: parsed.content });
                                }
                                return { thinkingSteps: steps };
                            });
                        }
                    } catch { /* ignore */ }
                }
            }
        } catch (error) {
            console.error('Error fetching thinking chapter suggestions:', error);
            get().showAlert('Suggestion Error', 'Unable to fetch thinking suggestions.');
            set({ writingSuggestions: [] });
        } finally {
            if (!get().interactivePromptData) {
                set({ writingSuggestionsLoading: false, thinkingGenerated: true });
            } else {
                set({ writingSuggestionsLoading: false, thinkingGenerated: true });
            }
        }
    },

    continueWritingSuggestionsThinking: async (nodeId, instruction = '', steeredPath = '') => {
        if (!nodeId) return;
        const { interactivePromptData } = get();
        if (!interactivePromptData) return;

        set({ interactivePromptData: null, interactiveModalVisible: false });
        const { thinkingMode } = get();
        const payload = {
            mode: thinkingMode,
            steered_path: steeredPath,
            intent_text: interactivePromptData.intent_text,
            before_state: interactivePromptData.before_state
        };
        if (instruction) payload.instruction = instruction;
        const body = JSON.stringify(payload);
        const token = localStorage.getItem('token');
        const baseUrl = (await import('../api/axiosConfig')).default.defaults.baseURL || '';
        try {
            const response = await fetch(`${baseUrl}/ai/suggest/${nodeId}/thinking-continue`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                },
                body,
            });
            if (!response.ok) throw new Error(`SSE request failed: ${response.status}`);
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop();
                for (const line of lines) {
                    if (!line.startsWith('data: ')) continue;
                    const raw = line.slice(6).trim();
                    if (raw === '[DONE]') break;
                    try {
                        const parsed = JSON.parse(raw);
                        if (parsed.step === 'done') {
                            set({
                                writingSuggestionsContext: {
                                    rag_context: Array.isArray(parsed.rag_context) ? parsed.rag_context : [],
                                    story_context: Array.isArray(parsed.story_context) ? parsed.story_context : [],
                                    recent_paragraphs: Array.isArray(parsed.recent_paragraphs) ? parsed.recent_paragraphs : [],
                                    related_characters: Array.isArray(parsed.related_characters) ? parsed.related_characters : [],
                                    related_locations: Array.isArray(parsed.related_locations) ? parsed.related_locations : [],
                                }
                            });
                        } else if (parsed.step === 'output' && parsed.content) {
                            const suggestions = parsed.content.split('\n').filter(Boolean);
                            set({ writingSuggestions: suggestions });
                        } else if (parsed.step && parsed.content === '') {
                            set(state => ({ thinkingSteps: [...state.thinkingSteps, { step: parsed.step, label: parsed.label || parsed.step, content: '' }] }));
                        } else if (parsed.step && parsed.content) {
                            set(state => {
                                const steps = [...state.thinkingSteps];
                                const lastStep = steps[steps.length - 1];
                                if (lastStep && lastStep.step === parsed.step) {
                                    steps[steps.length - 1] = { ...lastStep, label: parsed.label || lastStep.label, content: parsed.content };
                                } else {
                                    steps.push({ step: parsed.step, label: parsed.label || parsed.step, content: parsed.content });
                                }
                                return { thinkingSteps: steps };
                            });
                        }
                    } catch { /* ignore */ }
                }
            }
        } catch (error) {
            console.error('Error continuing suggestions:', error);
            get().showAlert('Suggestion Error', 'Unable to continue suggestions.');
            set({ writingSuggestions: [] });
        } finally {
            set({ writingSuggestionsLoading: false });
        }
    },

    continueChapterSuggestionsThinking: async (chapterId, instruction = '', steeredPath = '') => {
        if (!chapterId) return;
        const { interactivePromptData } = get();
        if (!interactivePromptData) return;

        set({ interactivePromptData: null, interactiveModalVisible: false });
        const { thinkingMode } = get();
        const payload = {
            mode: thinkingMode,
            steered_path: steeredPath,
            intent_text: interactivePromptData.intent_text,
            before_state: interactivePromptData.before_state
        };
        if (instruction) payload.instruction = instruction;
        const body = JSON.stringify(payload);
        const token = localStorage.getItem('token');
        const baseUrl = (await import('../api/axiosConfig')).default.defaults.baseURL || '';
        try {
            const response = await fetch(`${baseUrl}/ai/suggest-chapter/${chapterId}/thinking-continue`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                },
                body,
            });
            if (!response.ok) throw new Error(`SSE request failed: ${response.status}`);
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop();
                for (const line of lines) {
                    if (!line.startsWith('data: ')) continue;
                    const raw = line.slice(6).trim();
                    if (raw === '[DONE]') break;
                    try {
                        const parsed = JSON.parse(raw);
                        if (parsed.step === 'done') {
                            set({
                                writingSuggestionsContext: {
                                    rag_context: Array.isArray(parsed.rag_context) ? parsed.rag_context : [],
                                    story_context: Array.isArray(parsed.story_context) ? parsed.story_context : [],
                                    recent_paragraphs: Array.isArray(parsed.recent_paragraphs) ? parsed.recent_paragraphs : [],
                                    related_characters: Array.isArray(parsed.related_characters) ? parsed.related_characters : [],
                                    related_locations: Array.isArray(parsed.related_locations) ? parsed.related_locations : [],
                                }
                            });
                        } else if (parsed.step === 'output' && parsed.content) {
                            const suggestions = parsed.content.split('\n').filter(Boolean);
                            set({ writingSuggestions: suggestions });
                        } else if (parsed.step && parsed.content === '') {
                            set(state => ({ thinkingSteps: [...state.thinkingSteps, { step: parsed.step, label: parsed.label || parsed.step, content: '' }] }));
                        } else if (parsed.step && parsed.content) {
                            set(state => {
                                const steps = [...state.thinkingSteps];
                                const lastStep = steps[steps.length - 1];
                                if (lastStep && lastStep.step === parsed.step) {
                                    steps[steps.length - 1] = { ...lastStep, label: parsed.label || lastStep.label, content: parsed.content };
                                } else {
                                    steps.push({ step: parsed.step, label: parsed.label || parsed.step, content: parsed.content });
                                }
                                return { thinkingSteps: steps };
                            });
                        }
                    } catch { /* ignore */ }
                }
            }
        } catch (error) {
            console.error('Error continuing chapter suggestions:', error);
            get().showAlert('Suggestion Error', 'Unable to continue chapter suggestions.');
            set({ writingSuggestions: [] });
        } finally {
            set({ writingSuggestionsLoading: false, thinkingGenerated: true });
        }
    },

    fetchChapterSuggestions: async (chapterId, instruction = '') => {
        if (!chapterId) return;
        set({ writingSuggestionsLoading: true });
        try {
            const body = instruction ? { instruction } : {};
            const res = await api.post(`/ai/suggest-chapter/${chapterId}`, body);
            set({
                writingSuggestions: Array.isArray(res.data?.options) ? res.data.options : [],
                writingSuggestionsContext: {
                    rag_context: Array.isArray(res.data?.rag_context) ? res.data.rag_context : [],
                    story_context: Array.isArray(res.data?.story_context) ? res.data.story_context : [],
                    recent_paragraphs: Array.isArray(res.data?.recent_paragraphs) ? res.data.recent_paragraphs : [],
                    related_characters: Array.isArray(res.data?.related_characters) ? res.data.related_characters : [],
                    related_locations: Array.isArray(res.data?.related_locations) ? res.data.related_locations : []
                }
            });
        } catch (error) {
            console.error('Error fetching chapter suggestions:', error);
            get().showAlert("Suggestion Error", "Unable to fetch chapter starter suggestions.");
            set({
                writingSuggestions: [],
                writingSuggestionsContext: {
                    rag_context: [],
                    story_context: [],
                    recent_paragraphs: [],
                    related_characters: [],
                    related_locations: []
                }
            });
        } finally {
            set({ writingSuggestionsLoading: false, thinkingGenerated: false });
        }
    },

    clearWritingSuggestions: () => set({
        writingSuggestions: [],
        thinkingSteps: [],
        thinkingStreamOpen: false,
        thinkingGenerated: false,
        interactivePromptData: null,
        interactiveModalVisible: false,
        writingSuggestionsLoading: false,
        writingSuggestionsContext: {
            rag_context: [],
            story_context: [],
            recent_paragraphs: [],
            related_characters: [],
            related_locations: []
        }
    }),

    openBubbleSettings: (nodeId) => set({ bubbleSettingsOpen: true, activeBubbleId: nodeId }),
    closeBubbleSettings: () => set({ bubbleSettingsOpen: false, activeBubbleId: null }),

    // --- Nodes Management ---
    setNodes: (nodes) => set({ nodes }),
    onNodesChange: (changes) => {
        // Standard React Flow change handler, we'll sync positions periodically or on drag stop
        // For simplicity in MVP, we just update local state here
        set({ nodes: changes });
    },

    addNode: async (projectId, nodeData) => {
        try {
            const res = await api.post('/nodes/', {
                project_id: projectId,
                type: nodeData.type,
                chapter_id: nodeData.data?.chapter_id || null,
                title: nodeData.data?.label || '',
                content: nodeData.data?.content || '',
                pos_x: nodeData.position.x,
                pos_y: nodeData.position.y,
                width: nodeData.width || 280,
                height: nodeData.height || null,
                font_size: nodeData.data?.font_size || null,
                font_family: nodeData.data?.font_family || null
            });
            const newNode = {
                id: res.data.id.toString(),
                type: res.data.type,
                position: { x: res.data.pos_x, y: res.data.pos_y },
                width: res.data.width,
                style: { width: res.data.width, ...(res.data.height ? { minHeight: res.data.height } : {}) },
                data: {
                    label: res.data.title,
                    content: res.data.content,
                    chapter_id: res.data.chapter_id,
                    font_size: res.data.font_size,
                    font_family: res.data.font_family
                }
            };
            set({ nodes: [...get().nodes, newNode] });
            return newNode;
        } catch (error) {
            console.error('Error adding node:', error);
        }
    },

    updateNodeData: async (id, dataUpdate) => {
        // Optimistic UI Update
        set({
            nodes: get().nodes.map(node => {
                if (node.id === id) {
                    const newNode = { ...node, data: { ...node.data, ...dataUpdate } };
                    if (dataUpdate.type !== undefined) {
                        newNode.type = dataUpdate.type;
                    }
                    if (dataUpdate.width !== undefined) {
                        newNode.width = dataUpdate.width;
                        newNode.style = { ...newNode.style, width: dataUpdate.width };
                    }
                    if (dataUpdate.height !== undefined) {
                        const nextMinHeight = dataUpdate.height || null;
                        newNode.style = { ...newNode.style, ...(nextMinHeight ? { minHeight: nextMinHeight } : { minHeight: undefined }) };
                    }
                    return newNode;
                }
                return node;
            })
        });
        // Sync to backend
        try {
            const apiUpdate = {};
            if (dataUpdate.label !== undefined) apiUpdate.title = dataUpdate.label;
            if (dataUpdate.content !== undefined) apiUpdate.content = dataUpdate.content;
            if (dataUpdate.type !== undefined) apiUpdate.type = dataUpdate.type;
            if (dataUpdate.chapter_id !== undefined) apiUpdate.chapter_id = dataUpdate.chapter_id;
            if (dataUpdate.width !== undefined) apiUpdate.width = dataUpdate.width;
            if (dataUpdate.height !== undefined) apiUpdate.height = dataUpdate.height;
            if (dataUpdate.character !== undefined) {
                apiUpdate.metadata_json = { character: dataUpdate.character };
            }
            if (dataUpdate.font_size !== undefined) apiUpdate.font_size = dataUpdate.font_size;
            if (dataUpdate.font_family !== undefined) apiUpdate.font_family = dataUpdate.font_family;
            if (Object.keys(apiUpdate).length > 0) {
                await api.put(`/nodes/${id}`, apiUpdate);
            }
        } catch (error) {
            console.error('Error updating node:', error);
        }
    },

    syncNodePosition: async (id, position) => {
        try {
            await api.put(`/nodes/${id}`, { pos_x: position.x, pos_y: position.y });
        } catch (error) {
            console.error('Error syncing position:', error);
        }
    },

    removeNode: async (id) => {
        try {
            await api.delete(`/nodes/${id}`);
            set({
                nodes: get().nodes.filter(n => n.id !== id),
                edges: get().edges.filter(e => e.source !== id && e.target !== id)
            });
        } catch (error) {
            console.error('Error deleting node:', error);
        }
    },


    // --- Edges Management ---
    setEdges: (edges) => set({ edges }),
    onEdgesChange: (changes) => {
        set({ edges: changes });
    },
    addEdge: async (projectId, edgeParams) => {
        try {
            const res = await api.post('/edges/', {
                project_id: projectId,
                from_node_id: parseInt(edgeParams.source),
                to_node_id: parseInt(edgeParams.target)
            });
            const newEdge = {
                id: res.data.id.toString(),
                source: res.data.from_node_id.toString(),
                target: res.data.to_node_id.toString(),
            };
            set({ edges: [...get().edges, newEdge] });
        } catch (error) {
            console.error('Error adding edge:', error);
        }
    },
    removeEdge: async (id) => {
        try {
            await api.delete(`/edges/${id}`);
            set({ edges: get().edges.filter(e => e.id !== id) });
        } catch (error) {
            console.error('Error deleting edge:', error);
        }
    },


    // --- Characters Management ---
    addCharacter: async (projectId, charData) => {
        try {
            const randomColor = mentionColorPalette[Math.floor(Math.random() * mentionColorPalette.length)];
            const payload = buildCharacterPayload(
                { ...charData, color: charData.color || randomColor },
                true,
                projectId
            );
            const res = await api.post('/characters/', payload);
            set((state) => ({ characters: [...state.characters, normalizeCharacterFromApi(res.data)] }));
        } catch (error) {
            console.error('Error adding character:', error);
        }
    },
    updateCharacter: async (id, data) => {
        try {
            const payload = buildCharacterPayload(data);
            const res = await api.put(`/characters/${id}`, payload);
            set((state) => ({
                characters: state.characters.map((c) => (c.id === id ? normalizeCharacterFromApi(res.data) : c)),
            }));
        } catch (error) {
            console.error('Error updating character:', error);
        }
    },
    removeCharacter: async (id) => {
        try {
            await api.delete(`/characters/${id}`);
            set((state) => ({
                characters: state.characters.filter((c) => c.id !== id),
            }));
        } catch (error) {
            console.error('Error deleting character:', error);
        }
    },
    randomizeAllCharacterColors: async (projectId) => {
        try {
            const res = await api.put(`/characters/project/${projectId}/randomize-colors`);
            set(() => ({
                characters: res.data.map(normalizeCharacterFromApi),
            }));
        } catch (error) {
            console.error('Error randomizing character colors:', error);
            get().showAlert("Error", "Failed to randomize character colors.");
        }
    },

    // --- Locations Management ---
    addLocation: async (projectId, locData) => {
        try {
            const randomColor = mentionColorPalette[Math.floor(Math.random() * mentionColorPalette.length)];
            const payload = { ...locData, project_id: projectId, color: locData.color || randomColor };
            const res = await api.post('/locations/', payload);
            set((state) => ({ locations: [...state.locations, res.data] }));
        } catch (error) {
            console.error('Error adding location:', error);
        }
    },
    updateLocation: async (id, data) => {
        try {
            const res = await api.put(`/locations/${id}`, data);
            set((state) => ({
                locations: state.locations.map((l) => (l.id === id ? res.data : l)),
            }));
        } catch (error) {
            console.error('Error updating location:', error);
        }
    },
    removeLocation: async (id) => {
        try {
            await api.delete(`/locations/${id}`);
            set((state) => ({
                locations: state.locations.filter((l) => l.id !== id),
            }));
        } catch (error) {
            console.error('Error deleting location:', error);
        }
    },

    // --- Chapters Management ---
    addChapter: async (projectId, chapterData) => {
        try {
            const res = await api.post('/chapters/', { ...chapterData, project_id: projectId });
            set((state) => ({ chapters: [...state.chapters, res.data] }));
        } catch (error) {
            console.error('Error adding chapter:', error);
        }
    },
    updateChapter: async (id, data) => {
        try {
            const res = await api.put(`/chapters/${id}`, data);
            set((state) => ({
                chapters: state.chapters.map((c) => (c.id === id ? res.data : c)),
            }));
        } catch (error) {
            console.error('Error updating chapter:', error);
        }
    },
    removeChapter: async (id) => {
        try {
            await api.delete(`/chapters/${id}`);
            set((state) => {
                const isCurrent = state.currentChapterId === id;
                return {
                    chapters: state.chapters.filter((c) => c.id !== id),
                    currentChapterId: isCurrent ? null : state.currentChapterId,
                };
            });
        } catch (error) {
            console.error('Error deleting chapter:', error);
        }
    },

    updateProjectSettings: async (projectId, settings) => {
        try {
            const res = await api.put(`/projects/${projectId}`, settings);
            set({ project: res.data });
        } catch (error) {
            console.error('Error updating project settings:', error);
        }
    },

    updateViewport: async (projectId, viewport) => {
        // Debounce or sync periodically if needed, for now sync on move end
        try {
            await api.put(`/projects/${projectId}`, { last_viewport: viewport });
            set({ viewport });
        } catch (error) {
            console.error('Error updating viewport:', error);
        }
    },

    logout: () => {
        localStorage.removeItem('token');
        window.location.href = '/login';
    }
}));

export default useStore;
