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
      answer_scripts: {
        Row: {
          exam_id: string
          file_path: string
          file_size: number | null
          id: string
          status: string
          student_id: string
          uploaded_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          exam_id: string
          file_path: string
          file_size?: number | null
          id?: string
          status?: string
          student_id: string
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Update: {
          exam_id?: string
          file_path?: string
          file_size?: number | null
          id?: string
          status?: string
          student_id?: string
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "answer_scripts_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "answer_scripts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "answer_scripts_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assessments: {
        Row: {
          created_at: string
          cycle_id: string
          id: string
          kind: string
          max_marks: number
          name: string
          schedule_pdf_path: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cycle_id: string
          id?: string
          kind?: string
          max_marks: number
          name: string
          schedule_pdf_path?: string | null
          sort_order?: number
        }
        Update: {
          created_at?: string
          cycle_id?: string
          id?: string
          kind?: string
          max_marks?: number
          name?: string
          schedule_pdf_path?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "assessments_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "exam_cycles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity: string
          entity_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity: string
          entity_id?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity?: string
          entity_id?: string | null
          id?: string
        }
        Relationships: []
      }
      exam_cycles: {
        Row: {
          created_at: string
          id: string
          name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          status?: string
        }
        Relationships: []
      }
      exam_registrations: {
        Row: {
          created_at: string
          exam_id: string
          fee_amount: number
          id: string
          paid_at: string | null
          payment_id: string | null
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_id: string
          fee_amount: number
          id?: string
          paid_at?: string | null
          payment_id?: string | null
          status?: string
          student_id: string
        }
        Update: {
          created_at?: string
          exam_id?: string
          fee_amount?: number
          id?: string
          paid_at?: string | null
          payment_id?: string | null
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_registrations_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_registrations_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_registrations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          assessment_id: string
          created_at: string
          end_time: string
          exam_date: string
          fee_amount: number
          id: string
          max_marks: number
          start_time: string
          subject_id: string
          type: string
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          assessment_id: string
          created_at?: string
          end_time: string
          exam_date: string
          fee_amount?: number
          id?: string
          max_marks: number
          start_time: string
          subject_id: string
          type?: string
          venue?: string | null
        }
        Update: {
          assessment_id?: string
          created_at?: string
          end_time?: string
          exam_date?: string
          fee_amount?: number
          id?: string
          max_marks?: number
          start_time?: string
          subject_id?: string
          type?: string
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exams_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exams_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          id: string
          method: string
          paid_at: string
          reference: string
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          id?: string
          method?: string
          paid_at?: string
          reference: string
          status?: string
          student_id: string
        }
        Update: {
          amount?: number
          id?: string
          method?: string
          paid_at?: string
          reference?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          is_active: boolean
          must_change_password: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          is_active?: boolean
          must_change_password?: boolean
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          is_active?: boolean
          must_change_password?: boolean
        }
        Relationships: []
      }
      programs: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      question_papers: {
        Row: {
          assessment_label: string | null
          created_at: string
          file_path: string
          id: string
          subject_id: string
          title: string
          uploaded_by: string
          year: number
        }
        ComputedFields: never
        Insert: {
          assessment_label?: string | null
          created_at?: string
          file_path: string
          id?: string
          subject_id: string
          title: string
          uploaded_by?: string
          year: number
        }
        Update: {
          assessment_label?: string | null
          created_at?: string
          file_path?: string
          id?: string
          subject_id?: string
          title?: string
          uploaded_by?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "question_papers_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      result_batches: {
        Row: {
          exam_id: string
          published_at: string | null
          return_remark: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string | null
          submitted_by: string | null
        }
        ComputedFields: never
        Insert: {
          exam_id: string
          published_at?: string | null
          return_remark?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
        }
        Update: {
          exam_id?: string
          published_at?: string | null
          return_remark?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "result_batches_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: true
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_batches_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "result_batches_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      script_marks: {
        Row: {
          entered_by: string | null
          marks: number
          script_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          entered_by?: string | null
          marks: number
          script_id: string
          updated_at?: string
        }
        Update: {
          entered_by?: string | null
          marks?: number
          script_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "script_marks_entered_by_fkey"
            columns: ["entered_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "script_marks_script_id_fkey"
            columns: ["script_id"]
            isOneToOne: true
            referencedRelation: "answer_scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      script_marks_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          marks: number
          script_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          marks: number
          script_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          marks?: number
          script_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "script_marks_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "script_marks_history_script_id_fkey"
            columns: ["script_id"]
            isOneToOne: false
            referencedRelation: "answer_scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          is_active: boolean
          program_id: string
          roll_no: string
          semester: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id?: string
          is_active?: boolean
          program_id: string
          roll_no: string
          semester: number
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          is_active?: boolean
          program_id?: string
          roll_no?: string
          semester?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
          program_id: string
          semester: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
          program_id: string
          semester: number
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
          program_id?: string
          semester?: number
        }
        Relationships: [
          {
            foreignKeyName: "subjects_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_subjects: {
        Row: {
          created_at: string
          id: string
          subject_id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          subject_id: string
          teacher_id: string
        }
        Update: {
          created_at?: string
          id?: string
          subject_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_subjects_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_subjects_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      admin_check_delete_account: {
        Args: { _actor_id: string; _target_id: string }
        Returns: Json
      }
      admin_delete_record: {
        Args: { _entity: string; _id: string }
        Returns: Json
      }
      admin_edit_account: {
        Args: { _actor_id: string; _full_name: string; _target_id: string }
        Returns: undefined
      }
      admin_remove_schedule_pdf: {
        Args: { _assessment_id: string }
        Returns: string
      }
      assign_imported_teacher: {
        Args: {
          _actor_id: string
          _full_name: string
          _subject_codes: string[]
          _teacher_id: string
        }
        Returns: number
      }
      check_teacher_import_row: {
        Args: { _actor_id: string; _email: string; _subject_codes: string[] }
        Returns: Json
      }
      complete_password_change: {
        Args: { _user_id: string }
        Returns: undefined
      }
      configure_created_account: {
        Args: {
          _actor_id: string
          _full_name: string
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      current_app_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      import_schedule: {
        Args: { _assessment_id: string; _rows: Json }
        Returns: Json
      }
      import_students: { Args: { _rows: Json }; Returns: Json }
      import_subjects: { Args: { _rows: Json }; Returns: Json }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_student: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_teacher: { Args: Record<PropertyKey, never>; Returns: boolean }
      link_existing_student_login: {
        Args: { _actor_id: string; _student_id: string }
        Returns: string
      }
      link_student_login: {
        Args: { _actor_id: string; _student_id: string; _user_id: string }
        Returns: undefined
      }
      list_my_scripts: {
        Args: { _exam_id?: string }
        Returns: {
          batch_published_at: string
          batch_status: string
          batch_submitted_at: string
          exam_id: string
          marks: number
          max_marks: number
          return_remark: string
          roll_no: string
          script_id: string
          status: string
          uploaded_at: string
        }[]
      }
      list_registerable_exams: {
        Args: Record<PropertyKey, never>
        Returns: {
          assessment_id: string
          assessment_name: string
          end_time: string
          exam_date: string
          exam_id: string
          fee_amount: number
          registration_id: string
          registration_status: string
          start_time: string
          subject_code: string
          subject_name: string
          venue: string
        }[]
      }
      log_action: {
        Args: {
          _action: string
          _actor_id: string
          _details?: Json
          _entity: string
          _entity_id: string
        }
        Returns: undefined
      }
      mock_pay: { Args: { _registration_ids: string[] }; Returns: Json }
      my_assigned_exams: {
        Args: Record<PropertyKey, never>
        Returns: {
          assessment_id: string
          assessment_name: string
          exam_date: string
          exam_id: string
          scripts_uploaded: number
          students_expected: number
          subject_code: string
          subject_name: string
        }[]
      }
      register_for_exams: { Args: { _exam_ids: string[] }; Returns: Json }
      register_script: {
        Args: {
          _exam_id: string
          _file_path: string
          _file_size: number
          _roll_no: string
        }
        Returns: string
      }
      save_marks: {
        Args: { _marks: number; _script_id: string }
        Returns: Json
      }
      set_account_status: {
        Args: { _active: boolean; _actor_id: string; _user_id: string }
        Returns: undefined
      }
      submit_result_batch: { Args: { _exam_id: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "teacher" | "student"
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
      app_role: ["admin", "teacher", "student"],
    },
  },
} as const
