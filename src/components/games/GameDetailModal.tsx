import { Users, Clock, Star, Puzzle, Trash2, Calendar } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { GameInDB } from '@/hooks/useGames';
import { cn } from '@/lib/utils';

interface GameWithExpansions extends GameInDB {
  expansions: GameInDB[];
  modifiedMinPlayers?: number;
  modifiedMaxPlayers?: number;
  modifiedPlayingTime?: number;
}

interface GameDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  game: GameWithExpansions | null;
  onRemoveGame: (gameId: string, gameName: string) => void;
  onRemoveExpansion: (gameId: string, gameName: string) => void;
}

export function GameDetailModal({
  open,
  onOpenChange,
  game,
  onRemoveGame,
  onRemoveExpansion,
}: GameDetailModalProps) {
  if (!game) return null;

  const hasModifications = 
    game.modifiedMinPlayers !== game.min_players ||
    game.modifiedMaxPlayers !== game.max_players ||
    game.modifiedPlayingTime !== game.playing_time;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-display text-xl pr-8">{game.name}</DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-6 px-6">
          <div className="space-y-6 pb-4">
            {/* Game Image & Info */}
            <div className="flex gap-4">
              {(game.image || game.thumbnail) ? (
                <img
                  src={game.image || game.thumbnail || ''}
                  alt={game.name}
                  className="w-32 h-32 object-cover rounded-lg flex-shrink-0"
                />
              ) : (
                <div className="w-32 h-32 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-4xl">🎲</span>
                </div>
              )}

              <div className="flex-1 space-y-3">
                {game.year_published && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    {game.year_published}
                  </div>
                )}

                {/* Stats */}
                <div className="flex flex-wrap gap-4 text-sm">
                  {(game.modifiedMinPlayers || game.min_players) && (
                    <div className="flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className={cn(hasModifications && game.modifiedMinPlayers !== game.min_players && "text-primary font-medium")}>
                        {game.modifiedMinPlayers ?? game.min_players}-{game.modifiedMaxPlayers ?? game.max_players}
                      </span>
                      {hasModifications && (game.modifiedMaxPlayers !== game.max_players || game.modifiedMinPlayers !== game.min_players) && (
                        <span className="text-xs text-muted-foreground">(was {game.min_players}-{game.max_players})</span>
                      )}
                    </div>
                  )}
                  {(game.modifiedPlayingTime || game.playing_time) && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className={cn(hasModifications && game.modifiedPlayingTime !== game.playing_time && "text-primary font-medium")}>
                        {game.modifiedPlayingTime ?? game.playing_time} min
                      </span>
                      {hasModifications && game.modifiedPlayingTime !== game.playing_time && (
                        <span className="text-xs text-muted-foreground">(was {game.playing_time})</span>
                      )}
                    </div>
                  )}
                  {game.rating && game.rating > 0 && (
                    <div className="flex items-center gap-1.5">
                      <Star className="h-4 w-4 text-primary fill-primary" />
                      <span>{game.rating.toFixed(1)}</span>
                    </div>
                  )}
                </div>

                {game.description && (
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {game.description.replace(/&#10;/g, ' ').slice(0, 300)}...
                  </p>
                )}
              </div>
            </div>

            {/* Expansions */}
            {game.expansions.length > 0 && (
              <>
                <Separator />
                <div className="space-y-3">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Puzzle className="h-4 w-4 text-primary" />
                    Expansions ({game.expansions.length})
                  </h3>
                  <div className="space-y-2">
                    {game.expansions.map((expansion) => (
                      <div
                        key={expansion.id}
                        className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                      >
                        {(expansion.image || expansion.thumbnail) ? (
                          <img
                            src={expansion.image || expansion.thumbnail || ''}
                            alt={expansion.name}
                            className="w-12 h-12 object-cover rounded"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-muted rounded flex items-center justify-center">
                            <Puzzle className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{expansion.name}</p>
                          <div className="flex gap-3 text-xs text-muted-foreground">
                            {expansion.year_published && <span>{expansion.year_published}</span>}
                            {expansion.modifies_max_players && (
                              <Badge variant="secondary" className="text-xs py-0">
                                <Users className="h-3 w-3 mr-1" />
                                +Players
                              </Badge>
                            )}
                            {expansion.modifies_playing_time && (
                              <Badge variant="secondary" className="text-xs py-0">
                                <Clock className="h-3 w-3 mr-1" />
                                +Time
                              </Badge>
                            )}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => onRemoveExpansion(expansion.id, expansion.name)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Actions */}
            <Separator />
            <div className="flex justify-end">
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive"
                onClick={() => {
                  onRemoveGame(game.id, game.name);
                  onOpenChange(false);
                }}
              >
                <Trash2 className="h-4 w-4" />
                Remove from Collection
              </Button>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
