import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface FolderInDB {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  is_public: boolean;
  share_token: string | null;
  created_at: string;
  updated_at: string;
}

export function useFolders() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const foldersQuery = useQuery({
    queryKey: ['folders', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('folders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      return data as FolderInDB[];
    },
    enabled: !!user,
  });

  const createFolderMutation = useMutation({
    mutationFn: async ({ name, description, isPublic }: { name: string; description?: string; isPublic?: boolean }) => {
      if (!user) throw new Error('Must be logged in');
      
      const { data, error } = await supabase
        .from('folders')
        .insert({
          user_id: user.id,
          name,
          description: description || null,
          is_public: isPublic ?? false,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders', user?.id] });
      toast({ title: 'Folder created' });
    },
    onError: (error) => {
      toast({ title: 'Error creating folder', description: error.message, variant: 'destructive' });
    },
  });

  const updateFolderMutation = useMutation({
    mutationFn: async ({ id, name, description, isPublic }: { id: string; name?: string; description?: string; isPublic?: boolean }) => {
      const updates: Partial<FolderInDB> = {};
      if (name !== undefined) updates.name = name;
      if (description !== undefined) updates.description = description;
      if (isPublic !== undefined) updates.is_public = isPublic;

      const { error } = await supabase
        .from('folders')
        .update(updates)
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders', user?.id] });
    },
  });

  const deleteFolderMutation = useMutation({
    mutationFn: async (folderId: string) => {
      const { error } = await supabase
        .from('folders')
        .delete()
        .eq('id', folderId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['games', user?.id] });
      toast({ title: 'Folder deleted' });
    },
    onError: (error) => {
      toast({ title: 'Error deleting folder', description: error.message, variant: 'destructive' });
    },
  });

  return {
    folders: foldersQuery.data ?? [],
    isLoading: foldersQuery.isLoading,
    error: foldersQuery.error,
    createFolder: createFolderMutation.mutateAsync,
    updateFolder: updateFolderMutation.mutateAsync,
    deleteFolder: deleteFolderMutation.mutateAsync,
  };
}
