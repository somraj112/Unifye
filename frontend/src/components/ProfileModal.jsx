import React, { useState } from 'react';
import { X, Camera, Loader2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';

const ProfileModal = ({ isOpen, onClose }) => {
  const { user, updateProfile } = useAuth();
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(user?.avatarUrl || '');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (avatarFile) return () => URL.revokeObjectURL(previewUrl);
  }, [avatarFile, previewUrl]);

  if (!isOpen || !user) return null;

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    setLoading(true);
    const formData = new FormData();
    if (bio !== user.bio) {
      formData.append('bio', bio);
    }
    if (avatarFile) {
      formData.append('avatar', avatarFile);
    }

    try {
      await updateProfile(formData);
      toast.success('Profile updated successfully');
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.msg || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-(--forest)/40 backdrop-blur-sm p-4">
      <div role="dialog" aria-label="User Profile" aria-modal="true" className="bg-white rounded-2xl w-full max-w-md shadow-xl max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain wrap-anywhere animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">User Profile</h2>
          <button 
            aria-label="Close profile"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6">
          <div className="flex flex-col items-center">
            {/* Avatar Upload */}
            <div className="relative group cursor-pointer mb-6">
              <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 border-4 border-white shadow-md">
                {previewUrl ? (
                  <img src={previewUrl} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-(--peach) text-(--clay)">
                    <User size={40} />
                  </div>
                )}
              </div>
              <label className="absolute bottom-0 right-0 flex size-9 items-center justify-center bg-(--forest) text-white rounded-full cursor-pointer md:inset-0 md:size-full md:bg-black/40 md:opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100">
                <Camera size={24} />
                <input 
                  type="file" 
                  aria-label="Choose profile photo"
                  disabled={loading}
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleAvatarChange} 
                />
              </label>
            </div>

            {/* Read-only Info */}
            <h3 className="text-xl font-bold text-gray-900">{user.name}</h3>
            <p className="text-gray-500 text-sm mb-4">{user.email}</p>

            <div className="w-full grid grid-cols-2 gap-4 mb-6">
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                <p className="text-xs text-gray-500 uppercase font-medium tracking-wider mb-1">College ID</p>
                <p className="text-sm font-semibold text-gray-900">{user.collegeId}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                <p className="text-xs text-gray-500 uppercase font-medium tracking-wider mb-1">Department</p>
                <p className="text-sm font-semibold text-gray-900">{user.department}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 col-span-2">
                <p className="text-xs text-gray-500 uppercase font-medium tracking-wider mb-1">Year</p>
                <p className="text-sm font-semibold text-gray-900">{user.year}</p>
              </div>
            </div>

            {/* Editable Bio */}
            <div className="w-full">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Bio
              </label>
              <textarea
                disabled={loading}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                placeholder="Tell us a little about yourself..."
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-(--pine) focus:border-(--pine) transition-colors resize-none text-sm"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-3 sm:px-6 py-4 bg-gray-50 border-t border-gray-100 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading || (bio === user.bio && !avatarFile)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-(--forest) border border-transparent rounded-lg hover:bg-(--pine) transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            Save Changes
          </button>
        </div>

      </div>
    </div>
  );
};

export default ProfileModal;
