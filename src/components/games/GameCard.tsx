import { ReactNode } from 'react';
import { Users, Clock, Star, Plus, Check, Trash2, Puzzle } from 'lucide-react';
import { BGGGameDetails } from '@/lib/bgg-api';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface GameCardProps {
  game: BGGGameDetails;
  inCollection?: boolean;
  onAdd?: () => void;
  onRemove?: () => void;
  onClick?: () => void;
  showActions?: boolean;
  isExpansion?: boolean;
  baseGameName?: string;
  modifiesPlayers?: boolean;
  modifiesTime?: boolean;
  addButtonLabel?: string;
  addButtonIcon?: ReactNode;
  expansionCount?: number;
  modifiedMinPlayers?: number;
  modifiedMaxPlayers?: number;
  modifiedPlayingTime?: number;
}

export function GameCard({ 
  game, 
  inCollection = false, 
  onAdd, 
  onRemove, 
  onClick,
  showActions = true,
  isExpansion = false,
  baseGameName,
  modifiesPlayers = false,
  modifiesTime = false,
  addButtonLabel = 'Add to Collection',
  addButtonIcon,
  expansionCount = 0,
  modifiedMinPlayers,
  modifiedMaxPlayers,
  modifiedPlayingTime,
}: GameCardProps) {
  // Use modified values if provided
  const displayMinPlayers = modifiedMinPlayers ?? game.minPlayers;
  const displayMaxPlayers = modifiedMaxPlayers ?? game.maxPlayers;
  const displayPlayingTime = modifiedPlayingTime ?? game.playingTime;
  const hasModifications = modifiedMinPlayers !== undefined || modifiedMaxPlayers !== undefined || modifiedPlayingTime !== undefined;
  return (
    <div 
      className={cn(
        "group card-interactive overflow-hidden cursor-pointer",
        onClick && "cursor-pointer"
      )}
      onClick={onClick}
    >
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {(game.image || game.thumbnail) ? (
          <img
            src={game.image || game.thumbnail}
            alt={game.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-accent">
            <span className="text-4xl opacity-50">🎲</span>
          </div>
        )}
        
        {/* Rating Badge */}
        {game.rating > 0 && (
          <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-background/90 backdrop-blur-sm px-2.5 py-1 text-sm font-medium shadow-soft">
            <Star className="h-3.5 w-3.5 text-primary fill-primary" />
            <span>{game.rating.toFixed(1)}</span>
          </div>
        )}
        
        {/* Collection Badge */}
        {inCollection && !isExpansion && (
          <div className="absolute top-3 left-3 flex items-center gap-1 rounded-full gradient-warm px-2.5 py-1 text-xs font-medium text-primary-foreground shadow-soft">
            <Check className="h-3 w-3" />
            <span>In Collection</span>
          </div>
        )}
        
        {/* Expansion Count Badge */}
        {expansionCount > 0 && (
          <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-primary/90 backdrop-blur-sm px-2.5 py-1 text-xs font-medium text-primary-foreground shadow-soft">
            <Puzzle className="h-3 w-3" />
            <span>{expansionCount} expansion{expansionCount > 1 ? 's' : ''}</span>
          </div>
        )}
        
        {/* Expansion Badge */}
        {isExpansion && (
          <div className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-primary/90 backdrop-blur-sm px-2.5 py-1 text-xs font-medium text-primary-foreground shadow-soft">
            <Puzzle className="h-3 w-3" />
            <span>Expansion</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <h3 className="font-display font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors cursor-default">
              {game.name}
            </h3>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-md whitespace-normal">
            <p className="break-words">{game.name}</p>
          </TooltipContent>
        </Tooltip>
        
        {game.yearPublished && (
          <p className="text-sm text-muted-foreground mt-0.5">
            {game.yearPublished}
          </p>
        )}
        
        {/* Base game info for expansions */}
        {isExpansion && baseGameName && (
          <p className="text-xs text-primary mt-1 flex items-center gap-1">
            <Puzzle className="h-3 w-3" />
            for {baseGameName}
          </p>
        )}
        
        {/* Modification indicators */}
        {isExpansion && (modifiesPlayers || modifiesTime) && (
          <div className="flex gap-2 mt-1.5">
            {modifiesPlayers && (
              <span className="text-xs bg-accent text-accent-foreground px-1.5 py-0.5 rounded flex items-center gap-1">
                <Users className="h-3 w-3" /> +Players
              </span>
            )}
            {modifiesTime && (
              <span className="text-xs bg-accent text-accent-foreground px-1.5 py-0.5 rounded flex items-center gap-1">
                <Clock className="h-3 w-3" /> +Time
              </span>
            )}
          </div>
        )}

        {/* Stats */}
        <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
          {displayMinPlayers > 0 && (
            <div className="flex items-center gap-1.5">
              <Users className={cn("h-4 w-4", hasModifications && (displayMinPlayers !== game.minPlayers || displayMaxPlayers !== game.maxPlayers) && "text-primary")} />
              <span className={cn(hasModifications && (displayMinPlayers !== game.minPlayers || displayMaxPlayers !== game.maxPlayers) && "text-primary font-medium")}>
                {displayMinPlayers === displayMaxPlayers 
                  ? displayMinPlayers 
                  : `${displayMinPlayers}-${displayMaxPlayers}`}
              </span>
            </div>
          )}
          {displayPlayingTime > 0 && (
            <div className="flex items-center gap-1.5">
              <Clock className={cn("h-4 w-4", hasModifications && displayPlayingTime !== game.playingTime && "text-primary")} />
              <span className={cn(hasModifications && displayPlayingTime !== game.playingTime && "text-primary font-medium")}>
                {displayPlayingTime} min
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        {showActions && (
          <div className="mt-4 flex gap-2">
            {inCollection ? (
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove?.();
                }}
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </Button>
            ) : (
              <Button
                variant="hero"
                size="sm"
                className="w-full"
                onClick={(e) => {
                  e.stopPropagation();
                  onAdd?.();
                }}
              >
                {addButtonIcon || <Plus className="h-4 w-4" />}
                {addButtonLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
