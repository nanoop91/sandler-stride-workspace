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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      agencies: {
        Row: {
          created_at: string
          id: string
          name: string
          seat_pool: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          seat_pool?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          seat_pool?: number
        }
        Relationships: []
      }
      agency_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          agency_id: string
          company_id: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          revoked_at: string | null
          role: string
          token: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          agency_id: string
          company_id?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string
          revoked_at?: string | null
          role: string
          token?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          agency_id?: string
          company_id?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          revoked_at?: string | null
          role?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_invitations_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agency_invitations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_members: {
        Row: {
          agency_id: string
          role: Database["public"]["Enums"]["agency_role"]
          user_id: string
        }
        Insert: {
          agency_id: string
          role?: Database["public"]["Enums"]["agency_role"]
          user_id: string
        }
        Update: {
          agency_id?: string
          role?: Database["public"]["Enums"]["agency_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_members_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      app_user_connections: {
        Row: {
          connection_key_ciphertext: string
          connector_id: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          connection_key_ciphertext: string
          connector_id: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          connection_key_ciphertext?: string
          connector_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      calls: {
        Row: {
          call: Json
          client_id: string
          company_id: string
          created_at: string
          id: string
          rep_id: string
        }
        Insert: {
          call: Json
          client_id: string
          company_id: string
          created_at?: string
          id?: string
          rep_id?: string
        }
        Update: {
          call?: Json
          client_id?: string
          company_id?: string
          created_at?: string
          id?: string
          rep_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calls_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          agency_id: string | null
          created_at: string
          id: string
          name: string
          seat_limit: number | null
        }
        Insert: {
          agency_id?: string | null
          created_at?: string
          id?: string
          name: string
          seat_limit?: number | null
        }
        Update: {
          agency_id?: string | null
          created_at?: string
          id?: string
          name?: string
          seat_limit?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "companies_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_members: {
        Row: {
          active: boolean
          company_id: string
          display_name: string
          user_id: string
        }
        Insert: {
          active?: boolean
          company_id: string
          display_name?: string
          user_id: string
        }
        Update: {
          active?: boolean
          company_id?: string
          display_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_members_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      cookbooks: {
        Row: {
          company_id: string
          state: Json
          targets_updated_by: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          company_id: string
          state?: Json
          targets_updated_by?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          state?: Json
          targets_updated_by?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cookbooks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_setup_drafts: {
        Row: {
          account_id: string
          company_id: string
          pipeline_id: string
          provider: string
          stage_mapping: Json
          updated_at: string
        }
        Insert: {
          account_id?: string
          company_id: string
          pipeline_id?: string
          provider: string
          stage_mapping?: Json
          updated_at?: string
        }
        Update: {
          account_id?: string
          company_id?: string
          pipeline_id?: string
          provider?: string
          stage_mapping?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_setup_drafts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_files: {
        Row: {
          company_id: string
          created_at: string
          id: string
          mime: string
          name: string
          path: string
          resource_id: string
          size: number
          uploaded_by: string
          version: number
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          mime: string
          name: string
          path: string
          resource_id: string
          size: number
          uploaded_by?: string
          version: number
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          mime?: string
          name?: string
          path?: string
          resource_id?: string
          size?: number
          uploaded_by?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "resource_files_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_files_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
        ]
      }
      resources: {
        Row: {
          ai_approved: boolean
          body: string
          category: Database["public"]["Enums"]["resource_category"]
          company_id: string
          created_at: string
          created_by: string
          description: string
          id: string
          kind: Database["public"]["Enums"]["resource_kind"]
          stage: string | null
          status: Database["public"]["Enums"]["resource_status"]
          tags: string[]
          title: string
          updated_at: string
          url: string | null
          visible_to_reps: boolean
        }
        Insert: {
          ai_approved?: boolean
          body?: string
          category: Database["public"]["Enums"]["resource_category"]
          company_id: string
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          kind?: Database["public"]["Enums"]["resource_kind"]
          stage?: string | null
          status?: Database["public"]["Enums"]["resource_status"]
          tags?: string[]
          title: string
          updated_at?: string
          url?: string | null
          visible_to_reps?: boolean
        }
        Update: {
          ai_approved?: boolean
          body?: string
          category?: Database["public"]["Enums"]["resource_category"]
          company_id?: string
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          kind?: Database["public"]["Enums"]["resource_kind"]
          stage?: string | null
          status?: Database["public"]["Enums"]["resource_status"]
          tags?: string[]
          title?: string
          updated_at?: string
          url?: string | null
          visible_to_reps?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "resources_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      [_ in never]: never
    }
    Functions: {
      accept_invite: { Args: { _token: string }; Returns: Json }
      accessible_company_ids: { Args: never; Returns: string[] }
      admin_agency_ids: { Args: never; Returns: string[] }
      agency_assign_rep: {
        Args: { _company_id: string; _email: string }
        Returns: undefined
      }
      agency_console: {
        Args: { _agency_id: string; _page?: number }
        Returns: Json
      }
      agency_create_invite: {
        Args: {
          _agency_id: string
          _company_id: string
          _email: string
          _role: string
        }
        Returns: Json
      }
      agency_list_invites: { Args: { _agency_id: string }; Returns: Json }
      agency_revoke_invite: { Args: { _invite_id: string }; Returns: undefined }
      agency_roster: {
        Args: { _company_id: string; _page?: number }
        Returns: Json
      }
      agency_set_member_active: {
        Args: { _active: boolean; _company_id: string; _user_id: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      invite_preview: { Args: { _token: string }; Returns: Json }
      managed_company_ids: { Args: never; Returns: string[] }
      user_company: { Args: { _user_id: string }; Returns: string }
    }
    Enums: {
      agency_role: "agency_admin"
      app_role: "rep" | "manager"
      resource_category:
        | "Sales Process"
        | "Ideal Customer Profile"
        | "Training"
        | "Competitive Intel"
        | "Practice"
      resource_kind: "guidance" | "link"
      resource_status: "draft" | "published" | "archived"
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
      agency_role: ["agency_admin"],
      app_role: ["rep", "manager"],
      resource_category: [
        "Sales Process",
        "Ideal Customer Profile",
        "Training",
        "Competitive Intel",
        "Practice",
      ],
      resource_kind: ["guidance", "link"],
      resource_status: ["draft", "published", "archived"],
    },
  },
} as const
