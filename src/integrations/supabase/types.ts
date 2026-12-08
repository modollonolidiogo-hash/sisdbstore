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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      app_versions: {
        Row: {
          app_id: string
          created_at: string
          created_by: string | null
          download_url: string
          id: string
          notes: string
          version: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          created_at?: string
          created_by?: string | null
          download_url?: string
          id?: string
          notes?: string
          version: string
        }
        Update: {
          app_id?: string
          created_at?: string
          created_by?: string | null
          download_url?: string
          id?: string
          notes?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_versions_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "store_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_notices: {
        Row: {
          actor_id: string | null
          actor_name: string | null
          app_name: string | null
          created_at: string
          id: string
          kind: string
          reason: string
          target_email: string | null
          target_name: string | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name?: string | null
          app_name?: string | null
          created_at?: string
          id?: string
          kind: string
          reason: string
          target_email?: string | null
          target_name?: string | null
          target_user_id?: string | null
        }
        Update: {
          actor_id?: string | null
          actor_name?: string | null
          app_name?: string | null
          created_at?: string
          id?: string
          kind?: string
          reason?: string
          target_email?: string | null
          target_name?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          preferences: NonNullable<Json>
          tutorial_watched: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          preferences?: NonNullable<Json>
          tutorial_watched?: boolean
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          preferences?: NonNullable<Json>
          tutorial_watched?: boolean
        }
        Relationships: []
      }
      reviews: {
        Row: {
          app_id: string
          comment: string
          created_at: string
          created_by: string | null
          id: string
          legacy_owner_id: string | null
          rating: number
          user_name: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          comment?: string
          created_at?: string
          created_by?: string | null
          id?: string
          legacy_owner_id?: string | null
          rating: number
          user_name?: string
        }
        Update: {
          app_id?: string
          comment?: string
          created_at?: string
          created_by?: string | null
          id?: string
          legacy_owner_id?: string | null
          rating?: number
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "store_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      store_apps: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          developer: string
          download_url: string
          downloads: number
          icon_url: string | null
          id: string
          legacy_id: string | null
          legacy_owner_id: string | null
          name: string
          screenshots: string[]
          version: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string
          developer?: string
          download_url: string
          downloads?: number
          icon_url?: string | null
          id?: string
          legacy_id?: string | null
          legacy_owner_id?: string | null
          name: string
          screenshots?: string[]
          version?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          developer?: string
          download_url?: string
          downloads?: number
          icon_url?: string | null
          id?: string
          legacy_id?: string | null
          legacy_owner_id?: string | null
          name?: string
          screenshots?: string[]
          version?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      app_ratings: {
        Row: {
          app_id: string | null
          avg: number | null
          count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "reviews_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "store_apps"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_downloads: { Args: { _app_id: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
