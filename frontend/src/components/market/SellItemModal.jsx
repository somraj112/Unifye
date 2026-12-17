import React, { useState } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import { UploadCloud } from 'lucide-react';

const SellItemModal = ({ isOpen, onClose, onSell, isListing }) => {
  const [formData, setFormData] = useState({
    title: '',
    price: '',
    category: 'Books',
    description: '',
    images: null
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (e) => {
     setFormData(prev => ({ ...prev, category: e.target.value }));
  }

  const handleFileChange = (e) => {
      // In a real app, we'd handle file upload here
      setFormData(prev => ({ ...prev, images: e.target.files[0] }));
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    onSell(formData);
  };

  const categoryOptions = [
      { value: 'Books', label: 'Books' },
      { value: 'Electronics', label: 'Electronics' },
      { value: 'Stationery', label: 'Stationery' },
      { value: 'Others', label: 'Others' }
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Sell an Item">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input 
            label="Item Title" 
            name="title" 
            value={formData.title} 
            onChange={handleChange} 
            placeholder="Ex: Scientific Calculator"
            required
        />
        
        <div className="grid grid-cols-1 min-[440px]:grid-cols-2 gap-4">
            <Input 
                label="Price (₹)" 
                name="price" 
                type="number"
                value={formData.price} 
                onChange={handleChange} 
                placeholder="Ex: 500"
                required
            />
            <Select 
                label="Category" 
                name="category"
                value={formData.category}
                onChange={handleSelectChange}
                options={categoryOptions}
            />
        </div>

        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="w-full rounded-xl border border-gray-300 bg-white shadow-sm focus:border-(--pine) focus:ring-(--pine) min-h-[80px]"
                placeholder="Condition, details, etc."
            />
        </div>

        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Image</label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-xl hover:border-(--pine) transition-colors bg-gray-50">
                <div className="space-y-1 text-center">
                    <UploadCloud className="mx-auto h-12 w-12 text-gray-400" />
                    <div className="flex text-sm text-gray-600">
                        <label htmlFor="image-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-(--clay) hover:text-(--forest) focus-within:outline-none">
                            <span>Upload an image</span>
                            <input id="image-upload" name="image-upload" type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
                        </label>
                    </div>
                    {formData.images && (
                         <p className="text-sm text-(--pine) font-semibold mt-2">Selected: {formData.images.name}</p>
                    )}
                </div>
            </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-50">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" isLoading={isListing}>List Item</Button>
        </div>
      </form>
    </Modal>
  );
};

export default SellItemModal;
