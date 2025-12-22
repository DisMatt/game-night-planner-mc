import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Folder, Gamepad2, ArrowLeft } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { GameCard } from '@/components/games/GameCard';

export default function SharedFolder() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();

  const folderQuery = useQuery({
    queryKey: ['shared-folder', token],
    queryFn: async () => {
      if (!token) return null;
      const { data, error } = await supabase
        .from('folders')
        .select('*')
        .eq('share_token', token)
        .eq('is_public', true)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!token,
  });

  const gamesQuery = useQuery({
    queryKey: ['shared-folder-games', folderQuery.data?.id],
    queryFn: async () => {
      if (!folderQuery.data?.id) return [];
      const { data, error } = await supabase
        .from('games')
        .select('*')
        .eq('folder_id', folderQuery.data.id)
        .order('name', { ascending: true });
      
      if (error) throw error;
      return data;
    },
    enabled: !!folderQuery.data?.id,
  });

  if (folderQuery.isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-16 text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
        </main>
      </div>
    );
  }

  if (!folderQuery.data) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-16 text-center">
          <div className="h-20 w-20 rounded-2xl bg-muted mx-auto flex items-center justify-center mb-4">
            <Folder className="h-10 w-10 text-muted-foreground" />
          </div>
          <h1 className="font-display text-2xl font-bold">Folder Not Found</h1>
          <p className="text-muted-foreground mt-2">This folder doesn't exist or is private.</p>
          <Button variant="ghost" onClick={() => navigate('/')} className="mt-4">Go Home</Button>
        </main>
      </div>
    );
  }

  const folder = folderQuery.data;
  const games = gamesQuery.data ?? [];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-8">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>

        {/* Folder Header */}
        <div className="card-interactive p-6 mb-8">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-xl gradient-warm flex items-center justify-center">
              <Folder className="h-8 w-8 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">{folder.name}</h1>
              {folder.description && <p className="text-muted-foreground mt-1">{folder.description}</p>}
            </div>
          </div>
        </div>

        {/* Games */}
        <div className="mb-6 flex items-center gap-2">
          <Gamepad2 className="h-5 w-5 text-primary" />
          <h2 className="font-display text-xl font-semibold">Games ({games.length})</h2>
        </div>

        {games.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Gamepad2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No games in this folder yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {games.map(game => (
              <div key={game.id} className="card-interactive overflow-hidden">
                <div className="aspect-[4/3] overflow-hidden bg-muted">
                  {game.thumbnail && <img src={game.thumbnail} alt={game.name} className="h-full w-full object-cover" />}
                </div>
                <div className="p-4">
                  <h3 className="font-display font-semibold line-clamp-1">{game.name}</h3>
                  {game.year_published && <p className="text-sm text-muted-foreground">{game.year_published}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
