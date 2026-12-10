// Local-only replacement for the old shared-password signup script.
import process from "node:process";
import { writeFile } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = new URL(process.env.VITE_SUPABASE_URL ?? "http://invalid");
if (!['localhost','127.0.0.1','[::1]'].includes(url.hostname)) {
  throw new Error("Resident seed tooling is restricted to isolated local Supabase.");
}
const output = process.env.LOCAL_ACCESS_OUTPUT;
if (!output || !isAbsolute(output) || !relative(resolve('..'), resolve(output)).startsWith('..')) {
  throw new Error("Set LOCAL_ACCESS_OUTPUT to a new absolute path outside this repository. It will contain temporary credentials.");
}
const key = process.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY || process.env.VITE_SUPABASE_ANON_KEY;
if (!process.env.LOCAL_ADMIN_EMAIL || !process.env.LOCAL_ADMIN_PASSWORD || !key) {
  throw new Error("Set local admin email/password and the local Supabase public key in your environment.");
}
const client = createClient(url.href,key,{ auth: { persistSession:false,autoRefreshToken:false } });
const { error: loginError } = await client.auth.signInWithPassword({ email:process.env.LOCAL_ADMIN_EMAIL,password:process.env.LOCAL_ADMIN_PASSWORD });
if (loginError) throw new Error("Local admin sign-in failed.");
const { data: residents, error } = await client.from('residents').select('id,email,owner_name').eq('status','active').is('user_id',null);
if (error) throw new Error("Could not read local resident roster.");
await writeFile(output,'[]\n',{ mode:0o600,flag:'wx' });
const provisioned = [];
try {
  for (const resident of residents) {
    if (!resident.email) continue;
    const { data,error: provisionError } = await client.functions.invoke('admin-provision-resident-access',{
      body:{ resident_id:resident.id,email:resident.email,full_name:resident.owner_name },
    });
    if (provisionError) throw new Error("Local provisioning failed. Review saved results before retrying.");
    provisioned.push(data);
    await writeFile(output,JSON.stringify(provisioned,null,2)+'\n',{ mode:0o600 });
  }
  console.log(`Provisioned ${provisioned.length} local residents. Temporary credentials saved to your private output file.`);
} finally { await client.auth.signOut(); }
