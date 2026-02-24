import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, X } from 'lucide-react';
import useStore from '../../store/useStore';

const ConfirmModal = () => {
    const { confirmConfig, closeConfirm } = useStore();

    const handleConfirm = () => {
        if (confirmConfig?.onConfirm) {
            confirmConfig.onConfirm();
        }
        closeConfirm();
    };

    const handleCancel = () => {
        if (confirmConfig?.onCancel) {
            confirmConfig.onCancel();
        }
        closeConfirm();
    };

    return (
        <AnimatePresence>
            {confirmConfig?.isOpen && (
                <div className="fixed inset-0 z-100 flex items-center justify-center p-4 sm:p-0">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={handleCancel}
                        className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        className="relative w-full max-w-sm bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden"
                    >
                        <div className="p-6">
                            <div className="flex items-start gap-4">
                                <div className="shrink-0 w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
                                    <HelpCircle size={20} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-lg font-bold text-gray-900 mb-1">
                                        {confirmConfig.title || 'Confirm'}
                                    </h3>
                                    <p className="text-sm text-gray-500 leading-relaxed">
                                        {confirmConfig.message}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3">
                            <button
                                onClick={handleCancel}
                                className="px-5 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-200 bg-gray-100 rounded-xl transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirm}
                                className={`px-5 py-2 text-sm font-semibold text-white rounded-xl transition-colors shadow-sm ${confirmConfig.isDestructive
                                    ? 'bg-rose-500 hover:bg-rose-600'
                                    : 'bg-blue-600 hover:bg-blue-700'
                                    }`}
                            >
                                Confirm
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default ConfirmModal;
