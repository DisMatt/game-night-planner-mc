import { useState } from 'react';
import { Heart, Star } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { BGGGameDetails } from '@/lib/bgg-api';
import { cn } from '@/lib/utils';

interface AddToWishlistDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  game: BGGGameDetails | null;
  onConfirm: (priority: number, notes: string) => void;
  isAdding: boolean;
}

const priorityLabels = [
  { value: 1, label: 'Must Have', color: 'text-red-500' },
  { value: 2, label: 'Really Want', color: 'text-orange-500' },
  { value: 3, label: 'Would Like', color: 'text-yellow-500' },
  { value: 4, label: 'Thinking About', color: 'text-blue-500' },
  { value: 5, label: 'Maybe Someday', color: 'text-muted-foreground' },
];

export function AddToWishlistDialog({
  open,
  onOpenChange,
  game,
  onConfirm,
  isAdding,
}: AddToWishlistDialogProps) {
  const [priority, setPriority] = useState(3);
  const [notes, setNotes] = useState('');

  const handleConfirm = () => {
    onConfirm(priority, notes);
    setPriority(3);
    setNotes('');
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setPriority(3);
      setNotes('');
    }
    onOpenChange(newOpen);
  };

  if (!game) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            Add to Wishlist
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="flex gap-3 items-center">
            {game.thumbnail && (
              <img 
                src={game.image || game.thumbnail} 
                alt={game.name} 
                className="w-16 h-16 object-cover rounded-lg"
              />
            )}
            <div>
              <h3 className="font-semibold">{game.name}</h3>
              {game.yearPublished && (
                <p className="text-sm text-muted-foreground">{game.yearPublished}</p>
              )}
            </div>
          </div>

          {/* Priority selector */}
          <div className="space-y-3">
            <Label>Priority</Label>
            <div className="flex flex-wrap gap-2">
              {priorityLabels.map((p) => (
                <Button
                  key={p.value}
                  variant={priority === p.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPriority(p.value)}
                  className={cn(
                    'gap-1.5',
                    priority === p.value && 'ring-2 ring-primary ring-offset-2'
                  )}
                >
                  <Star className={cn('h-3 w-3', p.color, priority === p.value && 'fill-current')} />
                  {p.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Why do you want this game?"
              className="resize-none"
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={isAdding}>
            {isAdding ? 'Adding...' : 'Add to Wishlist'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
