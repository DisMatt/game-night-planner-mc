import { useState } from 'react';
import { Dices, Users, Clock, Puzzle } from 'lucide-react';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { GameInDB } from '@/hooks/useGames';

const customGameSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200, 'Name must be less than 200 characters'),
  yearPublished: z.string().optional().refine(val => !val || /^\d{4}$/.test(val), 'Must be a valid year'),
  minPlayers: z.number().int().min(1).max(99).optional(),
  maxPlayers: z.number().int().min(1).max(99).optional(),
  playingTime: z.number().int().min(0).max(9999).optional(),
  description: z.string().max(5000, 'Description must be less than 5000 characters').optional(),
});

export interface CustomGameData {
  name: string;
  yearPublished: number | null;
  minPlayers: number | null;
  maxPlayers: number | null;
  playingTime: number | null;
  description: string | null;
  isExpansion: boolean;
  baseGameId: string | null;
}

interface CreateCustomGameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (game: CustomGameData) => void;
  baseGames: GameInDB[];
  isAdding: boolean;
}

export function CreateCustomGameDialog({
  open,
  onOpenChange,
  onConfirm,
  baseGames,
  isAdding,
}: CreateCustomGameDialogProps) {
  const [name, setName] = useState('');
  const [yearPublished, setYearPublished] = useState('');
  const [minPlayers, setMinPlayers] = useState('');
  const [maxPlayers, setMaxPlayers] = useState('');
  const [playingTime, setPlayingTime] = useState('');
  const [description, setDescription] = useState('');
  const [isExpansion, setIsExpansion] = useState(false);
  const [baseGameId, setBaseGameId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const resetForm = () => {
    setName('');
    setYearPublished('');
    setMinPlayers('');
    setMaxPlayers('');
    setPlayingTime('');
    setDescription('');
    setIsExpansion(false);
    setBaseGameId(null);
    setErrors({});
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm();
    }
    onOpenChange(newOpen);
  };

  const handleConfirm = () => {
    // Validate
    const result = customGameSchema.safeParse({
      name,
      yearPublished: yearPublished || undefined,
      minPlayers: minPlayers ? parseInt(minPlayers, 10) : undefined,
      maxPlayers: maxPlayers ? parseInt(maxPlayers, 10) : undefined,
      playingTime: playingTime ? parseInt(playingTime, 10) : undefined,
      description: description || undefined,
    });

    if (!result.success) {
      const newErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) {
          newErrors[err.path[0] as string] = err.message;
        }
      });
      setErrors(newErrors);
      return;
    }

    // Additional validation: max >= min
    const minP = minPlayers ? parseInt(minPlayers, 10) : null;
    const maxP = maxPlayers ? parseInt(maxPlayers, 10) : null;
    if (minP && maxP && maxP < minP) {
      setErrors({ maxPlayers: 'Max players must be greater than or equal to min players' });
      return;
    }

    onConfirm({
      name: name.trim(),
      yearPublished: yearPublished ? parseInt(yearPublished, 10) : null,
      minPlayers: minP,
      maxPlayers: maxP,
      playingTime: playingTime ? parseInt(playingTime, 10) : null,
      description: description.trim() || null,
      isExpansion,
      baseGameId: isExpansion ? baseGameId : null,
    });

    resetForm();
  };

  const availableBaseGames = baseGames.filter(g => !g.is_expansion);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Dices className="h-5 w-5 text-primary" />
            Create Custom Game
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Game Name *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter game name"
              maxLength={200}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>

          {/* Year Published */}
          <div className="space-y-2">
            <Label htmlFor="year">Year Published</Label>
            <Input
              id="year"
              value={yearPublished}
              onChange={(e) => setYearPublished(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="e.g. 2023"
              maxLength={4}
            />
            {errors.yearPublished && <p className="text-xs text-destructive">{errors.yearPublished}</p>}
          </div>

          {/* Players */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="minPlayers" className="flex items-center gap-1.5">
                <Users className="h-4 w-4" /> Min Players
              </Label>
              <Input
                id="minPlayers"
                type="number"
                min={1}
                max={99}
                value={minPlayers}
                onChange={(e) => setMinPlayers(e.target.value)}
                placeholder="1"
              />
              {errors.minPlayers && <p className="text-xs text-destructive">{errors.minPlayers}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxPlayers" className="flex items-center gap-1.5">
                <Users className="h-4 w-4" /> Max Players
              </Label>
              <Input
                id="maxPlayers"
                type="number"
                min={1}
                max={99}
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(e.target.value)}
                placeholder="4"
              />
              {errors.maxPlayers && <p className="text-xs text-destructive">{errors.maxPlayers}</p>}
            </div>
          </div>

          {/* Playing Time */}
          <div className="space-y-2">
            <Label htmlFor="playingTime" className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" /> Playing Time (minutes)
            </Label>
            <Input
              id="playingTime"
              type="number"
              min={0}
              max={9999}
              value={playingTime}
              onChange={(e) => setPlayingTime(e.target.value)}
              placeholder="60"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of the game..."
              rows={3}
              maxLength={5000}
            />
          </div>

          {/* Expansion checkbox */}
          <div className="flex items-center space-x-3 pt-2">
            <Checkbox
              id="is-expansion"
              checked={isExpansion}
              onCheckedChange={(checked) => setIsExpansion(checked === true)}
            />
            <Label htmlFor="is-expansion" className="flex items-center gap-2 cursor-pointer">
              <Puzzle className="h-4 w-4 text-primary" />
              This is an expansion
            </Label>
          </div>

          {/* Base game selector */}
          {isExpansion && (
            <div className="space-y-2 pl-6 border-l-2 border-primary/20">
              <Label htmlFor="base-game">Assign to base game (optional)</Label>
              <Select
                value={baseGameId || "none"}
                onValueChange={(value) => setBaseGameId(value === "none" ? null : value)}
              >
                <SelectTrigger id="base-game">
                  <SelectValue placeholder="Select a base game..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No base game</SelectItem>
                  {availableBaseGames.map((baseGame) => (
                    <SelectItem key={baseGame.id} value={baseGame.id}>
                      {baseGame.name} {baseGame.year_published ? `(${baseGame.year_published})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={isAdding || !name.trim()}>
            {isAdding ? 'Adding...' : 'Add to Collection'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
