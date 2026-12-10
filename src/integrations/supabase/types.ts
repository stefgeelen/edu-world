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
    PostgrestVersion: "14.17"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      api_usage: {
        Row: {
          calls: number
          day: string
          fn: string
          user_id: string
        }
        Insert: {
          calls?: number
          day: string
          fn: string
          user_id: string
        }
        Update: {
          calls?: number
          day?: string
          fn?: string
          user_id?: string
        }
        Relationships: []
      }
      badges: {
        Row: {
          created_at: string
          description: string | null
          gradient_from: string | null
          gradient_to: string | null
          icon: string
          id: string
          max_progress: number
          name: string
          requirement: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          gradient_from?: string | null
          gradient_to?: string | null
          icon: string
          id: string
          max_progress?: number
          name: string
          requirement?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          gradient_from?: string | null
          gradient_to?: string | null
          icon?: string
          id?: string
          max_progress?: number
          name?: string
          requirement?: string | null
        }
        Relationships: []
      }
      beta_signups: {
        Row: {
          access_granted_at: string | null
          child_grade: string | null
          confirmation_sent_at: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          open_mail_sent_at: string | null
          source: string | null
          user_agent: string | null
        }
        Insert: {
          access_granted_at?: string | null
          child_grade?: string | null
          confirmation_sent_at?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          open_mail_sent_at?: string | null
          source?: string | null
          user_agent?: string | null
        }
        Update: {
          access_granted_at?: string | null
          child_grade?: string | null
          confirmation_sent_at?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          open_mail_sent_at?: string | null
          source?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      buddy_states: {
        Row: {
          child_id: string
          created_at: string
          dead: boolean
          growth_stage: number
          health_zero_since: string | null
          inventory: Json
          last_tick: string
          munten: number
          needs: Json
          parent_id: string
          sleep_until: string | null
          species: string
          species_school_year: number | null
          updated_at: string
          wishes: string[]
          wishes_day: string | null
        }
        Insert: {
          child_id: string
          created_at?: string
          dead?: boolean
          growth_stage?: number
          health_zero_since?: string | null
          inventory?: Json
          last_tick?: string
          munten?: number
          needs?: Json
          parent_id: string
          sleep_until?: string | null
          species?: string
          species_school_year?: number | null
          updated_at?: string
          wishes?: string[]
          wishes_day?: string | null
        }
        Update: {
          child_id?: string
          created_at?: string
          dead?: boolean
          growth_stage?: number
          health_zero_since?: string | null
          inventory?: Json
          last_tick?: string
          munten?: number
          needs?: Json
          parent_id?: string
          sleep_until?: string | null
          species?: string
          species_school_year?: number | null
          updated_at?: string
          wishes?: string[]
          wishes_day?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "buddy_states_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: true
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
        ]
      }
      child_badges: {
        Row: {
          badge_id: string
          child_id: string
          id: string
          is_unlocked: boolean
          progress: number
          unlocked_at: string | null
        }
        Insert: {
          badge_id: string
          child_id: string
          id?: string
          is_unlocked?: boolean
          progress?: number
          unlocked_at?: string | null
        }
        Update: {
          badge_id?: string
          child_id?: string
          id?: string
          is_unlocked?: boolean
          progress?: number
          unlocked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "child_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "child_badges_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
        ]
      }
      child_progress: {
        Row: {
          average_score: number | null
          child_id: string
          exercises_completed: number
          id: string
          subject: Database["public"]["Enums"]["subject_type"]
          total_time_seconds: number
          updated_at: string
        }
        Insert: {
          average_score?: number | null
          child_id: string
          exercises_completed?: number
          id?: string
          subject: Database["public"]["Enums"]["subject_type"]
          total_time_seconds?: number
          updated_at?: string
        }
        Update: {
          average_score?: number | null
          child_id?: string
          exercises_completed?: number
          id?: string
          subject?: Database["public"]["Enums"]["subject_type"]
          total_time_seconds?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "child_progress_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
        ]
      }
      children: {
        Row: {
          age: number | null
          avatar_id: string | null
          avatar_url: string | null
          created_at: string
          extra_division_tables: number[]
          extra_times_tables: number[]
          grade: number
          id: string
          keep_active: boolean
          last_active_date: string | null
          last_opened_at: string | null
          max_unlocked_stage: number
          name: string
          organization_id: string | null
          parent_id: string | null
          paused: boolean
          reading_theme: number | null
          streak: number
          updated_at: string
        }
        Insert: {
          age?: number | null
          avatar_id?: string | null
          avatar_url?: string | null
          created_at?: string
          extra_division_tables?: number[]
          extra_times_tables?: number[]
          grade?: number
          id?: string
          keep_active?: boolean
          last_active_date?: string | null
          last_opened_at?: string | null
          max_unlocked_stage?: number
          name: string
          organization_id?: string | null
          parent_id?: string | null
          paused?: boolean
          reading_theme?: number | null
          streak?: number
          updated_at?: string
        }
        Update: {
          age?: number | null
          avatar_id?: string | null
          avatar_url?: string | null
          created_at?: string
          extra_division_tables?: number[]
          extra_times_tables?: number[]
          grade?: number
          id?: string
          keep_active?: boolean
          last_active_date?: string | null
          last_opened_at?: string | null
          max_unlocked_stage?: number
          name?: string
          organization_id?: string | null
          parent_id?: string | null
          paused?: boolean
          reading_theme?: number | null
          streak?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "children_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_attempts: {
        Row: {
          answers: Json | null
          child_id: string
          client_attempt_id: string | null
          completed_at: string
          completion_result: Json | null
          exercise_id: string
          id: string
          max_score: number
          score: number
          stars: number
          time_spent_seconds: number
        }
        Insert: {
          answers?: Json | null
          child_id: string
          client_attempt_id?: string | null
          completed_at?: string
          completion_result?: Json | null
          exercise_id: string
          id?: string
          max_score?: number
          score?: number
          stars?: number
          time_spent_seconds?: number
        }
        Update: {
          answers?: Json | null
          child_id?: string
          client_attempt_id?: string | null
          completed_at?: string
          completion_result?: Json | null
          exercise_id?: string
          id?: string
          max_score?: number
          score?: number
          stars?: number
          time_spent_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "exercise_attempts_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_attempts_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_incomplete_attempts: {
        Row: {
          child_id: string
          created_at: string
          exercise_id: string
          id: string
          mistakes: number
          progress_pct: number
          reason: string
        }
        Insert: {
          child_id: string
          created_at?: string
          exercise_id: string
          id?: string
          mistakes?: number
          progress_pct?: number
          reason: string
        }
        Update: {
          child_id?: string
          created_at?: string
          exercise_id?: string
          id?: string
          mistakes?: number
          progress_pct?: number
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_incomplete_attempts_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_incomplete_attempts_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          admin_only: boolean
          config: Json | null
          created_at: string
          display_order: number
          from_reading_theme: number | null
          grade: number
          id: string
          is_active: boolean
          route: string
          stage: string
          subject: Database["public"]["Enums"]["subject_type"]
          title: string
        }
        Insert: {
          admin_only?: boolean
          config?: Json | null
          created_at?: string
          display_order?: number
          from_reading_theme?: number | null
          grade?: number
          id?: string
          is_active?: boolean
          route: string
          stage?: string
          subject: Database["public"]["Enums"]["subject_type"]
          title: string
        }
        Update: {
          admin_only?: boolean
          config?: Json | null
          created_at?: string
          display_order?: number
          from_reading_theme?: number | null
          grade?: number
          id?: string
          is_active?: boolean
          route?: string
          stage?: string
          subject?: Database["public"]["Enums"]["subject_type"]
          title?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          admin_notes: string | null
          category: string
          created_at: string
          id: string
          message: string
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          category: string
          created_at?: string
          id?: string
          message: string
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          category?: string
          created_at?: string
          id?: string
          message?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      kindergarten_settings: {
        Row: {
          id: boolean
          mode: string
          updated_at: string
        }
        Insert: {
          id?: boolean
          mode?: string
          updated_at?: string
        }
        Update: {
          id?: boolean
          mode?: string
          updated_at?: string
        }
        Relationships: []
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role?: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["org_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          logo_url: string | null
          name: string
          slug: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          slug?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          slug?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      parent_pins: {
        Row: {
          created_at: string
          failed_attempts: number
          locked_until: string | null
          pin_hash: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          failed_attempts?: number
          locked_until?: string | null
          pin_hash: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          failed_attempts?: number
          locked_until?: string | null
          pin_hash?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          installed_at: string | null
          last_seen_at: string | null
          last_standalone_at: string | null
          locale: string
          updated_at: string
          user_type: Database["public"]["Enums"]["user_type"]
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          installed_at?: string | null
          last_seen_at?: string | null
          last_standalone_at?: string | null
          locale?: string
          updated_at?: string
          user_type?: Database["public"]["Enums"]["user_type"]
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          installed_at?: string | null
          last_seen_at?: string | null
          last_standalone_at?: string | null
          locale?: string
          updated_at?: string
          user_type?: Database["public"]["Enums"]["user_type"]
        }
        Relationships: []
      }
      push_notifications: {
        Row: {
          body: string
          child_id: string | null
          created_at: string
          devices: number
          exercise_id: string | null
          id: string
          kind: string
          parent_id: string
          sent_at: string | null
          status: string
          title: string
          url: string
        }
        Insert: {
          body: string
          child_id?: string | null
          created_at?: string
          devices?: number
          exercise_id?: string | null
          id?: string
          kind: string
          parent_id: string
          sent_at?: string | null
          status?: string
          title: string
          url: string
        }
        Update: {
          body?: string
          child_id?: string | null
          created_at?: string
          devices?: number
          exercise_id?: string | null
          id?: string
          kind?: string
          parent_id?: string
          sent_at?: string | null
          status?: string
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_notifications_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_notifications_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      push_preferences: {
        Row: {
          buddy: boolean
          insights: boolean
          parent_id: string
          updated_at: string
        }
        Insert: {
          buddy?: boolean
          insights?: boolean
          parent_id: string
          updated_at?: string
        }
        Update: {
          buddy?: boolean
          insights?: boolean
          parent_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_settings: {
        Row: {
          id: boolean
          mode: string
          updated_at: string
        }
        Insert: {
          id?: boolean
          mode?: string
          updated_at?: string
        }
        Update: {
          id?: boolean
          mode?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_success_at: string | null
          p256dh: string
          parent_id: string
          user_agent: string | null
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_success_at?: string | null
          p256dh: string
          parent_id: string
          user_agent?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_success_at?: string | null
          p256dh?: string
          parent_id?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      registration_settings: {
        Row: {
          id: boolean
          open: boolean
          updated_at: string
        }
        Insert: {
          id?: boolean
          open?: boolean
          updated_at?: string
        }
        Update: {
          id?: boolean
          open?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      rewards: {
        Row: {
          child_id: string
          completed_at: string | null
          created_at: string
          current_progress: number
          id: string
          is_completed: boolean
          parent_id: string
          required_exercises: number
          subject: Database["public"]["Enums"]["subject_type"]
          title: string
          updated_at: string
        }
        Insert: {
          child_id: string
          completed_at?: string | null
          created_at?: string
          current_progress?: number
          id?: string
          is_completed?: boolean
          parent_id: string
          required_exercises?: number
          subject: Database["public"]["Enums"]["subject_type"]
          title: string
          updated_at?: string
        }
        Update: {
          child_id?: string
          completed_at?: string | null
          created_at?: string
          current_progress?: number
          id?: string
          is_completed?: boolean
          parent_id?: string
          required_exercises?: number
          subject?: Database["public"]["Enums"]["subject_type"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rewards_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          max_children: number
          organization_id: string | null
          plan: Database["public"]["Enums"]["subscription_plan"]
          status: Database["public"]["Enums"]["subscription_status"]
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          max_children?: number
          organization_id?: string | null
          plan?: Database["public"]["Enums"]["subscription_plan"]
          status?: Database["public"]["Enums"]["subscription_status"]
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          max_children?: number
          organization_id?: string | null
          plan?: Database["public"]["Enums"]["subscription_plan"]
          status?: Database["public"]["Enums"]["subscription_status"]
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      times_table_runs: {
        Row: {
          child_id: string
          created_at: string
          id: string
          mistakes: number
          table_number: number
        }
        Insert: {
          child_id: string
          created_at?: string
          id?: string
          mistakes: number
          table_number: number
        }
        Update: {
          child_id?: string
          created_at?: string
          id?: string
          mistakes?: number
          table_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "times_table_runs_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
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
      admin_grant_beta_access: { Args: { p_email: string }; Returns: string }
      _beta_open_mail_pending_rows: {
        Args: never
        Returns: {
          child_grade: string | null
          confirmation_sent_at: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          open_mail_sent_at: string | null
          source: string | null
          user_agent: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "beta_signups"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      _buddy_display_name: { Args: { p_species: string }; Returns: string }
      _buddy_ensure_row: {
        Args: { p_child_id: string; p_parent_id: string }
        Returns: undefined
      }
      _buddy_item: {
        Args: { p_item_id: string }
        Returns: {
          category: string
          id: string
          name: string
          price: number
          strength: number
        }[]
      }
      _buddy_tick: {
        Args: { p_child_id: string }
        Returns: {
          child_id: string
          created_at: string
          dead: boolean
          growth_stage: number
          health_zero_since: string | null
          inventory: Json
          last_tick: string
          munten: number
          needs: Json
          parent_id: string
          sleep_until: string | null
          species: string
          species_school_year: number | null
          updated_at: string
          wishes: string[]
          wishes_day: string | null
        }
        SetofOptions: {
          from: "*"
          to: "buddy_states"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      _buddy_window_hours: {
        Args: { p_from: string; p_to: string }
        Returns: Record<string, unknown>
      }
      _can_access_child: {
        Args: { p_child: Database["public"]["Tables"]["children"]["Row"] }
        Returns: boolean
      }
      _can_see_exercise: { Args: { p_admin_only: boolean }; Returns: boolean }
      _child_open_times_tables: {
        Args: { p_child: Database["public"]["Tables"]["children"]["Row"] }
        Returns: Record<string, unknown>
      }
      _child_practice_options: {
        Args: { p_child_id: string }
        Returns: {
          admin_only: boolean
          display_order: number
          exercise_id: string
          route: string
          stage_num: number
          subject: Database["public"]["Enums"]["subject_type"]
          title: string
          type_key: string
        }[]
      }
      _child_reading_theme: {
        Args: { p_child: Database["public"]["Tables"]["children"]["Row"] }
        Returns: number
      }
      _child_review_options: {
        Args: { p_child_id: string }
        Returns: {
          admin_only: boolean
          display_order: number
          exercise_id: string
          grade: number
          route: string
          subject: Database["public"]["Enums"]["subject_type"]
          title: string
          type_key: string
        }[]
      }
      _claim_beta_open_mail_batch: {
        Args: { p_limit: number }
        Returns: {
          email: string
          full_name: string
          id: string
        }[]
      }
      _complete_exercise_core: {
        Args: {
          p_answers?: Json
          p_child_id: string
          p_exercise_id: string
          p_max_score: number
          p_score: number
          p_stars: number
          p_time_spent: number
        }
        Returns: Json
      }
      _practice_day_start: { Args: never; Returns: string }
      _push_cron_active: { Args: never; Returns: boolean }
      _push_cron_secret: { Args: never; Returns: string }
      _push_in_window: { Args: { p_at: string }; Returns: boolean }
      _school_year_key: {
        Args: { p_day: number; p_month: number }
        Returns: number
      }
      admin_beta_open_mail_pending: { Args: never; Returns: number }
      admin_engagement_stats: { Args: never; Returns: Json }
      admin_preview_practice: {
        Args: {
          p_day?: string
          p_grade: number
          p_open_stage: number
          p_reading_theme?: number
        }
        Returns: Json
      }
      admin_push_stats: { Args: never; Returns: Json }
      admin_set_kindergarten_mode: {
        Args: { p_mode: string }
        Returns: undefined
      }
      admin_set_push_mode: { Args: { p_mode: string }; Returns: undefined }
      admin_set_registration_open: {
        Args: { p_open: boolean }
        Returns: undefined
      }
      admin_set_subscription: {
        Args: {
          p_plan: Database["public"]["Enums"]["subscription_plan"]
          p_status: Database["public"]["Enums"]["subscription_status"]
          p_user_id: string
        }
        Returns: {
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          max_children: number
          organization_id: string | null
          plan: Database["public"]["Enums"]["subscription_plan"]
          status: Database["public"]["Enums"]["subscription_status"]
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "subscriptions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      buddy_buy: {
        Args: { p_child_id: string; p_item_id: string }
        Returns: Json
      }
      buddy_care: {
        Args: { p_action: string; p_child_id: string; p_item_id?: string }
        Returns: Json
      }
      buddy_choose: {
        Args: { p_child_id: string; p_species: string }
        Returns: {
          child_id: string
          created_at: string
          dead: boolean
          growth_stage: number
          health_zero_since: string | null
          inventory: Json
          last_tick: string
          munten: number
          needs: Json
          parent_id: string
          sleep_until: string | null
          species: string
          species_school_year: number | null
          updated_at: string
          wishes: string[]
          wishes_day: string | null
        }
        SetofOptions: {
          from: "*"
          to: "buddy_states"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      buddy_get_or_create: {
        Args: { p_child_id: string }
        Returns: {
          child_id: string
          created_at: string
          dead: boolean
          growth_stage: number
          health_zero_since: string | null
          inventory: Json
          last_tick: string
          munten: number
          needs: Json
          parent_id: string
          sleep_until: string | null
          species: string
          species_school_year: number | null
          updated_at: string
          wishes: string[]
          wishes_day: string | null
        }
        SetofOptions: {
          from: "*"
          to: "buddy_states"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      buddy_growth_target: {
        Args: { p_day: string; p_grade: number }
        Returns: number
      }
      buddy_next_growth: {
        Args: { p_current: number; p_target: number }
        Returns: number
      }
      buddy_revive: { Args: { p_child_id: string }; Returns: Json }
      buddy_school_year: { Args: { p_day: string }; Returns: number }
      child_exercise_insights: {
        Args: { p_child_id: string }
        Returns: {
          abandoned: number
          exercise_id: string
          game_over: number
          hard: number
          last_try_at: string
          smooth: number
          stage: string
          subject: Database["public"]["Enums"]["subject_type"]
          title: string
          tries: number
        }[]
      }
      child_exercise_stats: {
        Args: { p_child_id: string }
        Returns: {
          attempt_count: number
          avg_score_pct: number
          best_stars: number
          exercise_id: string
          stage: string
          subject: Database["public"]["Enums"]["subject_type"]
          title: string
        }[]
      }
      child_reading_theme: { Args: { p_child_id: string }; Returns: Json }
      child_times_table_access: { Args: { p_child_id: string }; Returns: Json }
      child_times_tables: {
        Args: { p_child_id: string }
        Returns: {
          flawless_runs: number
          last_run_at: string
          runs: number
          table_number: number
        }[]
      }
      claim_api_call: { Args: { p_fn: string }; Returns: boolean }
      complete_exercise: {
        Args: {
          p_answers?: Json
          p_child_id: string
          p_client_attempt_id?: string
          p_exercise_id: string
          p_max_score: number
          p_score: number
          p_stars: number
          p_time_spent: number
        }
        Returns: Json
      }
      exercise_type_key: { Args: { p_route: string }; Returns: string }
      has_parent_pin: { Args: never; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_players: { Args: never; Returns: Json }
      parent_child_allowance: { Args: { p_parent_id: string }; Returns: number }
      parent_pin_reset_allowed: { Args: never; Returns: boolean }
      plan_max_children: {
        Args: { p_plan: Database["public"]["Enums"]["subscription_plan"] }
        Returns: number
      }
      practice_menu: { Args: { p_child_id: string }; Returns: Json }
      practice_munten_for: { Args: { p_nth: number }; Returns: number }
      practice_wish_bonus: { Args: never; Returns: number }
      push_claim_due: {
        Args: never
        Returns: {
          body: string
          child_id: string | null
          created_at: string
          devices: number
          exercise_id: string | null
          id: string
          kind: string
          parent_id: string
          sent_at: string | null
          status: string
          title: string
          url: string
        }[]
        SetofOptions: {
          from: "*"
          to: "push_notifications"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      push_claim_test: {
        Args: never
        Returns: {
          body: string
          child_id: string | null
          created_at: string
          devices: number
          exercise_id: string | null
          id: string
          kind: string
          parent_id: string
          sent_at: string | null
          status: string
          title: string
          url: string
        }
        SetofOptions: {
          from: "*"
          to: "push_notifications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reading_theme_for_date: { Args: { p_day: string }; Returns: number }
      record_incomplete_exercise: {
        Args: {
          p_child_id: string
          p_exercise_id: string
          p_mistakes: number
          p_progress_pct: number
          p_reason: string
        }
        Returns: undefined
      }
      record_times_table_run: {
        Args: { p_child_id: string; p_mistakes: number; p_table_number: number }
        Returns: undefined
      }
      registration_is_open: { Args: never; Returns: boolean }
      remove_push_subscription: {
        Args: { p_endpoint: string }
        Returns: undefined
      }
      save_push_subscription: {
        Args: {
          p_auth: string
          p_endpoint: string
          p_p256dh: string
          p_user_agent: string
        }
        Returns: undefined
      }
      set_active_children: {
        Args: { p_child_ids: string[] }
        Returns: undefined
      }
      set_parent_pin: {
        Args: { p_current_pin?: string; p_pin: string }
        Returns: string
      }
      sync_paused_children: {
        Args: { p_parent_id: string }
        Returns: undefined
      }
      times_table_schedule: {
        Args: never
        Returns: {
          from_day: number
          from_month: number
          kind: string
          table_number: number
        }[]
      }
      touch_activity: {
        Args: { p_child_id?: string; p_standalone?: boolean }
        Returns: undefined
      }
      verify_parent_pin: { Args: { p_pin: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      exercise_status: "completed" | "available" | "locked"
      org_role: "owner" | "admin" | "teacher"
      subject_type: "math" | "reading" | "writing" | "other" | "geometry"
      subscription_plan: "free" | "basic" | "family" | "school"
      subscription_status:
        | "trialing"
        | "active"
        | "past_due"
        | "canceled"
        | "expired"
      user_type: "parent" | "teacher"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      exercise_status: ["completed", "available", "locked"],
      org_role: ["owner", "admin", "teacher"],
      subject_type: ["math", "reading", "writing", "other", "geometry"],
      subscription_plan: ["free", "basic", "family", "school"],
      subscription_status: [
        "trialing",
        "active",
        "past_due",
        "canceled",
        "expired",
      ],
      user_type: ["parent", "teacher"],
    },
  },
} as const
