// frontend/src/services/https/supabase.ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || "";

const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "";

// Bucket สำหรับรูปรถยนต์
export const SUPABASE_CAR_BUCKET =
  import.meta.env.VITE_SUPABASE_CAR_BUCKET || "car-rental";

// Bucket สำหรับรูปรายงานอุบัติเหตุ
export const SUPABASE_INCIDENT_BUCKET =
  import.meta.env.VITE_SUPABASE_INCIDENT_BUCKET || "incident-images";

// Alias สำหรับ backward compatibility กับ Car.ts
export const SUPABASE_BUCKET = SUPABASE_CAR_BUCKET;

export const supabase = createClient(supabaseUrl, supabasePublishableKey);