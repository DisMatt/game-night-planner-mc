import { useState, useEffect, useCallback } from 'react';
import { Search, Loader2, X, Heart } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { searchBoardGames, getGameDetails, BGGSearchResult, BGGGameDetails } from '@/lib/bgg-api';
import { GameCard } from './GameCard';
import { AddGameDialog } from './AddGameDialog';
import { AddToWishlistDialog } from './AddToWishlistDialog';
import { useGames, ExpansionOptions } from '@/hooks/useGames';
import { useWishlist } from '@/hooks/useWishlist';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface GameSearchProps {
  onGameAdded?: () => void;
  mode?: 'collection' | 'wishlist';
}

export function GameSearch({ onGameAdded, mode = 'collection' }: GameSearchProps) {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<BGGSearchResult[]>([]);
  const [gameDetails, setGameDetails] = useState<Map<string, BGGGameDetails>>(new Map());
  const [loading, setLoading] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState<Set<string>>(new Set());
  const [selectedGame, setSelectedGame] = useState<BGGGameDetails | null>(null);
  const [collectionDialogOpen, setCollectionDialogOpen] = useState(false);
  const [wishlistDialogOpen, setWishlistDialogOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const { games, addGame, isGameInCollection, isAdding } = useGames();
  const { addToWishlist, isInWishlist, isAdding: isAddingToWishlist } = useWishlist();

  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const results = await searchBoardGames(searchQuery);
      setSearchResults(results.slice(0, 20));
    } catch (error) {
      console.error('Search failed:', error);
      toast({
        title: 'Search failed',
        description: 'Could not connect to BoardGameGeek. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch(query);
    }, 500);
    return () => clearTimeout(timer);
  }, [query, performSearch]);

  useEffect(() => {
    const loadDetails = async () => {
      for (const result of searchResults) {
        if (!gameDetails.has(result.id) && !loadingDetails.has(result.id)) {
          setLoadingDetails(prev => new Set([...prev, result.id]));
          try {
            const details = await getGameDetails(result.id);
            if (details) {
              setGameDetails(prev => new Map([...prev, [result.id, details]]));
            }
          } catch (error) {
            console.error(`Failed to load details for ${result.id}:`, error);
          } finally {
            setLoadingDetails(prev => {
              const next = new Set(prev);
              next.delete(result.id);
              return next;
            });
          }
        }
      }
    };
    loadDetails();
  }, [searchResults, gameDetails, loadingDetails]);

  const handleAddClick = (game: BGGGameDetails) => {
    if (!user) {
      toast({
        title: 'Sign in required',
        description: 'Please sign in to add games.',
        variant: 'destructive',
      });
      return;
    }
    setSelectedGame(game);
    if (mode === 'wishlist') {
      setWishlistDialogOpen(true);
    } else {
      setCollectionDialogOpen(true);
    }
  };

  const handleConfirmAdd = async (options: ExpansionOptions) => {
    if (!selectedGame) return;
    
    try {
      await addGame({ game: selectedGame, expansionOptions: options });
      toast({
        title: 'Game added!',
        description: `${selectedGame.name} has been added to your collection.`,
      });
      setCollectionDialogOpen(false);
      setSelectedGame(null);
      onGameAdded?.();
    } catch (error) {
      // Error is handled by the hook
    }
  };

  const handleConfirmWishlist = async (priority: number, notes: string) => {
    if (!selectedGame) return;
    
    try {
      await addToWishlist({ game: selectedGame, priority, notes });
      toast({
        title: 'Added to wishlist!',
        description: `${selectedGame.name} has been added to your wishlist.`,
      });
      setWishlistDialogOpen(false);
      setSelectedGame(null);
      onGameAdded?.();
    } catch (error) {
      // Error is handled by the hook
    }
  };

  const clearSearch = () => {
    setQuery('');
    setSearchResults([]);
  };

  const isGameAdded = (bggId: string) => {
    return mode === 'wishlist' ? isInWishlist(bggId) : isGameInCollection(bggId);
  };

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search BoardGameGeek for games..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-12 pr-12 h-14 text-lg rounded-xl bg-card border-2 border-border focus:border-primary transition-colors"
        />
        {query && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2"
            onClick={clearSearch}
          >
            <X className="h-5 w-5" />
          </Button>
        )}
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Searching BoardGameGeek...</span>
        </div>
      )}

      {!loading && searchResults.length > 0 && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Found {searchResults.length} results for "{query}"
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {searchResults.map((result) => {
              const details = gameDetails.get(result.id);
              const isLoading = loadingDetails.has(result.id);
              
              if (isLoading || !details) {
                return (
                  <div key={result.id} className="card-interactive overflow-hidden animate-pulse">
                    <div className="aspect-[4/3] bg-muted" />
                    <div className="p-4 space-y-3">
                      <div className="h-5 bg-muted rounded w-3/4" />
                      <div className="h-4 bg-muted rounded w-1/2" />
                      <div className="h-10 bg-muted rounded w-full mt-4" />
                    </div>
                  </div>
                );
              }
              
              return (
                <GameCard
                  key={result.id}
                  game={details}
                  inCollection={isGameAdded(result.id)}
                  onAdd={() => handleAddClick(details)}
                  addButtonLabel={mode === 'wishlist' ? 'Add to Wishlist' : undefined}
                  addButtonIcon={mode === 'wishlist' ? <Heart className="h-4 w-4" /> : undefined}
                />
              );
            })}
          </div>
        </div>
      )}

      {!loading && query && searchResults.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No games found for "{query}"</p>
          <p className="text-sm text-muted-foreground mt-1">Try a different search term</p>
        </div>
      )}

      <AddGameDialog
        open={collectionDialogOpen}
        onOpenChange={setCollectionDialogOpen}
        game={selectedGame}
        baseGames={games}
        onConfirm={handleConfirmAdd}
        isAdding={isAdding}
      />

      <AddToWishlistDialog
        open={wishlistDialogOpen}
        onOpenChange={setWishlistDialogOpen}
        game={selectedGame}
        onConfirm={handleConfirmWishlist}
        isAdding={isAddingToWishlist}
      />
    </div>
  );
}
