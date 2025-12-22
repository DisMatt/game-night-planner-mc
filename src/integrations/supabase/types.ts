export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      event_bring_items: {
        Row: {
          created_at: string
          event_id: string
          game_id: string | null
          id: string
          item_name: string
          item_type: string
          participant_id: string | null
          quantity: number | null
        }
        Insert: {
          created_at?: string
          event_id: string
          game_id?: string | null
          id?: string
          item_name: string
          item_type: string
          participant_id?: string | null
          quantity?: number | null
        }
        Update: {
          created_at?: string
          event_id?: string
          game_id?: string | null
          id?: string
          item_name?: string
          item_type?: string
          participant_id?: string | null
          quantity?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "event_bring_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_bring_items_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_bring_items_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "event_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      event_date_options: {
        Row: {
          created_at: string
          date_option: string
          event_id: string
          id: string
        }
        Insert: {
          created_at?: string
          date_option: string
          event_id: string
          id?: string
        }
        Update: {
          created_at?: string
          date_option?: string
          event_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_date_options_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_date_votes: {
        Row: {
          created_at: string
          date_option_id: string
          id: string
          participant_id: string
          vote: string
        }
        Insert: {
          created_at?: string
          date_option_id: string
          id?: string
          participant_id: string
          vote: string
        }
        Update: {
          created_at?: string
          date_option_id?: string
          id?: string
          participant_id?: string
          vote?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_date_votes_date_option_id_fkey"
            columns: ["date_option_id"]
            isOneToOne: false
            referencedRelation: "event_date_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_date_votes_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "event_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      event_game_votes: {
        Row: {
          created_at: string
          event_id: string
          game_id: string
          id: string
          participant_id: string
          vote: number
        }
        Insert: {
          created_at?: string
          event_id: string
          game_id: string
          id?: string
          participant_id: string
          vote?: number
        }
        Update: {
          created_at?: string
          event_id?: string
          game_id?: string
          id?: string
          participant_id?: string
          vote?: number
        }
        Relationships: [
          {
            foreignKeyName: "event_game_votes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_game_votes_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_game_votes_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "event_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      event_messages: {
        Row: {
          created_at: string
          event_id: string
          id: string
          message: string
          participant_id: string
        }
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          message: string
          participant_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          message?: string
          participant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_messages_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_messages_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "event_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      event_participants: {
        Row: {
          created_at: string
          event_id: string
          guest_name: string | null
          guest_token: string | null
          id: string
          status: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          event_id: string
          guest_name?: string | null
          guest_token?: string | null
          id?: string
          status?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event_id?: string
          guest_name?: string | null
          guest_token?: string | null
          id?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_participants_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string
          creator_id: string
          description: string | null
          event_date: string | null
          id: string
          is_recurring: boolean
          location: string | null
          max_spots: number | null
          privacy: string
          recurrence_rule: string | null
          share_token: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          creator_id: string
          description?: string | null
          event_date?: string | null
          id?: string
          is_recurring?: boolean
          location?: string | null
          max_spots?: number | null
          privacy?: string
          recurrence_rule?: string | null
          share_token?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          description?: string | null
          event_date?: string | null
          id?: string
          is_recurring?: boolean
          location?: string | null
          max_spots?: number | null
          privacy?: string
          recurrence_rule?: string | null
          share_token?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      folders: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_public: boolean
          name: string
          share_token: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          name: string
          share_token?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          name?: string
          share_token?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      friends: {
        Row: {
          created_at: string
          friend_id: string
          id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          friend_id: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          friend_id?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      games: {
        Row: {
          added_at: string
          base_game_id: string | null
          bgg_id: string
          complexity: number | null
          description: string | null
          folder_id: string | null
          id: string
          image: string | null
          is_expansion: boolean
          max_players: number | null
          min_players: number | null
          modifies_max_players: boolean
          modifies_min_players: boolean
          modifies_playing_time: boolean
          name: string
          playing_time: number | null
          rating: number | null
          thumbnail: string | null
          user_id: string
          year_published: number | null
        }
        Insert: {
          added_at?: string
          base_game_id?: string | null
          bgg_id: string
          complexity?: number | null
          description?: string | null
          folder_id?: string | null
          id?: string
          image?: string | null
          is_expansion?: boolean
          max_players?: number | null
          min_players?: number | null
          modifies_max_players?: boolean
          modifies_min_players?: boolean
          modifies_playing_time?: boolean
          name: string
          playing_time?: number | null
          rating?: number | null
          thumbnail?: string | null
          user_id: string
          year_published?: number | null
        }
        Update: {
          added_at?: string
          base_game_id?: string | null
          bgg_id?: string
          complexity?: number | null
          description?: string | null
          folder_id?: string | null
          id?: string
          image?: string | null
          is_expansion?: boolean
          max_players?: number | null
          min_players?: number | null
          modifies_max_players?: boolean
          modifies_min_players?: boolean
          modifies_playing_time?: boolean
          name?: string
          playing_time?: number | null
          rating?: number | null
          thumbnail?: string | null
          user_id?: string
          year_published?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "games_base_game_id_fkey"
            columns: ["base_game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "folders"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          data: Json | null
          id: string
          is_read: boolean
          message: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean
          message?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean
          message?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          id: string
          is_public: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          is_public?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          is_public?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_searches: {
        Row: {
          created_at: string
          filters: Json
          id: string
          is_public: boolean
          name: string
          share_token: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          filters: Json
          id?: string
          is_public?: boolean
          name: string
          share_token?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          filters?: Json
          id?: string
          is_public?: boolean
          name?: string
          share_token?: string | null
          user_id?: string
        }
        Relationships: []
      }
      wishlist: {
        Row: {
          added_at: string
          bgg_id: string
          complexity: number | null
          description: string | null
          id: string
          image: string | null
          max_players: number | null
          min_players: number | null
          name: string
          notes: string | null
          playing_time: number | null
          priority: number | null
          rating: number | null
          thumbnail: string | null
          user_id: string
          year_published: number | null
        }
        Insert: {
          added_at?: string
          bgg_id: string
          complexity?: number | null
          description?: string | null
          id?: string
          image?: string | null
          max_players?: number | null
          min_players?: number | null
          name: string
          notes?: string | null
          playing_time?: number | null
          priority?: number | null
          rating?: number | null
          thumbnail?: string | null
          user_id: string
          year_published?: number | null
        }
        Update: {
          added_at?: string
          bgg_id?: string
          complexity?: number | null
          description?: string | null
          id?: string
          image?: string | null
          max_players?: number | null
          min_players?: number | null
          name?: string
          notes?: string | null
          playing_time?: number | null
          priority?: number | null
          rating?: number | null
          thumbnail?: string | null
          user_id?: string
          year_published?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
