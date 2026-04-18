import process from "node:process";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY || process.env.VITE_SUPABASE_ANON_KEY;

// 1. Admin client that maintains our admin session so we bypass RLS
const adminClient = createClient(supabaseUrl, supabaseAnonKey);

async function run() {
  console.log("Logging in as admin...");
  const { error: loginError } = await adminClient.auth.signInWithPassword({
    email: 'admin@demo.com',
    password: 'Demo1234!'
  });
  if (loginError) {
    console.error("Admin login failed:", loginError);
    return;
  }

  console.log("Fetching active residents...");
  const { data: residents, error: resError } = await adminClient
    .from('residents')
    .select('*')
    .eq('status', 'active');

  if (resError) {
    console.error("Error fetching residents", resError);
    return;
  }

  console.log(`Found ${residents.length} active residents.`);

  // 2. Headless client for signups to prevent kicking our admin session out
  const signupClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });

  let count = 0;
  for (const r of residents) {
    const email = r.email || `unit_${r.unit_number.replace('-', '').toLowerCase()}@demo.com`;
    console.log(`Creating auth account via API for ${email}...`);

    const { data: authData, error: authError } = await signupClient.auth.signUp({
      email: email,
      password: 'DemoResident123!',
      options: {
        data: { full_name: r.owner_name }
      }
    });

    if (authError) {
      console.error(`❌ Failed to sign up ${email}: ${authError.message}`);
      continue;
    }

    const userId = authData.user?.id;
    if (userId) {
      // Set to resident role
      await adminClient.from('profiles').update({ role: 'resident', hoa_id: r.hoa_id }).eq('id', userId);
      // Link resident
      await adminClient.from('residents').update({ user_id: userId, email: email }).eq('id', r.id);
      console.log(`✅ Success for ${email}`);
      count++;
    }
  }
  
  console.log(`\n🎉 All done! ${count} residents dynamically generated.`);
}

run();
