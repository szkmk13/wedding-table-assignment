import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string | null
          is_admin: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email?: string | null
          is_admin?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string | null
          is_admin?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      events: {
        Row: {
          id: string
          name: string
          date: string | null
          venue: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          date?: string | null
          venue?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          date?: string | null
          venue?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      tables: {
        Row: {
          id: string
          event_id: string | null
          table_number: number
          table_type: "round" | "rectangular"
          max_seats: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          event_id?: string | null
          table_number: number
          table_type: "round" | "rectangular"
          max_seats?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          event_id?: string | null
          table_number?: number
          table_type?: "round" | "rectangular"
          max_seats?: number
          created_at?: string
          updated_at?: string
        }
      }
      guests: {
        Row: {
          id: string
          event_id: string | null
          name: string
          email: string | null
          dietary_restrictions: string | null
          plus_one: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          event_id?: string | null
          name: string
          email?: string | null
          dietary_restrictions?: string | null
          plus_one?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          event_id?: string | null
          name?: string
          email?: string | null
          dietary_restrictions?: string | null
          plus_one?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      table_assignments: {
        Row: {
          id: string
          guest_id: string | null
          table_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          guest_id?: string | null
          table_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          guest_id?: string | null
          table_id?: string | null
          created_at?: string
        }
      }
    }
  }
}
