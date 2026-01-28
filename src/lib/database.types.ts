export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          username: string
          password_hash: string
          avatar_url: string | null
          bio: string | null
          total_exp: number
          current_level: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          username: string
          password_hash: string
          avatar_url?: string | null
          bio?: string | null
          total_exp?: number
          current_level?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          username?: string
          password_hash?: string
          avatar_url?: string | null
          bio?: string | null
          total_exp?: number
          current_level?: number
          created_at?: string
          updated_at?: string
        }
      }
      workspaces: {
        Row: {
          id: string
          name: string
          description: string | null
          owner_id: string
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          owner_id: string
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          owner_id?: string
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      workspace_members: {
        Row: {
          id: string
          workspace_id: string
          user_id: string
          role: string
          joined_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          user_id: string
          role?: string
          joined_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          user_id?: string
          role?: string
          joined_at?: string
        }
      }
      teams: {
        Row: {
          id: string
          workspace_id: string
          name: string
          description: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          name: string
          description?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          name?: string
          description?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      team_members: {
        Row: {
          id: string
          team_id: string
          user_id: string
          role: string
          joined_at: string
        }
        Insert: {
          id?: string
          team_id: string
          user_id: string
          role?: string
          joined_at?: string
        }
        Update: {
          id?: string
          team_id?: string
          user_id?: string
          role?: string
          joined_at?: string
        }
      }
      channels: {
        Row: {
          id: string
          workspace_id: string
          team_id: string | null
          name: string
          description: string | null
          type: string
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          team_id?: string | null
          name: string
          description?: string | null
          type?: string
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          team_id?: string | null
          name?: string
          description?: string | null
          type?: string
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      channel_members: {
        Row: {
          id: string
          channel_id: string
          user_id: string
          joined_at: string
        }
        Insert: {
          id?: string
          channel_id: string
          user_id: string
          joined_at?: string
        }
        Update: {
          id?: string
          channel_id?: string
          user_id?: string
          joined_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          channel_id: string
          user_id: string
          content: string
          parent_message_id: string | null
          file_urls: Json
          created_at: string
          updated_at: string
          is_deleted: boolean
        }
        Insert: {
          id?: string
          channel_id: string
          user_id: string
          content: string
          parent_message_id?: string | null
          file_urls?: Json
          created_at?: string
          updated_at?: string
          is_deleted?: boolean
        }
        Update: {
          id?: string
          channel_id?: string
          user_id?: string
          content?: string
          parent_message_id?: string | null
          file_urls?: Json
          created_at?: string
          updated_at?: string
          is_deleted?: boolean
        }
      }
      direct_conversations: {
        Row: {
          id: string
          workspace_id: string
          is_group: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          is_group?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          is_group?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      direct_conversation_members: {
        Row: {
          id: string
          conversation_id: string
          user_id: string
          joined_at: string
        }
        Insert: {
          id?: string
          conversation_id: string
          user_id: string
          joined_at?: string
        }
        Update: {
          id?: string
          conversation_id?: string
          user_id?: string
          joined_at?: string
        }
      }
      direct_messages: {
        Row: {
          id: string
          conversation_id: string
          user_id: string
          content: string
          file_urls: Json
          created_at: string
          updated_at: string
          is_deleted: boolean
        }
        Insert: {
          id?: string
          conversation_id: string
          user_id: string
          content: string
          file_urls?: Json
          created_at?: string
          updated_at?: string
          is_deleted?: boolean
        }
        Update: {
          id?: string
          conversation_id?: string
          user_id?: string
          content?: string
          file_urls?: Json
          created_at?: string
          updated_at?: string
          is_deleted?: boolean
        }
      }
      tasks: {
        Row: {
          id: string
          workspace_id: string
          team_id: string | null
          title: string
          description: string | null
          status: string
          priority: string
          exp_reward: number
          assigned_to: string | null
          created_by: string
          deadline: string | null
          completed_at: string | null
          tags: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          team_id?: string | null
          title: string
          description?: string | null
          status?: string
          priority?: string
          exp_reward?: number
          assigned_to?: string | null
          created_by: string
          deadline?: string | null
          completed_at?: string | null
          tags?: string[]
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          team_id?: string | null
          title?: string
          description?: string | null
          status?: string
          priority?: string
          exp_reward?: number
          assigned_to?: string | null
          created_by?: string
          deadline?: string | null
          completed_at?: string | null
          tags?: string[]
          created_at?: string
          updated_at?: string
        }
      }
      task_comments: {
        Row: {
          id: string
          task_id: string
          user_id: string
          content: string
          file_urls: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          task_id: string
          user_id: string
          content: string
          file_urls?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          task_id?: string
          user_id?: string
          content?: string
          file_urls?: Json
          created_at?: string
          updated_at?: string
        }
      }
      task_completions: {
        Row: {
          id: string
          task_id: string
          user_id: string
          exp_earned: number
          completed_at: string
          bonus_multiplier: number
        }
        Insert: {
          id?: string
          task_id: string
          user_id: string
          exp_earned: number
          completed_at?: string
          bonus_multiplier?: number
        }
        Update: {
          id?: string
          task_id?: string
          user_id?: string
          exp_earned?: number
          completed_at?: string
          bonus_multiplier?: number
        }
      }
      user_stats: {
        Row: {
          id: string
          total_tasks_completed: number
          total_exp_earned: number
          current_streak: number
          longest_streak: number
          last_activity_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          total_tasks_completed?: number
          total_exp_earned?: number
          current_streak?: number
          longest_streak?: number
          last_activity_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          total_tasks_completed?: number
          total_exp_earned?: number
          current_streak?: number
          longest_streak?: number
          last_activity_date?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      reactions: {
        Row: {
          id: string
          user_id: string
          target_type: string
          target_id: string
          emoji: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          target_type: string
          target_id: string
          emoji: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          target_type?: string
          target_id?: string
          emoji?: string
          created_at?: string
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: string
          title: string
          message: string
          link: string | null
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          title: string
          message: string
          link?: string | null
          is_read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: string
          title?: string
          message?: string
          link?: string | null
          is_read?: boolean
          created_at?: string
        }
      }
      achievements: {
        Row: {
          id: string
          name: string
          description: string
          icon: string
          requirement_type: string
          requirement_value: number
          exp_bonus: number
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description: string
          icon: string
          requirement_type: string
          requirement_value: number
          exp_bonus?: number
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string
          icon?: string
          requirement_type?: string
          requirement_value?: number
          exp_bonus?: number
          created_at?: string
        }
      }
      user_achievements: {
        Row: {
          id: string
          user_id: string
          achievement_id: string
          earned_at: string
        }
        Insert: {
          id?: string
          user_id: string
          achievement_id: string
          earned_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          achievement_id?: string
          earned_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_level: {
        Args: { exp: number }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}
