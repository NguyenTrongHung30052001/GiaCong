import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://skdvhxjgzrpgoszjjtml.supabase.co';
const supabaseKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_OK7kGpMSipULMViW2UXvrQ_EKAgFw2K';

export const supabase = createClient(supabaseUrl, supabaseKey);

export const ORDERS_TABLE = 'don_hang_gia_cong';
