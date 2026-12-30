import React, { useState } from 'react';
import useFilteredList from '../hooks/useFilteredList';
import { Plus } from 'lucide-react';
import ItemCard from '../components/lostfound/ItemCard';
import ReportItemModal from '../components/lostfound/ReportItemModal';
import Button from '../components/ui/Button';
import Loader from '../components/ui/Loader';
import EmptyState from '../components/ui/EmptyState';
import Tabs from '../components/ui/Tabs';
import lostfoundService from '../services/lostfound.service';
import toast from 'react-hot-toast';

const LostFound = () => {
  const { items, loading, filter: activeTab, setFilter: setActiveTab, refresh } =
    useFilteredList(lostfoundService.getItems, 'All', 'Failed to fetch items');
  const [dialog, setDialog] = useState(null);

  const handleReportItem = async (itemData) => {
    // A user can close this dialog and start a new draft during the upload.
    const pending = { saving: true };
    setDialog(pending);
    try {
        await lostfoundService.reportItem(itemData);
        toast.success("Item reported successfully!");
        setDialog(current => current === pending ? null : current);
        refresh();
    } catch (error) {
        console.error("Failed to report item", error);
        toast.error("Failed to report item");
        setDialog(current => current === pending ? dialog : current);
    }
  };

  const handleResolveItem = async (id) => {
      try {
          await lostfoundService.resolveItem(id);
          toast.success("Item resolved successfully!");
          refresh();
      } catch (error) {
          console.error("Failed to resolve item", error);
          toast.error("Failed to resolve item");
      }
  };

  const handleDeleteItem = async (id) => {
      if (window.confirm('Are you sure you want to remove this report?')) {
          try {
              await lostfoundService.deleteItem(id);
              toast.success("Report removed");
              refresh();
          } catch (error) {
               console.error("Failed to delete item", error);
               toast.error("Failed to remove report");
          }
      }
  };

  const tabs = ['All', 'Lost', 'Found'];

  return (
    <div className="max-w-6xl mx-auto py-5 md:py-8 lg:px-4">
      {/* Header */}
      <div className="flex justify-between items-center mb-5 md:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Lost & Found</h1>
        <Button icon={Plus} onClick={() => setDialog({ saving: false })}>Report</Button>
      </div>

      {/* Filters */}
      <div className="mb-5 md:mb-8">
        <Tabs 
            tabs={tabs} 
            activeTab={activeTab} 
            onTabChange={setActiveTab} 
        />
      </div>

      {/* Items Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
            <Loader size="lg" />
        </div>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
            {items.map((item) => (
                <ItemCard 
                    key={item._id || item.id} 
                    item={item} 
                    onResolve={handleResolveItem} 
                    onDelete={handleDeleteItem}
                />
            ))}
        </div>
      ) : (
        <EmptyState 
            title="No items found" 
            description="Everything seems to be in its place!" 
        />
      )}

      <ReportItemModal
        isOpen={!!dialog}
        onClose={() => setDialog(null)}
        onReport={handleReportItem}
        isReporting={dialog?.saving}
      />
    </div>
  );
};

export default LostFound;
