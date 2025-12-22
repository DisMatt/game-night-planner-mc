import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { BGGGameDetails } from '@/lib/bgg-api';
import { useToast } from '@/hooks/use-toast';

export interface WishlistItem {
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
  priority: number;
  notes: string | null;
  added_at: string;
}

export function useWishlist() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const wishlistQuery = useQuery({
    queryKey: ['wishlist', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('wishlist')
        .select('*')
        .eq('user_id', user.id)
        .order('priority', { ascending: true })
        .order('added_at', { ascending: false });
      
      if (error) throw error;
      return data as WishlistItem[];
    },
    enabled: !!user,
  });

  const addToWishlistMutation = useMutation({
    mutationFn: async ({ game, priority = 3, notes }: { game: BGGGameDetails; priority?: number; notes?: string }) => {
      if (!user) throw new Error('Must be logged in');
      
      const { data, error } = await supabase
        .from('wishlist')
        .upsert({
          user_id: user.id,
          bgg_id: game.id,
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
          priority,
          notes: notes || null,
        }, { onConflict: 'user_id,bgg_id' })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist', user?.id] });
    },
    onError: (error) => {
      toast({ title: 'Error adding to wishlist', description: error.message, variant: 'destructive' });
    },
  });

  const removeFromWishlistMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const { error } = await supabase
        .from('wishlist')
        .delete()
        .eq('id', itemId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist', user?.id] });
    },
    onError: (error) => {
      toast({ title: 'Error removing from wishlist', description: error.message, variant: 'destructive' });
    },
  });

  const updatePriorityMutation = useMutation({
    mutationFn: async ({ itemId, priority }: { itemId: string; priority: number }) => {
      const { error } = await supabase
        .from('wishlist')
        .update({ priority })
        .eq('id', itemId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist', user?.id] });
    },
  });

  const isInWishlist = (bggId: string) => {
    return wishlistQuery.data?.some(item => item.bgg_id === bggId) ?? false;
  };

  return {
    wishlist: wishlistQuery.data ?? [],
    isLoading: wishlistQuery.isLoading,
    error: wishlistQuery.error,
    addToWishlist: addToWishlistMutation.mutateAsync,
    removeFromWishlist: removeFromWishlistMutation.mutateAsync,
    updatePriority: updatePriorityMutation.mutateAsync,
    isInWishlist,
    isAdding: addToWishlistMutation.isPending,
  };
}
