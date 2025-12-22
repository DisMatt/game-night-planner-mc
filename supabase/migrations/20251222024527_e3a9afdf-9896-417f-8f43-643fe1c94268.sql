-- Add expansion tracking columns to games table
ALTER TABLE public.games 
ADD COLUMN is_expansion boolean NOT NULL DEFAULT false,
ADD COLUMN base_game_id uuid REFERENCES public.games(id) ON DELETE SET NULL,
ADD COLUMN modifies_min_players boolean NOT NULL DEFAULT false,
ADD COLUMN modifies_max_players boolean NOT NULL DEFAULT false,
ADD COLUMN modifies_playing_time boolean NOT NULL DEFAULT false;

-- Add index for base game lookups
CREATE INDEX idx_games_base_game_id ON public.games(base_game_id);

-- Add index for expansion queries
CREATE INDEX idx_games_is_expansion ON public.games(is_expansion) WHERE is_expansion = true;