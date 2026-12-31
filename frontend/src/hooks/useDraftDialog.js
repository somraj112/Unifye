import { useState } from 'react';

export default function useDraftDialog() {
  const [dialog, setDialog] = useState(null);

  // Each opening owns its draft, even when editing the same item twice.
  const open = (item = null) => setDialog({ item, saving: false });
  const close = () => setDialog(current => current === dialog ? null : current);

  async function save(request) {
    if (!dialog || dialog.saving) return false;
    const pending = { ...dialog, saving: true };
    setDialog(pending);
    try {
      await request();
      setDialog(current => current === pending ? null : current);
      // The list still needs refreshing if another editor opened during the save.
      return true;
    } catch (error) {
      setDialog(current => current === pending ? dialog : current);
      throw error;
    }
  }

  return { open, close, save, isOpen: !!dialog, item: dialog?.item, saving: !!dialog?.saving };
}
