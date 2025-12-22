import { useState } from 'react';
import { Puzzle, Clock, Users } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BGGGameDetails } from '@/lib/bgg-api';
import { GameInDB } from '@/hooks/useGames';

interface AddGameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  game: BGGGameDetails | null;
  baseGames: GameInDB[];
  onConfirm: (options: {
    isExpansion: boolean;
    baseGameId: string | null;
    modifiesMinPlayers: boolean;
    modifiesMaxPlayers: boolean;
    modifiesPlayingTime: boolean;
  }) => void;
  isAdding: boolean;
}

export function AddGameDialog({
  open,
  onOpenChange,
  game,
  baseGames,
  onConfirm,
  isAdding,
}: AddGameDialogProps) {
  const [isExpansion, setIsExpansion] = useState(false);
  const [baseGameId, setBaseGameId] = useState<string | null>(null);
  const [modifiesMinPlayers, setModifiesMinPlayers] = useState(false);
  const [modifiesMaxPlayers, setModifiesMaxPlayers] = useState(false);
  const [modifiesPlayingTime, setModifiesPlayingTime] = useState(false);

  const handleConfirm = () => {
    onConfirm({
      isExpansion,
      baseGameId: isExpansion ? baseGameId : null,
      modifiesMinPlayers: isExpansion ? modifiesMinPlayers : false,
      modifiesMaxPlayers: isExpansion ? modifiesMaxPlayers : false,
      modifiesPlayingTime: isExpansion ? modifiesPlayingTime : false,
    });
    // Reset state after confirm
    setIsExpansion(false);
    setBaseGameId(null);
    setModifiesMinPlayers(false);
    setModifiesMaxPlayers(false);
    setModifiesPlayingTime(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      // Reset state when closing
      setIsExpansion(false);
      setBaseGameId(null);
      setModifiesMinPlayers(false);
      setModifiesMaxPlayers(false);
      setModifiesPlayingTime(false);
    }
    onOpenChange(newOpen);
  };

  // Filter out expansions from base game list
  const availableBaseGames = baseGames.filter(g => !g.is_expansion);

  if (!game) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Add {game.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Expansion checkbox */}
          <div className="flex items-center space-x-3">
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

          {/* Expansion options */}
          {isExpansion && (
            <div className="space-y-4 pl-6 border-l-2 border-primary/20">
              {/* Base game selector */}
              <div className="space-y-2">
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
                {availableBaseGames.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Add the base game to your collection first to link this expansion.
                  </p>
                )}
              </div>

              {/* Modification checkboxes */}
              <div className="space-y-3">
                <p className="text-sm font-medium text-muted-foreground">
                  Does this expansion modify:
                </p>
                
                <div className="flex items-center space-x-3">
                  <Checkbox
                    id="modifies-min-players"
                    checked={modifiesMinPlayers}
                    onCheckedChange={(checked) => setModifiesMinPlayers(checked === true)}
                  />
                  <Label htmlFor="modifies-min-players" className="flex items-center gap-2 cursor-pointer text-sm">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    Minimum players
                  </Label>
                </div>

                <div className="flex items-center space-x-3">
                  <Checkbox
                    id="modifies-max-players"
                    checked={modifiesMaxPlayers}
                    onCheckedChange={(checked) => setModifiesMaxPlayers(checked === true)}
                  />
                  <Label htmlFor="modifies-max-players" className="flex items-center gap-2 cursor-pointer text-sm">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    Maximum players
                  </Label>
                </div>

                <div className="flex items-center space-x-3">
                  <Checkbox
                    id="modifies-playing-time"
                    checked={modifiesPlayingTime}
                    onCheckedChange={(checked) => setModifiesPlayingTime(checked === true)}
                  />
                  <Label htmlFor="modifies-playing-time" className="flex items-center gap-2 cursor-pointer text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    Playing time
                  </Label>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={isAdding}>
            {isAdding ? 'Adding...' : 'Add to Collection'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
