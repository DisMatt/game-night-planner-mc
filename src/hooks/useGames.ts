import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { BGGGameDetails } from '@/lib/bgg-api';
import { useToast } from '@/hooks/use-toast';

export interface GameInDB {
  id: string;
  user_id: string;
  bgg_id: string;
  name: string;
  thumbnail: string | null;
  image: string | null;
  year_published: number | null;
  min_players: number | null;
  max_players: number | null;
  playing_time: number | null;
  rating: number | null;
  complexity: number | null;
  description: string | null;
  folder_id: string | null;
  added_at: string;
  is_expansion: boolean;
  base_game_id: string | null;
  modifies_min_players: boolean;
  modifies_max_players: boolean;
  modifies_playing_time: boolean;
}

export interface ExpansionOptions {
  isExpansion: boolean;
  baseGameId: string | null;
  modifiesMinPlayers: boolean;
  modifiesMaxPlayers: boolean;
  modifiesPlayingTime: boolean;
}

export interface CustomGameInput {
  name: string;
  yearPublished: number | null;
  minPlayers: number | null;
  maxPlayers: number | null;
  playingTime: number | null;
  description: string | null;
  isExpansion: boolean;
  baseGameId: string | null;
}

export function useGames() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const gamesQuery = useQuery({
    queryKey: ['games', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('games')
        .select('*')
        .eq('user_id', user.id)
        .order('added_at', { ascending: false });
      
      if (error) throw error;
      return data as GameInDB[];
    },
    enabled: !!user,
  });

  const addGameMutation = useMutation({
    mutationFn: async ({ 
      game, 
      folderId,
      expansionOptions 
    }: { 
      game: BGGGameDetails; 
      folderId?: string;
      expansionOptions?: ExpansionOptions;
    }) => {
      if (!user) throw new Error('Must be logged in');
      
      // Check if game already exists
      const { data: existing } = await supabase
        .from('games')
        .select('id')
        .eq('user_id', user.id)
        .eq('bgg_id', game.id)
        .maybeSingle();

      const gameData = {
        name: game.name,
        thumbnail: game.thumbnail,
        image: game.image,
        year_published: game.yearPublished ? parseInt(game.yearPublished, 10) || null : null,
        min_players: game.minPlayers,
        max_players: game.maxPlayers,
        playing_time: game.playingTime,
        rating: game.rating,
        complexity: game.weight,
        description: game.description,
        folder_id: folderId || null,
        is_expansion: expansionOptions?.isExpansion ?? false,
        base_game_id: expansionOptions?.baseGameId ?? null,
        modifies_min_players: expansionOptions?.modifiesMinPlayers ?? false,
        modifies_max_players: expansionOptions?.modifiesMaxPlayers ?? false,
        modifies_playing_time: expansionOptions?.modifiesPlayingTime ?? false,
      };

      if (existing) {
        // Update existing
        const { data, error } = await supabase
          .from('games')
          .update(gameData)
          .eq('id', existing.id)
          .select()
          .single();
        
        if (error) throw error;
        return data;
      } else {
        // Insert new
        const { data, error } = await supabase
          .from('games')
          .insert({
            ...gameData,
            user_id: user.id,
            bgg_id: game.id,
          })
          .select()
          .single();
        
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['games', user?.id] });
    },
    onError: (error) => {
      toast({ title: 'Error adding game', description: error.message, variant: 'destructive' });
    },
  });

  const removeGameMutation = useMutation({
    mutationFn: async (gameId: string) => {
      const { error } = await supabase
        .from('games')
        .delete()
        .eq('id', gameId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['games', user?.id] });
    },
    onError: (error) => {
      toast({ title: 'Error removing game', description: error.message, variant: 'destructive' });
    },
  });

  const updateGameFolderMutation = useMutation({
    mutationFn: async ({ gameId, folderId }: { gameId: string; folderId: string | null }) => {
      const { error } = await supabase
        .from('games')
        .update({ folder_id: folderId })
        .eq('id', gameId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['games', user?.id] });
    },
  });

  const addCustomGameMutation = useMutation({
    mutationFn: async (customGame: CustomGameInput) => {
      if (!user) throw new Error('Must be logged in');
      
      // Generate a unique custom ID
      const customBggId = `custom_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const { data, error } = await supabase
        .from('games')
        .insert({
          user_id: user.id,
          bgg_id: customBggId,
          name: customGame.name,
          year_published: customGame.yearPublished,
          min_players: customGame.minPlayers,
          max_players: customGame.maxPlayers,
          playing_time: customGame.playingTime,
          description: customGame.description,
          is_expansion: customGame.isExpansion,
          base_game_id: customGame.baseGameId,
          thumbnail: null,
          image: null,
          rating: null,
          complexity: null,
          folder_id: null,
          modifies_min_players: false,
          modifies_max_players: false,
          modifies_playing_time: false,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['games', user?.id] });
    },
    onError: (error) => {
      toast({ title: 'Error adding custom game', description: error.message, variant: 'destructive' });
    },
  });

  const isGameInCollection = (bggId: string) => {
    return gamesQuery.data?.some(g => g.bgg_id === bggId) ?? false;
  };

  return {
    games: gamesQuery.data ?? [],
    isLoading: gamesQuery.isLoading,
    error: gamesQuery.error,
    addGame: addGameMutation.mutateAsync,
    addCustomGame: addCustomGameMutation.mutateAsync,
    removeGame: removeGameMutation.mutateAsync,
    updateGameFolder: updateGameFolderMutation.mutateAsync,
    isGameInCollection,
    isAdding: addGameMutation.isPending,
    isAddingCustom: addCustomGameMutation.isPending,
  };
}
