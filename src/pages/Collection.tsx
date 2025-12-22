import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Grid, List, Search, LogIn, Users, Heart, Trash2, Star, Dices } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { GameSearch } from '@/components/games/GameSearch';
import { GameCard } from '@/components/games/GameCard';
import { FolderManager } from '@/components/games/FolderManager';
import { CreateCustomGameDialog, CustomGameData } from '@/components/games/CreateCustomGameDialog';
import { GameDetailModal } from '@/components/games/GameDetailModal';
import { useGames, GameInDB } from '@/hooks/useGames';
import { useFolders } from '@/hooks/useFolders';
import { useFriendsCollection } from '@/hooks/useFriendsCollection';
import { useWishlist, WishlistItem } from '@/hooks/useWishlist';
import { useFriendsWishlist } from '@/hooks/useFriendsWishlist';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface GameWithExpansions extends GameInDB {
  expansions: GameInDB[];
  modifiedMinPlayers?: number;
  modifiedMaxPlayers?: number;
  modifiedPlayingTime?: number;
}

// Helper to convert DB game to BGGGameDetails-like format for GameCard
function gameToCardFormat(game: GameInDB) {
  return {
    id: game.bgg_id,
    name: game.name,
    yearPublished: game.year_published?.toString() || '',
    thumbnail: game.thumbnail || '',
    image: game.image || '',
    minPlayers: game.min_players || 0,
    maxPlayers: game.max_players || 0,
    playingTime: game.playing_time || 0,
    rating: game.rating || 0,
    weight: game.complexity || 0,
    description: game.description || '',
    categories: [],
    mechanics: [],
    designers: [],
    publishers: [],
    minPlayTime: 0,
    maxPlayTime: 0,
    minAge: 0,
  };
}

// Helper to convert wishlist item to card format
function wishlistToCardFormat(item: WishlistItem) {
  return {
    id: item.bgg_id,
    name: item.name,
    yearPublished: item.year_published?.toString() || '',
    thumbnail: item.thumbnail || '',
    image: item.image || '',
    minPlayers: item.min_players || 0,
    maxPlayers: item.max_players || 0,
    playingTime: item.playing_time || 0,
    rating: item.rating || 0,
    weight: item.complexity || 0,
    description: item.description || '',
    categories: [],
    mechanics: [],
    designers: [],
    publishers: [],
    minPlayTime: 0,
    maxPlayTime: 0,
    minAge: 0,
  };
}

const priorityLabels: Record<number, { label: string; color: string }> = {
  1: { label: 'Must Have', color: 'text-red-500' },
  2: { label: 'Really Want', color: 'text-orange-500' },
  3: { label: 'Would Like', color: 'text-yellow-500' },
  4: { label: 'Thinking About', color: 'text-blue-500' },
  5: { label: 'Maybe Someday', color: 'text-muted-foreground' },
};

export default function Collection() {
  const { user, loading: authLoading } = useAuth();
  const { games, isLoading: gamesLoading, removeGame, addCustomGame, isAddingCustom } = useGames();
  const { folders } = useFolders();
  const { wishlist, isLoading: wishlistLoading, removeFromWishlist } = useWishlist();
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [friendsSearchQuery, setFriendsSearchQuery] = useState('');
  const [wishlistSearchQuery, setWishlistSearchQuery] = useState('');
  const [friendsWishlistSearchQuery, setFriendsWishlistSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [addGameOpen, setAddGameOpen] = useState(false);
  const [addWishlistOpen, setAddWishlistOpen] = useState(false);
  const [customGameOpen, setCustomGameOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'my-collection' | 'friends' | 'wishlist' | 'friends-wishlist'>('my-collection');
  const [selectedGameForDetail, setSelectedGameForDetail] = useState<GameWithExpansions | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const { games: friendsGames, isLoading: friendsLoading, hasFriends } = useFriendsCollection(friendsSearchQuery);
  const { wishlistItems: friendsWishlistItems, isLoading: friendsWishlistLoading, hasFriends: hasWishlistFriends } = useFriendsWishlist(friendsWishlistSearchQuery);

  // Process games to group expansions with base games and calculate modified stats
  const processedGames = useMemo(() => {
    const baseGames: GameWithExpansions[] = [];
    const unlinkedExpansions: GameInDB[] = [];
    const linkedExpansionIds = new Set<string>();

    // First pass: identify all expansions linked to base games
    games.forEach(game => {
      if (game.is_expansion && game.base_game_id) {
        linkedExpansionIds.add(game.id);
      }
    });

    // Second pass: build base games with their expansions
    games.forEach(game => {
      if (!game.is_expansion) {
        // Find all expansions for this base game
        const expansions = games.filter(g => g.is_expansion && g.base_game_id === game.id);
        
        // Calculate modified stats from expansions
        let modifiedMinPlayers = game.min_players;
        let modifiedMaxPlayers = game.max_players;
        let modifiedPlayingTime = game.playing_time;

        expansions.forEach(exp => {
          if (exp.modifies_min_players && exp.min_players) {
            modifiedMinPlayers = exp.min_players;
          }
          if (exp.modifies_max_players && exp.max_players) {
            modifiedMaxPlayers = exp.max_players;
          }
          if (exp.modifies_playing_time && exp.playing_time) {
            modifiedPlayingTime = exp.playing_time;
          }
        });

        baseGames.push({
          ...game,
          expansions,
          modifiedMinPlayers: modifiedMinPlayers ?? undefined,
          modifiedMaxPlayers: modifiedMaxPlayers ?? undefined,
          modifiedPlayingTime: modifiedPlayingTime ?? undefined,
        });
      } else if (!game.base_game_id) {
        // Unlinked expansion
        unlinkedExpansions.push(game);
      }
    });

    return { baseGames, unlinkedExpansions };
  }, [games]);

  const filteredCollection = useMemo(() => {
    const allDisplayGames = [...processedGames.baseGames, ...processedGames.unlinkedExpansions];
    
    return allDisplayGames.filter(game => {
      if (selectedFolder && game.folder_id !== selectedFolder) {
        return false;
      }
      if (searchQuery) {
        return game.name.toLowerCase().includes(searchQuery.toLowerCase());
      }
      return true;
    });
  }, [processedGames, selectedFolder, searchQuery]);

  const filteredWishlist = wishlist.filter(item => {
    if (wishlistSearchQuery) {
      return item.name.toLowerCase().includes(wishlistSearchQuery.toLowerCase());
    }
    return true;
  });

  const handleRemoveGame = async (gameId: string, gameName: string) => {
    try {
      await removeGame(gameId);
      toast({
        title: 'Game removed',
        description: `${gameName} has been removed from your collection.`,
      });
    } catch (error) {
      // Error handled by hook
    }
  };

  const handleRemoveFromWishlist = async (itemId: string, gameName: string) => {
    try {
      await removeFromWishlist(itemId);
      toast({
        title: 'Removed from wishlist',
        description: `${gameName} has been removed from your wishlist.`,
      });
    } catch (error) {
      // Error handled by hook
    }
  };

  const handleAddCustomGame = async (gameData: CustomGameData) => {
    try {
      await addCustomGame(gameData);
      toast({
        title: 'Custom game added!',
        description: `${gameData.name} has been added to your collection.`,
      });
      setCustomGameOpen(false);
    } catch (error) {
      // Error handled by hook
    }
  };

  const handleExport = () => {
    const headers = ['Name', 'Year', 'Players', 'Play Time', 'Rating', 'Complexity'];
    const rows = games.map(game => [
      game.name,
      game.year_published || '',
      `${game.min_players || ''}-${game.max_players || ''}`,
      `${game.playing_time || ''} min`,
      game.rating?.toFixed(1) || '',
      game.complexity?.toFixed(1) || '',
    ]);
    
    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'my-board-game-collection.csv';
    link.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: 'Export complete',
      description: 'Your collection has been exported to CSV.',
    });
  };

  const selectedFolderName = selectedFolder 
    ? folders.find(f => f.id === selectedFolder)?.name 
    : 'All Games';

  // Show sign-in prompt if not authenticated
  if (!authLoading && !user) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-16">
          <div className="max-w-md mx-auto text-center space-y-6">
            <div className="h-20 w-20 rounded-2xl gradient-warm mx-auto flex items-center justify-center">
              <LogIn className="h-10 w-10 text-primary-foreground" />
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground">
              Sign in to view your collection
            </h1>
            <p className="text-muted-foreground">
              Create an account to start tracking your board game collection.
            </p>
            <Button variant="hero" size="lg" onClick={() => navigate('/auth')}>
              Sign In
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <aside className="lg:w-64 flex-shrink-0">
            <div className="sticky top-24 space-y-6">
              <Dialog open={addGameOpen} onOpenChange={setAddGameOpen}>
                <DialogTrigger asChild>
                  <Button variant="hero" className="w-full">
                    <Plus className="h-4 w-4" />
                    Add Games
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="font-display text-xl">
                      Search BoardGameGeek
                    </DialogTitle>
                  </DialogHeader>
                  <div className="mt-4">
                    <GameSearch onGameAdded={() => setAddGameOpen(false)} />
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={addWishlistOpen} onOpenChange={setAddWishlistOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <Heart className="h-4 w-4" />
                    Add to Wishlist
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="font-display text-xl">
                      Add to Wishlist
                    </DialogTitle>
                  </DialogHeader>
                  <div className="mt-4">
                    <GameSearch mode="wishlist" onGameAdded={() => setAddWishlistOpen(false)} />
                  </div>
                </DialogContent>
              </Dialog>

              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => setCustomGameOpen(true)}
              >
                <Dices className="h-4 w-4" />
                Create Custom Game
              </Button>

              <FolderManager
                selectedFolder={selectedFolder}
                onSelectFolder={setSelectedFolder}
              />

              <Button 
                variant="outline" 
                className="w-full"
                onClick={handleExport}
                disabled={games.length === 0}
              >
                <Download className="h-4 w-4" />
                Export to CSV
              </Button>
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'my-collection' | 'friends' | 'wishlist' | 'friends-wishlist')}>
              <TabsList className="mb-6 flex-wrap">
                <TabsTrigger value="my-collection">My Collection</TabsTrigger>
                <TabsTrigger value="wishlist" className="gap-2">
                  <Heart className="h-4 w-4" />
                  Wishlist
                </TabsTrigger>
                <TabsTrigger value="friends" className="gap-2">
                  <Users className="h-4 w-4" />
                  Friends' Games
                </TabsTrigger>
                <TabsTrigger value="friends-wishlist" className="gap-2">
                  <Heart className="h-4 w-4" />
                  Friends' Wishlists
                </TabsTrigger>
              </TabsList>

              <TabsContent value="my-collection" className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-foreground">
                      {selectedFolderName}
                    </h1>
                    <p className="text-muted-foreground">
                      {filteredCollection.length} {filteredCollection.length === 1 ? 'game' : 'games'}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="text"
                        placeholder="Search collection..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <div className="flex rounded-lg border border-border overflow-hidden">
                      <Button
                        variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                        size="icon"
                        onClick={() => setViewMode('grid')}
                        className="rounded-none"
                      >
                        <Grid className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                        size="icon"
                        onClick={() => setViewMode('list')}
                        className="rounded-none"
                      >
                        <List className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {gamesLoading && (
                  <div className="text-center py-16">
                    <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
                    <p className="text-muted-foreground mt-4">Loading collection...</p>
                  </div>
                )}

                {!gamesLoading && games.length === 0 && (
                  <div className="text-center py-16 space-y-4">
                    <div className="text-6xl">🎲</div>
                    <h2 className="font-display text-xl font-semibold text-foreground">
                      Your collection is empty
                    </h2>
                    <p className="text-muted-foreground max-w-md mx-auto">
                      Start building your collection by searching for games on BoardGameGeek.
                    </p>
                    <Button 
                      variant="hero" 
                      onClick={() => setAddGameOpen(true)}
                    >
                      <Plus className="h-4 w-4" />
                      Add Your First Game
                    </Button>
                  </div>
                )}

                {!gamesLoading && games.length > 0 && filteredCollection.length === 0 && (
                  <div className="text-center py-16 space-y-4">
                    <p className="text-muted-foreground">
                      No games found matching your criteria.
                    </p>
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedFolder(null);
                      }}
                    >
                      Clear Filters
                    </Button>
                  </div>
                )}

                {!gamesLoading && filteredCollection.length > 0 && (
                  <div className={cn(
                    viewMode === 'grid' 
                      ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6"
                      : "space-y-4"
                  )}>
                    {filteredCollection.map((game, index) => {
                      const isProcessedGame = 'expansions' in game;
                      const gameWithExp = isProcessedGame ? game as GameWithExpansions : null;
                      
                      return (
                        <div 
                          key={game.id}
                          className="animate-fade-in"
                          style={{ animationDelay: `${index * 50}ms` }}
                        >
                          <GameCard
                            game={gameToCardFormat(game)}
                            inCollection={true}
                            onRemove={() => handleRemoveGame(game.id, game.name)}
                            onClick={gameWithExp && gameWithExp.expansions.length > 0 ? () => setSelectedGameForDetail(gameWithExp) : undefined}
                            isExpansion={game.is_expansion}
                            expansionCount={gameWithExp?.expansions.length ?? 0}
                            modifiedMinPlayers={gameWithExp?.modifiedMinPlayers}
                            modifiedMaxPlayers={gameWithExp?.modifiedMaxPlayers}
                            modifiedPlayingTime={gameWithExp?.modifiedPlayingTime}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="friends" className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-foreground">
                      Friends' Collections
                    </h1>
                    <p className="text-muted-foreground">
                      {friendsGames.length} {friendsGames.length === 1 ? 'game' : 'games'} found
                    </p>
                  </div>
                  
                  <div className="relative flex-1 sm:w-64 sm:flex-initial">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Search friends' games..."
                      value={friendsSearchQuery}
                      onChange={(e) => setFriendsSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                {!hasFriends && (
                  <div className="text-center py-16 space-y-4">
                    <div className="h-20 w-20 rounded-2xl bg-muted mx-auto flex items-center justify-center">
                      <Users className="h-10 w-10 text-muted-foreground" />
                    </div>
                    <h2 className="font-display text-xl font-semibold text-foreground">
                      No friends yet
                    </h2>
                    <p className="text-muted-foreground max-w-md mx-auto">
                      Add friends to see what games they have in their collections.
                    </p>
                    <Button variant="hero" onClick={() => navigate('/friends')}>
                      Find Friends
                    </Button>
                  </div>
                )}

                {hasFriends && friendsLoading && (
                  <div className="text-center py-16">
                    <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
                    <p className="text-muted-foreground mt-4">Searching friends' collections...</p>
                  </div>
                )}

                {hasFriends && !friendsLoading && friendsGames.length === 0 && (
                  <div className="text-center py-16 space-y-4">
                    <p className="text-muted-foreground">
                      {friendsSearchQuery ? 'No games found matching your search.' : 'Your friends haven\'t added any games yet.'}
                    </p>
                    {friendsSearchQuery && (
                      <Button variant="outline" onClick={() => setFriendsSearchQuery('')}>
                        Clear Search
                      </Button>
                    )}
                  </div>
                )}

                {hasFriends && !friendsLoading && friendsGames.length > 0 && (
                  <div className={cn(
                    viewMode === 'grid' 
                      ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6"
                      : "space-y-4"
                  )}>
                    {friendsGames.map((game, index) => (
                      <div 
                        key={game.id}
                        className="animate-fade-in relative"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <div className="absolute top-2 right-2 z-10 bg-background/90 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-medium text-muted-foreground">
                          {game.owner.display_name || 'Friend'}
                        </div>
                        <GameCard
                          game={gameToCardFormat(game)}
                          inCollection={false}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="wishlist" className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-foreground">My Wishlist</h1>
                    <p className="text-muted-foreground">{filteredWishlist.length} {filteredWishlist.length === 1 ? 'game' : 'games'}</p>
                  </div>
                  <div className="relative flex-1 sm:w-64 sm:flex-initial">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input type="text" placeholder="Search wishlist..." value={wishlistSearchQuery} onChange={(e) => setWishlistSearchQuery(e.target.value)} className="pl-10" />
                  </div>
                </div>

                {wishlistLoading && (
                  <div className="text-center py-16">
                    <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
                    <p className="text-muted-foreground mt-4">Loading wishlist...</p>
                  </div>
                )}

                {!wishlistLoading && wishlist.length === 0 && (
                  <div className="text-center py-16 space-y-4">
                    <div className="text-6xl">💝</div>
                    <h2 className="font-display text-xl font-semibold text-foreground">Your wishlist is empty</h2>
                    <p className="text-muted-foreground max-w-md mx-auto">Add games you want to your wishlist.</p>
                    <Button variant="hero" onClick={() => setAddWishlistOpen(true)}><Heart className="h-4 w-4" />Add to Wishlist</Button>
                  </div>
                )}

                {!wishlistLoading && filteredWishlist.length > 0 && (
                  <div className={cn(viewMode === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6" : "space-y-4")}>
                    {filteredWishlist.map((item, index) => (
                      <div key={item.id} className="animate-fade-in relative" style={{ animationDelay: `${index * 50}ms` }}>
                        <div className="absolute top-2 left-2 z-10 bg-background/90 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                          <Star className={cn("h-3 w-3", priorityLabels[item.priority]?.color)} />
                          {priorityLabels[item.priority]?.label}
                        </div>
                        <GameCard game={wishlistToCardFormat(item)} inCollection={false} onRemove={() => handleRemoveFromWishlist(item.id, item.name)} showActions={true} addButtonLabel="Remove" addButtonIcon={<Trash2 className="h-4 w-4" />} />
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="friends-wishlist" className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-foreground">Friends' Wishlists</h1>
                    <p className="text-muted-foreground">{friendsWishlistItems.length} {friendsWishlistItems.length === 1 ? 'game' : 'games'}</p>
                  </div>
                  <div className="relative flex-1 sm:w-64 sm:flex-initial">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input type="text" placeholder="Search friends' wishlists..." value={friendsWishlistSearchQuery} onChange={(e) => setFriendsWishlistSearchQuery(e.target.value)} className="pl-10" />
                  </div>
                </div>

                {!hasWishlistFriends && (
                  <div className="text-center py-16 space-y-4">
                    <div className="h-20 w-20 rounded-2xl bg-muted mx-auto flex items-center justify-center"><Users className="h-10 w-10 text-muted-foreground" /></div>
                    <h2 className="font-display text-xl font-semibold text-foreground">No friends yet</h2>
                    <p className="text-muted-foreground max-w-md mx-auto">Add friends to see their wishlists.</p>
                    <Button variant="hero" onClick={() => navigate('/friends')}>Find Friends</Button>
                  </div>
                )}

                {hasWishlistFriends && !friendsWishlistLoading && friendsWishlistItems.length > 0 && (
                  <div className={cn(viewMode === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6" : "space-y-4")}>
                    {friendsWishlistItems.map((item, index) => (
                      <div key={item.id} className="animate-fade-in relative" style={{ animationDelay: `${index * 50}ms` }}>
                        <div className="absolute top-2 right-2 z-10 bg-background/90 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-medium text-muted-foreground">{item.owner.display_name || 'Friend'}</div>
                        <div className="absolute top-2 left-2 z-10 bg-background/90 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                          <Star className={cn("h-3 w-3", priorityLabels[item.priority]?.color)} />
                          {priorityLabels[item.priority]?.label}
                        </div>
                        <GameCard game={wishlistToCardFormat(item)} inCollection={false} showActions={false} />
                      </div>
                    ))}
                  </div>
                )}

                {hasWishlistFriends && !friendsWishlistLoading && friendsWishlistItems.length === 0 && (
                  <div className="text-center py-16 space-y-4">
                    <p className="text-muted-foreground">{friendsWishlistSearchQuery ? 'No games found.' : 'Your friends haven\'t added any games to their wishlists yet.'}</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>

      <CreateCustomGameDialog
        open={customGameOpen}
        onOpenChange={setCustomGameOpen}
        onConfirm={handleAddCustomGame}
        baseGames={games}
        isAdding={isAddingCustom}
      />

      <GameDetailModal
        open={!!selectedGameForDetail}
        onOpenChange={(open) => !open && setSelectedGameForDetail(null)}
        game={selectedGameForDetail}
        onRemoveGame={handleRemoveGame}
        onRemoveExpansion={handleRemoveGame}
      />
    </div>
  );
}
