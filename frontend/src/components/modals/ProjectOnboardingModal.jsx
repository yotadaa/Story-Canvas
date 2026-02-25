import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2, Sparkles, ChevronRight, Check } from 'lucide-react';
import useStore from '../../store/useStore';
import CustomInput from '../ui/CustomInput';
import CustomTextArea from '../ui/CustomTextArea';
import api from '../../api/axiosConfig';

const ProjectOnboardingModal = ({ isOpen, onClose, projectId }) => {
    const { updateProjectSettings, fetchProjectData } = useStore();
    const [step, setStep] = useState('question'); // 'question', 'summary', 'refining'
    const [qaHistory, setQaHistory] = useState([]);
    const [currentQuestion, setCurrentQuestion] = useState({
        question: "First, what language will you be writing in?",
        options: ["English", "Indonesian", "Spanish", "French", "Japanese"]
    });
    const [customAnswer, setCustomAnswer] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    // For final summary
    const [summary, setSummary] = useState({
        title: "",
        description: "",
        characters: []
    });

    useEffect(() => {
        if (!isOpen) {
            setStep('question');
            setQaHistory([]);
            setCurrentQuestion({
                question: "First, what language will you be writing in?",
                options: ["English", "Indonesian", "Spanish", "French", "Japanese"]
            });
            setCustomAnswer("");
            setSummary({ title: "", description: "", characters: [] });
        }
    }, [isOpen]);

    const handleAnswerQuestion = async (answer) => {
        const newHistory = [...qaHistory, { question: currentQuestion.question, answer }];
        setQaHistory(newHistory);
        setCustomAnswer("");

        if (newHistory.length >= 5) {
            setStep('refining');
        } else {
            await fetchNextQuestion(newHistory);
        }
    };

    const fetchNextQuestion = async (history) => {
        setIsLoading(true);
        try {
            const res = await api.post('/ai/onboarding/question', { previous_qa: history });
            setCurrentQuestion(res.data);
        } catch (error) {
            console.error("Failed to fetch next question:", error);
            // Fallback so it doesn't get stuck
            setCurrentQuestion({
                question: "Tell me more about the main conflict.",
                options: ["Man vs Nature", "Man vs Society", "Internal Struggle", "A powerful villain"]
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleGenerateSummary = async () => {
        setIsLoading(true);
        setStep('summary');
        try {
            const res = await api.post('/ai/onboarding/summary', { previous_qa: qaHistory });
            setSummary(res.data);
        } catch (error) {
            console.error("Failed to fetch summary:", error);
            setSummary({
                title: "My New Story",
                description: "Failed to generate summary. Please edit manually.",
                characters: []
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleSaveSummary = async () => {
        setIsLoading(true);
        try {
            // Update project title and description
            await updateProjectSettings(projectId, {
                title: summary.title,
                description: summary.description
            });

            // Create characters
            for (const char of summary.characters) {
                await api.post(`/characters/`, {
                    project_id: projectId,
                    name: char.name,
                    description: char.description,
                    personality_json: {
                        role: char.role,
                        personality: char.personality,
                        goals: char.goals
                    },
                    color: '#6366f1' // default color
                });
            }

            // Fetch chapters to see if any exist
            const chaptersRes = await api.get(`/chapters/project/${projectId}`);
            let targetChapterId = null;

            if (chaptersRes.data && chaptersRes.data.length > 0) {
                // Use the last existing chapter
                targetChapterId = chaptersRes.data[chaptersRes.data.length - 1].id;
            } else {
                // Create a starting Chapter
                const chapterRes = await api.post('/chapters/', {
                    project_id: projectId,
                    title: "Chapter 1",
                    order_index: 0
                });
                targetChapterId = chapterRes.data.id;
            }

            // Create starting Narrative node (fallback to description or placeholder if missing)
            const narrativeText = summary.starting_narrative || summary.description || "Start writing your story here...";

            await api.post('/nodes/', {
                project_id: projectId,
                chapter_id: targetChapterId,
                type: 'narration',
                content: narrativeText,
                pos_x: 0,
                pos_y: 0,
                width: 384,
                metadata_json: {}
            });

            // Refresh data
            await fetchProjectData(projectId);

            onClose();
        } catch (error) {
            console.error("Failed to save onboarding summary:", error);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
                onClick={onClose}
            />

            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-white rounded-3xl p-8 w-full max-w-2xl relative z-10 shadow-2xl flex flex-col max-h-[90vh]"
            >
                <div className="flex items-center justify-between mb-8 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-theme-accent/10 flex items-center justify-center text-theme-accent">
                            <Sparkles size={20} />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-gray-800">Define Your Story</h3>
                            <p className="text-sm text-gray-500">Answer a few questions to build your world.</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <X size={20} className="text-gray-500" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                    <AnimatePresence mode="wait">
                        {(step === 'question' || step === 'refining') && (
                            <motion.div
                                key="question-step"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-6"
                            >
                                <div className="space-y-4">
                                    {qaHistory.map((qa, i) => (
                                        <div key={i} className="flex flex-col gap-1 text-sm bg-gray-50 rounded-xl p-4 border border-gray-100">
                                            <span className="font-medium text-gray-700">{qa.question}</span>
                                            <span className="text-theme-accent font-medium pl-4 border-l-2 border-theme-accent/30">{qa.answer}</span>
                                        </div>
                                    ))}
                                </div>

                                {isLoading ? (
                                    <div className="flex flex-col items-center justify-center py-12 text-theme-accent">
                                        <Loader2 size={32} className="animate-spin mb-4" />
                                        <p className="text-sm font-medium">Generating next question...</p>
                                    </div>
                                ) : (
                                    <>
                                        {step === 'refining' ? (
                                            <div className="bg-theme-accent/5 rounded-2xl p-6 border border-theme-accent/20 text-center">
                                                <h4 className="text-lg font-bold text-gray-800 mb-2">Great foundation!</h4>
                                                <p className="text-sm text-gray-600 mb-6">We have enough to generate a solid summary for your project. You can choose to define more details or finalize it now.</p>
                                                <div className="flex justify-center gap-3">
                                                    <button
                                                        onClick={() => {
                                                            setStep('question');
                                                            fetchNextQuestion(qaHistory);
                                                        }}
                                                        className="px-6 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                                                    >
                                                        Define More
                                                    </button>
                                                    <button
                                                        onClick={handleGenerateSummary}
                                                        className="px-6 py-2.5 rounded-xl bg-theme-accent text-white font-medium hover:bg-theme-accent/90 transition-colors shadow-m flex items-center gap-2"
                                                    >
                                                        Done, Generate Summary <ChevronRight size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="bg-white border rounded-2xl p-6 shadow-sm">
                                                <h4 className="text-lg font-bold text-gray-800 mb-6">{currentQuestion.question}</h4>

                                                <div className="flex flex-wrap gap-2 mb-6">
                                                    {currentQuestion.options?.map((opt, i) => (
                                                        <button
                                                            key={i}
                                                            onClick={() => handleAnswerQuestion(opt)}
                                                            className="px-4 py-2 rounded-lg bg-gray-50 border border-gray-200 text-sm font-medium text-gray-700 hover:border-theme-accent hover:text-theme-accent transition-colors"
                                                        >
                                                            {opt}
                                                        </button>
                                                    ))}
                                                </div>

                                                <div className="flex gap-2">
                                                    <CustomInput
                                                        value={customAnswer}
                                                        onChange={(e) => setCustomAnswer(e.target.value)}
                                                        placeholder="Or type your own answer..."
                                                        className="flex-1 rounded-xl bg-gray-50 border border-gray-200 px-4 py-2.5 text-sm"
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter' && customAnswer.trim()) {
                                                                handleAnswerQuestion(customAnswer.trim());
                                                            }
                                                        }}
                                                    />
                                                    <button
                                                        onClick={() => customAnswer.trim() && handleAnswerQuestion(customAnswer.trim())}
                                                        disabled={!customAnswer.trim()}
                                                        className="px-4 py-2.5 rounded-xl bg-gray-800 text-white font-medium hover:bg-gray-700 transition-colors disabled:opacity-50"
                                                    >
                                                        Submit
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </motion.div>
                        )}

                        {step === 'summary' && (
                            <motion.div
                                key="summary-step"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-6"
                            >
                                {isLoading ? (
                                    <div className="flex flex-col items-center justify-center py-20 text-theme-accent">
                                        <Loader2 size={40} className="animate-spin mb-4" />
                                        <p className="text-lg font-medium">Crafting your story universe...</p>
                                    </div>
                                ) : (
                                    <div className="space-y-6">
                                        <div>
                                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Project Title</label>
                                            <CustomInput
                                                value={summary.title}
                                                onChange={(e) => setSummary({ ...summary, title: e.target.value })}
                                                className="w-full text-lg font-bold px-4 py-3 bg-gray-50 border-gray-200 rounded-xl"
                                            />
                                        </div>
                                        <div className="flex-shrink-0">
                                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Synopsis</label>
                                            <CustomTextArea
                                                rows={5}
                                                value={summary.description}
                                                onChange={(e) => setSummary({ ...summary, description: e.target.value })}
                                                className="w-full text-sm leading-relaxed px-4 py-3 bg-gray-50 border-gray-200 rounded-xl resize-none shrink-0 overflow-y-auto"
                                            />
                                        </div>

                                        <div>
                                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 block">Suggested Characters</label>
                                            <div className="space-y-3">
                                                {summary.characters.map((char, index) => (
                                                    <div key={index} className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex flex-col gap-2">
                                                        <div className="flex gap-2">
                                                            <input
                                                                className="font-bold bg-transparent text-gray-800 border-b border-gray-200 pb-1 flex-1 focus:outline-none focus:border-theme-accent"
                                                                value={char.name}
                                                                onChange={(e) => {
                                                                    const newChars = [...summary.characters];
                                                                    newChars[index].name = e.target.value;
                                                                    setSummary({ ...summary, characters: newChars });
                                                                }}
                                                            />
                                                            <input
                                                                className="text-sm bg-transparent text-gray-500 border-b border-gray-200 pb-1 w-1/3 text-right focus:outline-none focus:border-theme-accent"
                                                                value={char.role}
                                                                onChange={(e) => {
                                                                    const newChars = [...summary.characters];
                                                                    newChars[index].role = e.target.value;
                                                                    setSummary({ ...summary, characters: newChars });
                                                                }}
                                                            />
                                                        </div>
                                                        <textarea
                                                            className="text-sm bg-transparent text-gray-600 resize-none w-full focus:outline-none border-b border-transparent focus:border-theme-accent"
                                                            rows={2}
                                                            value={char.description}
                                                            onChange={(e) => {
                                                                const newChars = [...summary.characters];
                                                                newChars[index].description = e.target.value;
                                                                setSummary({ ...summary, characters: newChars });
                                                            }}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="pt-4 flex justify-end gap-3">
                                            <button
                                                onClick={() => setStep('refining')}
                                                className="px-6 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                                            >
                                                Back
                                            </button>
                                            <button
                                                onClick={handleSaveSummary}
                                                className="px-6 py-2.5 rounded-xl bg-theme-accent text-white font-medium hover:bg-theme-accent/90 transition-colors shadow-m flex items-center gap-2"
                                            >
                                                <Check size={16} /> Save & Start Writing
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </motion.div>
        </div>
    );
};

export default ProjectOnboardingModal;
