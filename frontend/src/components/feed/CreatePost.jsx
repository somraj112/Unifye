import React, { useState, useRef } from 'react';
import { Image, Video, X } from 'lucide-react';
import Button from '../ui/Button';

const MAX_POST_LENGTH = 1000;

const CreatePost = ({ onPost, isPosting }) => {
  const [content, setContent] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const length = content.trim().length;
  const canPost = length > 0 && length <= MAX_POST_LENGTH && !isPosting;

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const removeFile = () => {
    setFile(null);
    setPreview(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canPost) return;
    const published = await onPost({ content, image: file });
    if (!published) return;
    setContent('');
    removeFile();
  };

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-6">
      <div className="flex space-x-2 sm:space-x-4">
        <div className="flex-shrink-0">
           <div className="h-10 w-10 rounded-full bg-(--peach) flex items-center justify-center font-bold text-(--clay)">
              ME
           </div>
        </div>
        <div className="min-w-0 flex-1">
          <textarea
            value={content}
            disabled={isPosting}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's happening on campus?"
            className="w-full resize-none border-none focus:ring-0 text-gray-900 placeholder-gray-400 text-lg min-h-[80px] p-0"
          />
          
          {length > MAX_POST_LENGTH && (
            <p role="alert" className="text-sm text-(--clay)">
              Your draft has {length} characters. The limit is {MAX_POST_LENGTH}.
            </p>
          )}
          {file && !length && (
            <p className="text-sm text-(--muted)">Add a caption to post this attachment.</p>
          )}
          {file && preview && (
              <div className="relative mb-4 mt-2 inline-block rounded-xl overflow-hidden border border-gray-200">
                  {file.type.startsWith('video/') ? (
                      <video src={preview} className="max-h-60 w-auto" controls />
                  ) : (
                      <img src={preview} alt="Preview" className="max-h-60 w-auto object-contain" />
                  )}
                  <button 
                      aria-label="Remove attachment"
                      disabled={isPosting}
                      onClick={removeFile}
                      className="absolute top-2 right-2 bg-gray-900/50 text-white p-1 rounded-full hover:bg-gray-900 focus:outline-none"
                  >
                      <X size={16} />
                  </button>
              </div>
          )}

          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-50">
            <div className="flex gap-0 sm:gap-2">
              <input 
                  type="file" 
                  accept="image/*" 
                  disabled={isPosting}
                  className="hidden" 
                  ref={imageInputRef} 
                  onChange={handleFileChange} 
              />
              <button 
                  aria-label="Attach image"
                  disabled={isPosting}
                  onClick={() => imageInputRef.current?.click()}
                  className="p-2 text-gray-400 hover:text-(--clay) hover:bg-(--peach) rounded-full transition-colors"
                  type="button"
              >
                <Image size={20} />
              </button>
              
              <input 
                  type="file" 
                  accept="video/*" 
                  disabled={isPosting}
                  className="hidden" 
                  ref={videoInputRef} 
                  onChange={handleFileChange} 
              />
              <button 
                  aria-label="Attach video"
                  disabled={isPosting}
                  onClick={() => videoInputRef.current?.click()}
                  className="p-2 text-gray-400 hover:text-(--clay) hover:bg-(--peach) rounded-full transition-colors"
                  type="button"
              >
                <Video size={20} />
              </button>
            </div>
            <Button 
                onClick={handleSubmit} 
                disabled={!canPost}
                isLoading={isPosting}
                size="sm"
                className="rounded-full px-4 sm:px-6"
            >
              Post
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreatePost;
