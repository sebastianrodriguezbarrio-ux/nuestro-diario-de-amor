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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      diary_entries: {
        Row: {
          content: string
          entry_date: string
          font: string
          mood: string | null
          paper: string
          photos: NonNullable<Json>
          stickers: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          entry_date: string
          font?: string
          mood?: string | null
          paper?: string
          photos?: NonNullable<Json>
          stickers?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          content?: string
          entry_date?: string
          font?: string
          mood?: string | null
          paper?: string
          photos?: NonNullable<Json>
          stickers?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      diary_items: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          done: boolean
          id: string
          item_date: string | null
          kind: string
          text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          done?: boolean
          id?: string
          item_date?: string | null
          kind: string
          text?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          done?: boolean
          id?: string
          item_date?: string | null
          kind?: string
          text?: string
        }
        Relationships: []
      }
      diary_letters: {
        Row: {
          audio_path: string | null
          body: string
          created_at: string
          id: string
          kind: string
          opened_at: string | null
          title: string
          unlock_date: string | null
        }
        ComputedFields: never
        Insert: {
          audio_path?: string | null
          body?: string
          created_at?: string
          id?: string
          kind?: string
          opened_at?: string | null
          title?: string
          unlock_date?: string | null
        }
        Update: {
          audio_path?: string | null
          body?: string
          created_at?: string
          id?: string
          kind?: string
          opened_at?: string | null
          title?: string
          unlock_date?: string | null
        }
        Relationships: []
      }
      diary_sessions: {
        Row: {
          created_at: string
          expires_at: string
          role: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          role: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          role?: string
          token_hash?: string
        }
        Relationships: []
      }
      diary_settings: {
        Row: {
          failed_attempts: number
          her_name: string
          her_pin_hash: string | null
          her_pin_salt: string | null
          his_name: string
          his_pass_hash: string | null
          his_pass_salt: string | null
          id: boolean
          locked_until: string | null
          secret_answer_hash: string | null
          secret_answer_salt: string | null
          secret_question: string | null
          start_date: string | null
          theme: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          failed_attempts?: number
          her_name?: string
          her_pin_hash?: string | null
          her_pin_salt?: string | null
          his_name?: string
          his_pass_hash?: string | null
          his_pass_salt?: string | null
          id?: boolean
          locked_until?: string | null
          secret_answer_hash?: string | null
          secret_answer_salt?: string | null
          secret_question?: string | null
          start_date?: string | null
          theme?: string
          updated_at?: string
        }
        Update: {
          failed_attempts?: number
          her_name?: string
          her_pin_hash?: string | null
          her_pin_salt?: string | null
          his_name?: string
          his_pass_hash?: string | null
          his_pass_salt?: string | null
          id?: boolean
          locked_until?: string | null
          secret_answer_hash?: string | null
          secret_answer_salt?: string | null
          secret_question?: string | null
          start_date?: string | null
          theme?: string
          updated_at?: string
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
    Enums: {},
  },
} as const
