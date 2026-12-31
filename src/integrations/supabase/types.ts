export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15";
  };
  public: {
    Tables: {
      categories: {
        Row: {
          hindi: string | null;
          id: string;
          name: string;
          slug: string;
          sort_order: number;
        };
        Insert: {
          hindi?: string | null;
          id?: string;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          hindi?: string | null;
          id?: string;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      coupons: {
        Row: {
          active: boolean;
          applies_to: string;
          code: string;
          created_at: string;
          description_en: string;
          description_hi: string;
          discount_type: string;
          discount_value: number;
          expires_at: string | null;
          id: string;
          max_discount: number | null;
          merchant_name: string | null;
          min_order: number;
        };
        Insert: {
          active?: boolean;
          applies_to?: string;
          code: string;
          created_at?: string;
          description_en?: string;
          description_hi?: string;
          discount_type?: string;
          discount_value?: number;
          expires_at?: string | null;
          id?: string;
          max_discount?: number | null;
          merchant_name?: string | null;
          min_order?: number;
        };
        Update: {
          active?: boolean;
          applies_to?: string;
          code?: string;
          created_at?: string;
          description_en?: string;
          description_hi?: string;
          discount_type?: string;
          discount_value?: number;
          expires_at?: string | null;
          id?: string;
          max_discount?: number | null;
          merchant_name?: string | null;
          min_order?: number;
        };
        Relationships: [];
      };
      delivery_jobs: {
        Row: {
          address: string | null;
          area: string | null;
          created_at: string;
          id: string;
          order_id: string;
          payout: number;
          rider_id: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          address?: string | null;
          area?: string | null;
          created_at?: string;
          id?: string;
          order_id: string;
          payout?: number;
          rider_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          area?: string | null;
          created_at?: string;
          id?: string;
          order_id?: string;
          payout?: number;
          rider_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "delivery_jobs_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      demand_posts: {
        Row: {
          budget: string | null;
          category: string;
          contact: string | null;
          created_at: string;
          details: string | null;
          id: string;
          location: string | null;
          status: string;
          title: string;
          user_id: string | null;
        };
        Insert: {
          budget?: string | null;
          category: string;
          contact?: string | null;
          created_at?: string;
          details?: string | null;
          id?: string;
          location?: string | null;
          status?: string;
          title: string;
          user_id?: string | null;
        };
        Update: {
          budget?: string | null;
          category?: string;
          contact?: string | null;
          created_at?: string;
          details?: string | null;
          id?: string;
          location?: string | null;
          status?: string;
          title?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      mini_atm_requests: {
        Row: {
          address: string | null;
          amount: number;
          created_at: string;
          fee: number;
          id: string;
          phone: string | null;
          status: string;
          user_id: string;
        };
        Insert: {
          address?: string | null;
          amount: number;
          created_at?: string;
          fee?: number;
          id?: string;
          phone?: string | null;
          status?: string;
          user_id: string;
        };
        Update: {
          address?: string | null;
          amount?: number;
          created_at?: string;
          fee?: number;
          id?: string;
          phone?: string | null;
          status?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          address: string | null;
          area: string | null;
          coupon_code: string | null;
          created_at: string;
          delivery_fee: number;
          delivery_slot: string | null;
          discount: number;
          id: string;
          item_total: number;
          items: Json;
          packaging_fee: number;
          payment_method: string;
          platform_fee: number;
          rating: number | null;
          rider_name: string | null;
          runner_details: Json | null;
          savings: number;
          section: string;
          status: string;
          total: number;
          user_id: string;
        };
        Insert: {
          address?: string | null;
          area?: string | null;
          coupon_code?: string | null;
          created_at?: string;
          delivery_fee?: number;
          delivery_slot?: string | null;
          discount?: number;
          id?: string;
          item_total?: number;
          items?: Json;
          packaging_fee?: number;
          payment_method?: string;
          platform_fee?: number;
          rating?: number | null;
          rider_name?: string | null;
          runner_details?: Json | null;
          savings?: number;
          section?: string;
          status?: string;
          total?: number;
          user_id: string;
        };
        Update: {
          address?: string | null;
          area?: string | null;
          coupon_code?: string | null;
          created_at?: string;
          delivery_fee?: number;
          delivery_slot?: string | null;
          discount?: number;
          id?: string;
          item_total?: number;
          items?: Json;
          packaging_fee?: number;
          payment_method?: string;
          platform_fee?: number;
          rating?: number | null;
          rider_name?: string | null;
          runner_details?: Json | null;
          savings?: number;
          section?: string;
          status?: string;
          total?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      phone_otps: {
        Row: {
          attempts: number;
          code_hash: string;
          consumed: boolean;
          created_at: string;
          expires_at: string;
          id: string;
          phone: string;
          user_id: string;
        };
        Insert: {
          attempts?: number;
          code_hash: string;
          consumed?: boolean;
          created_at?: string;
          expires_at: string;
          id?: string;
          phone: string;
          user_id: string;
        };
        Update: {
          attempts?: number;
          code_hash?: string;
          consumed?: boolean;
          created_at?: string;
          expires_at?: string;
          id?: string;
          phone?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          active: boolean;
          category_slug: string;
          created_at: string;
          hindi: string | null;
          id: string;
          image_key: string;
          mrp: number | null;
          name: string;
          price: number;
          stock: number;
          tag: string | null;
          unit: string;
        };
        Insert: {
          active?: boolean;
          category_slug: string;
          created_at?: string;
          hindi?: string | null;
          id?: string;
          image_key?: string;
          mrp?: number | null;
          name: string;
          price: number;
          stock?: number;
          tag?: string | null;
          unit?: string;
        };
        Update: {
          active?: boolean;
          category_slug?: string;
          created_at?: string;
          hindi?: string | null;
          id?: string;
          image_key?: string;
          mrp?: number | null;
          name?: string;
          price?: number;
          stock?: number;
          tag?: string | null;
          unit?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_slug_fkey";
            columns: ["category_slug"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["slug"];
          },
        ];
      };
      profiles: {
        Row: {
          address: string | null;
          address_verified: boolean;
          area: string | null;
          created_at: string;
          full_name: string | null;
          id: string;
          language: string;
          lat: number | null;
          lng: number | null;
          phone: string | null;
          phone_verified: boolean;
          wallet_balance: number;
        };
        Insert: {
          address?: string | null;
          address_verified?: boolean;
          area?: string | null;
          created_at?: string;
          full_name?: string | null;
          id: string;
          language?: string;
          lat?: number | null;
          lng?: number | null;
          phone?: string | null;
          phone_verified?: boolean;
          wallet_balance?: number;
        };
        Update: {
          address?: string | null;
          address_verified?: boolean;
          area?: string | null;
          created_at?: string;
          full_name?: string | null;
          id?: string;
          language?: string;
          lat?: number | null;
          lng?: number | null;
          phone?: string | null;
          phone_verified?: boolean;
          wallet_balance?: number;
        };
        Relationships: [];
      };
      service_listings: {
        Row: {
          contact: string | null;
          created_at: string;
          description: string | null;
          id: string;
          image_key: string | null;
          kind: string;
          location: string | null;
          price_text: string | null;
          provider_name: string | null;
          rating: number | null;
          status: string;
          title: string;
          user_id: string | null;
        };
        Insert: {
          contact?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_key?: string | null;
          kind: string;
          location?: string | null;
          price_text?: string | null;
          provider_name?: string | null;
          rating?: number | null;
          status?: string;
          title: string;
          user_id?: string | null;
        };
        Update: {
          contact?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_key?: string | null;
          kind?: string;
          location?: string | null;
          price_text?: string | null;
          provider_name?: string | null;
          rating?: number | null;
          status?: string;
          title?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: "admin" | "rider" | "customer";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "rider", "customer"],
    },
  },
} as const;
