import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, MapPin, Search, Trash2, Edit2, Image as ImageIcon } from 'lucide-react';
import useStore from '../../store/useStore';
import CustomInput from '../ui/CustomInput';
import CustomTextArea from '../ui/CustomTextArea';
import CustomFileInput from '../ui/CustomFileInput';
import { useParams } from 'react-router-dom';

const LocationsPanel = () => {
    const { projectId } = useParams();
    const { locations, addLocation, updateLocation, removeLocation } = useStore();
    const [searchTerm, setSearchTerm] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingLoc, setEditingLoc] = useState(null);

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        climate: '',
        photo: '',
        importance: '',
        color: ''
    });

    const filteredLocations = locations.filter(l =>
        l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.description.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleOpenForm = (loc = null) => {
        if (loc) {
            setEditingLoc(loc.id);
            setFormData({ ...loc });
        } else {
            setEditingLoc(null);
            setFormData({ name: '', description: '', climate: '', photo: '', importance: '', color: '' });
        }
        setIsFormOpen(true);
    };

    const handleSave = (e) => {
        e.preventDefault();
        if (!formData.name || !formData.description) return;

        if (editingLoc) {
            updateLocation(editingLoc, formData);
        } else {
            addLocation(projectId, formData);
        }
        setIsFormOpen(false);
    };

    return (
        <div className="h-full flex flex-col pt-2 pb-8 px-8 max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-theme-text tracking-tight">Locations</h2>
                    <p className="text-theme-text-muted text-sm mt-1">Manage the settings and worldbuilding elements.</p>
                </div>
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleOpenForm()}
                    className="bg-theme-accent hover:brightness-110 text-white px-4 py-2 rounded-xl shadow-sm text-sm font-medium transition-colors flex items-center gap-2"
                >
                    <Plus size={16} />
                    Add Location
                </motion.button>
            </div>

            <div className="mb-6 relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-text-muted z-10" />
                <CustomInput
                    placeholder="Search locations by name or description..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-y-auto pb-20">
                {filteredLocations.length === 0 ? (
                    <div className="col-span-full flex flex-col items-center justify-center py-20 bg-theme-node backdrop-blur-xl border border-white/60 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.03)] theme-panel">
                        <MapPin size={48} className="text-theme-text-muted mb-4" />
                        <p className="text-theme-text-muted font-medium">No locations found.</p>
                    </div>
                ) : (
                    filteredLocations.map(loc => (
                        <motion.div
                            key={loc.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-theme-node backdrop-blur-xl border border-white/60 rounded-2xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] transition-all group relative flex flex-col h-full theme-panel"
                        >
                            <div className="flex items-start gap-4 mb-4">
                                <div className="w-12 h-12 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center relative border-2 border-white shadow-sm" style={{ backgroundColor: (loc.color || '#a7f3d0') + '22', borderColor: (loc.color || '#34d399') + '66' }}>
                                    {loc.photo ? (
                                        <img src={loc.photo} alt={loc.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <MapPin size={20} style={{ color: loc.color || '#10b981' }} />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-semibold text-theme-text truncate" title={loc.name}>{loc.name}</h3>
                                    <span className="text-xs font-medium px-2 py-0.5 rounded-md border inline-block mt-1" style={{ color: loc.color || '#10b981', backgroundColor: (loc.color || '#10b981') + '22', borderColor: (loc.color || '#10b981') + '55' }}>
                                        {loc.climate || 'Setting'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex-1">
                                <p className="text-sm text-theme-text-muted line-clamp-4 leading-relaxed bg-white/10 p-3 rounded-xl border border-white/20 h-full">
                                    {loc.description}
                                </p>
                            </div>

                            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1.5 bg-theme-node backdrop-blur-md p-1 rounded-lg border border-white/20 shadow-sm">
                                <button onClick={() => handleOpenForm(loc)} className="p-1.5 text-theme-text-muted hover:text-theme-accent hover:bg-white/10 rounded-md transition-colors" title="Edit">
                                    <Edit2 size={14} />
                                </button>
                                <button onClick={() => removeLocation(loc.id)} className="p-1.5 text-theme-text-muted hover:text-rose-400 hover:bg-white/10 rounded-md transition-colors" title="Delete">
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>

            {/* Glassmorphism Modal for Add/Edit */}
            {isFormOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-gray-900/20 backdrop-blur-sm"
                        onClick={() => setIsFormOpen(false)}
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="bg-theme-node backdrop-blur-2xl rounded-3xl p-8 w-full max-w-2xl relative z-10 shadow-[0_24px_60px_rgb(0,0,0,0.15)] border border-white/60 max-h-[90vh] flex flex-col theme-panel"
                    >
                        <h3 className="text-xl font-bold text-theme-text mb-6">
                            {editingLoc ? 'Edit Location' : 'Add New Location'}
                        </h3>

                        <form onSubmit={handleSave} className="space-y-5 overflow-y-auto pr-2 custom-scrollbar">
                            <div className="flex gap-6 items-start">
                                    <div className="w-24 h-24 rounded-2xl bg-white/10 border-2 border-dashed border-white/20 flex flex-col items-center justify-center cursor-pointer hover:bg-white/10 transition-colors shrink-0 group overflow-hidden relative">
                                        {formData.photo ? (
                                            <img src={formData.photo} alt="Location" className="w-full h-full object-cover" />
                                        ) : (
                                            <>
                                            <ImageIcon size={24} className="text-theme-text-muted group-hover:text-theme-accent transition-colors mb-2" />
                                            <span className="text-[10px] text-theme-text-muted font-medium">Add Photo</span>
                                            </>
                                        )}
                                    <CustomFileInput
                                        accept="image/*"
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                        onChange={(e) => {
                                            if (e.target.files[0]) {
                                                setFormData({ ...formData, photo: URL.createObjectURL(e.target.files[0]) })
                                            }
                                        }}
                                    />
                                </div>
                                <div className="flex-1 space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-theme-text-muted mb-1.5 uppercase tracking-wide">Name *</label>
                                        <CustomInput
                                            required
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="The Prancing Pony..."
                                        />
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="flex-1">
                                            <label className="block text-xs font-semibold text-theme-text-muted mb-1.5 uppercase tracking-wide">Climate/Type (Optional)</label>
                                            <CustomInput
                                                value={formData.climate}
                                                onChange={(e) => setFormData({ ...formData, climate: e.target.value })}
                                                placeholder="Tavern, Forest, City..."
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-theme-text-muted mb-1.5 uppercase tracking-wide">Description / Lore *</label>
                                <CustomTextArea
                                    required
                                    rows="4"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Visual description and history..."
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-theme-text-muted mb-1.5 uppercase tracking-wide">Story Importance (Optional)</label>
                                <CustomTextArea
                                    rows="2"
                                    value={formData.importance}
                                    onChange={(e) => setFormData({ ...formData, importance: e.target.value })}
                                    placeholder="Why does this place matter?"
                                />
                            </div>

                            <div className="pt-6 flex justify-end gap-3 border-t border-white/10 mt-6 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setIsFormOpen(false)}
                                    className="px-5 py-2.5 text-sm font-medium text-theme-text-muted hover:bg-white/10 rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2.5 text-sm font-medium text-white bg-theme-accent hover:brightness-110 rounded-xl shadow-sm transition-colors"
                                >
                                    {editingLoc ? 'Save Changes' : 'Create Location'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default LocationsPanel;
