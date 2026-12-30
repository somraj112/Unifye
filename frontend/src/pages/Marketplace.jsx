import React, { useState } from 'react';
import useFilteredList from '../hooks/useFilteredList';
import { Plus } from 'lucide-react';
import ProductCard from '../components/market/ProductCard';
import SellItemModal from '../components/market/SellItemModal';
import Button from '../components/ui/Button';
import Loader from '../components/ui/Loader';
import EmptyState from '../components/ui/EmptyState';
import Tabs from '../components/ui/Tabs';
import marketService from '../services/market.service';
import toast from 'react-hot-toast';

const Marketplace = () => {
  const { items, loading, filter: activeCategory, setFilter: setActiveCategory, refresh } =
    useFilteredList(marketService.getItems, 'All', 'Failed to fetch market items');
  const [dialog, setDialog] = useState(null);

  const handleSellItem = async (itemData) => {
    // A user can close this dialog and start a new draft during the upload.
    const pending = { saving: true };
    setDialog(pending);
    try {
        await marketService.listItem(itemData);
        toast.success("Item listed successfully!");
        setDialog(current => current === pending ? null : current);
        refresh();
    } catch (error) {
        console.error("Failed to list item", error);
        toast.error("Failed to list item");
        setDialog(current => current === pending ? dialog : current);
    }
  };
  
  const handleDeleteItem = async (id) => {
      if (window.confirm('Are you sure you want to remove this listing?')) {
          try {
              await marketService.deleteItem(id);
              toast.success("Item removed");
              refresh();
          } catch (error) {
               console.error("Failed to delete item", error);
               toast.error("Failed to remove item");
          }
      }
  }

  const handleContact = (product) => {
      alert(`Contact seller for: ${product.title}\nIn valid app, this would open chat or show phone number.`);
  }

  const categories = ['All', 'Books', 'Electronics', 'Stationery', 'Others'];

  return (
    <div className="max-w-6xl mx-auto py-5 md:py-8 lg:px-4">
      {/* Header */}
      <div className="flex justify-between items-center mb-5 md:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Market</h1>
        <Button icon={Plus} onClick={() => setDialog({ saving: false })}>Sell</Button>
      </div>

      {/* Filters */}
      <div className="mb-5 md:mb-8 overflow-x-auto pb-2">
         <Tabs 
            tabs={categories} 
            activeTab={activeCategory} 
            onTabChange={setActiveCategory} 
        />
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
            <Loader size="lg" />
        </div>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
            {items.map((product) => (
                <ProductCard 
                    key={product._id || product.id} 
                    product={product} 
                    onContact={handleContact}
                    onDelete={handleDeleteItem}
                />
            ))}
        </div>
      ) : (
        <EmptyState 
            title="No items found" 
            description="Be the first to list something in this category!" 
        />
      )}

      <SellItemModal
        isOpen={!!dialog}
        onClose={() => setDialog(null)}
        onSell={handleSellItem}
        isListing={dialog?.saving}
      />
    </div>
  );
};

export default Marketplace;
